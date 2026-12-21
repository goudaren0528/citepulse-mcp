import test from 'node:test';
import assert from 'node:assert/strict';
import { CitePulseApiError, runCitePulseAudit } from '../dist/client.js';

const BASE = 'https://api.example.test';
const ENDPOINT = `${BASE}/api/audit`;
const URL_INPUT = 'example.com';
const NORMALIZED_URL = 'https://example.com/';

function expectApiError(error, expected) {
  assert.ok(error instanceof CitePulseApiError, 'expected CitePulseApiError');
  assert.equal(error.name, 'CitePulseApiError');
  assert.equal(error.statusCode, expected.statusCode);
  assert.equal(error.code, expected.code);
  assert.match(error.message, expected.messagePattern);
  assert.doesNotMatch(error.message, /\bat\s+\S+\s+\(.+:\d+:\d+\)/);
  return true;
}

test('400 responses return an actionable validation error', async () => {
  const fetchImpl = async (input, init) => {
    assert.equal(input, ENDPOINT);
    assert.equal(init.method, 'POST');
    assert.equal(init.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(init.body), {
      url: NORMALIZED_URL,
      forceRefresh: false,
    });
    return new Response('{}', {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  await assert.rejects(
    runCitePulseAudit(URL_INPUT, { apiBase: BASE, fetchImpl }),
    (error) =>
      expectApiError(error, {
        statusCode: 400,
        code: 'BAD_REQUEST',
        messagePattern: /Invalid audit request.*publicly reachable website/,
      })
  );
});

test('429 responses explain the fresh-audit limit and recovery options', async () => {
  const fetchImpl = async () =>
    new Response(
      JSON.stringify({ code: 'RATE_LIMIT_EXCEEDED', error: 'Too many requests' }),
      {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      }
    );

  await assert.rejects(
    runCitePulseAudit(URL_INPUT, { apiBase: BASE, fetchImpl }),
    (error) =>
      expectApiError(error, {
        statusCode: 429,
        code: 'RATE_LIMIT_EXCEEDED',
        messagePattern: /5 fresh audits.*Retry.*https:\/\/citepulse\.pro\/aeo-checker/,
      })
  );
});

test('502 responses from the upstream return retry guidance', async () => {
  const fetchImpl = async () => new Response('upstream unavailable', { status: 502 });

  await assert.rejects(
    runCitePulseAudit(URL_INPUT, { apiBase: BASE, fetchImpl }),
    (error) =>
      expectApiError(error, {
        statusCode: 502,
        code: 'UPSTREAM_ERROR',
        messagePattern: /returned HTTP 502.*Retry shortly.*https:\/\/citepulse\.pro\/aeo-checker/,
      })
  );
});

test('timeouts return a TIMEOUT error with the retry path', async () => {
  const fetchImpl = async (_input, init) =>
    new Promise((_resolve, reject) => {
      init.signal.addEventListener(
        'abort',
        () => {
          const abortError = new Error('The operation was aborted');
          abortError.name = 'AbortError';
          reject(abortError);
        },
        { once: true }
      );
    });

  await assert.rejects(
    runCitePulseAudit(URL_INPUT, {
      apiBase: BASE,
      fetchImpl,
      timeoutMs: 10,
    }),
    (error) =>
      expectApiError(error, {
        statusCode: 504,
        code: 'TIMEOUT',
        messagePattern: /timed out after 10ms.*https:\/\/citepulse\.pro\/aeo-checker/,
      })
  );
});

test('network failures return a readable NETWORK_ERROR', async () => {
  const fetchImpl = async () => {
    throw new TypeError('fetch failed');
  };

  await assert.rejects(
    runCitePulseAudit(URL_INPUT, { apiBase: BASE, fetchImpl }),
    (error) =>
      expectApiError(error, {
        statusCode: 502,
        code: 'NETWORK_ERROR',
        messagePattern: /Network error reaching https:\/\/api\.example\.test\/api\/audit: fetch failed/,
      })
  );
});

test('wrapped production audit responses are unwrapped into AuditReport', async () => {
  const fetchImpl = async () =>
    new Response(
      JSON.stringify({
        auditId: 'outer-audit-id',
        cached: true,
        report: {
          domain: 'example.com',
          url: NORMALIZED_URL,
          totalScore: 92,
          grade: 'A',
          breakdown: [],
          recommendations: {
            priorityActions: [],
            fixes: [],
            botStatuses: [],
          },
          createdAt: '2026-12-21T00:00:00.000Z',
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );

  const report = await runCitePulseAudit(URL_INPUT, { apiBase: BASE, fetchImpl });

  assert.equal(report.auditId, 'outer-audit-id');
  assert.equal(report.cached, true);
  assert.equal(report.domain, 'example.com');
  assert.equal(report.totalScore, 92);
  assert.equal(report.grade, 'A');
});
