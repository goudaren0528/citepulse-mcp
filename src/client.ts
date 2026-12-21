import type { AuditReport } from './types.js';

export const DEFAULT_API_BASE = 'https://citepulse.pro';
export const DEFAULT_TIMEOUT_MS = 20_000;

export class CitePulseApiError extends Error {
  readonly statusCode: number;
  readonly code?: string;

  constructor(message: string, statusCode: number, code?: string) {
    super(message);
    this.name = 'CitePulseApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function normalizeUrlInput(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new CitePulseApiError('URL is required.', 400, 'INVALID_URL');
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new CitePulseApiError(`Invalid URL: "${rawUrl}"`, 400, 'INVALID_URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new CitePulseApiError('Only http:// and https:// URLs are supported.', 400, 'INVALID_URL');
  }
  return parsed.toString();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function runCitePulseAudit(
  rawUrl: string,
  options?: {
    forceRefresh?: boolean;
    apiBase?: string;
    timeoutMs?: number;
    fetchImpl?: typeof fetch;
  }
): Promise<AuditReport> {
  const url = normalizeUrlInput(rawUrl);
  const apiBase = (options?.apiBase || process.env.CITEPULSE_API_BASE || DEFAULT_API_BASE).replace(/\/+$/, '');
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchFn = options?.fetchImpl ?? fetch;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetchFn(`${apiBase}/api/audit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'citepulse-mcp/0.1.0 (+https://citepulse.pro)',
      },
      body: JSON.stringify({
        url,
        forceRefresh: Boolean(options?.forceRefresh),
      }),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new CitePulseApiError(
        `Request to ${apiBase}/api/audit timed out after ${timeoutMs}ms. Try again or run the check at https://citepulse.pro/aeo-checker.`,
        504,
        'TIMEOUT'
      );
    }
    throw new CitePulseApiError(
      `Network error reaching ${apiBase}/api/audit: ${err instanceof Error ? err.message : String(err)}`,
      502,
      'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timer);
  }

  let payload: Record<string, unknown> | null = null;
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const code = typeof payload?.code === 'string' ? payload.code : undefined;
    const apiMsg = typeof payload?.error === 'string' ? payload.error : undefined;

    if (response.status === 429 || code === 'RATE_LIMIT_EXCEEDED') {
      throw new CitePulseApiError(
        'Rate limit reached (5 fresh audits per IP per 24h; cached audits do not count). Retry with forceRefresh=false, wait before retrying, or visit https://citepulse.pro/aeo-checker (Starter $19/mo for ongoing tracking).',
        429,
        'RATE_LIMIT_EXCEEDED'
      );
    }
    if (response.status === 400) {
      throw new CitePulseApiError(
        apiMsg || `Invalid audit request for "${url}". Ensure the URL is a publicly reachable website.`,
        400,
        code || 'BAD_REQUEST'
      );
    }
    if (response.status >= 500) {
      throw new CitePulseApiError(
        apiMsg || `CitePulse audit service returned HTTP ${response.status}. Retry shortly or check https://citepulse.pro/aeo-checker.`,
        response.status,
        code || 'UPSTREAM_ERROR'
      );
    }
    throw new CitePulseApiError(
      apiMsg || `Unexpected HTTP ${response.status} from CitePulse API.`,
      response.status,
      code
    );
  }

  const reportCandidate = isRecord(payload?.report) ? payload.report : payload;
  const auditId =
    typeof reportCandidate?.auditId === 'string'
      ? reportCandidate.auditId
      : typeof payload?.auditId === 'string'
        ? payload.auditId
        : null;

  if (!auditId || !Array.isArray(reportCandidate?.breakdown)) {
    throw new CitePulseApiError('Malformed response from CitePulse API.', 502, 'MALFORMED_RESPONSE');
  }

  const cached =
    typeof reportCandidate.cached === 'boolean'
      ? reportCandidate.cached
      : typeof payload?.cached === 'boolean'
        ? payload.cached
        : false;

  return {
    ...reportCandidate,
    auditId,
    cached,
  } as unknown as AuditReport;
}
