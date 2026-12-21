import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { CitePulseApiError, runCitePulseAudit } from './client.js';
import { buildAgentFixTaskMarkdown } from './formatter.js';

export function createCitePulseServer(): McpServer {
  const server = new McpServer({
    name: 'citepulse-mcp',
    version: '0.1.0',
  });

  server.tool(
    'lint_ai_readiness',
    'Read-only CitePulse technical AI search readiness audit (robots.txt AI crawlers, JSON-LD schema, content structure, metadata/canonical, sitemap, llms.txt). Never modifies local files.',
    {
      url: z.string().min(1).describe('Public website URL to audit (e.g. https://example.com)'),
      forceRefresh: z
        .boolean()
        .optional()
        .default(false)
        .describe('Set true to bypass 24h cache after deploying fixes (counts toward 5/day IP limit).'),
    },
    async ({ url, forceRefresh }) => {
      try {
        const report = await runCitePulseAudit(url, { forceRefresh });
        const structured = {
          domain: report.domain,
          url: report.url,
          totalScore: report.totalScore,
          grade: report.grade,
          cached: report.cached,
          reportPath: `/audit/${report.auditId}`,
          reportUrl: `https://citepulse.pro/audit/${report.auditId}`,
          breakdown: report.breakdown.map((dim) => ({
            key: dim.key,
            label: dim.label,
            score: dim.score,
            maxScore: dim.maxScore,
            status: dim.status,
            summary: dim.summary,
            failedChecks: dim.checks.filter((c) => !c.passed),
          })),
          botStatuses: report.recommendations.botStatuses,
          neededFixes: report.recommendations.fixes
            .filter((f) => f.needed)
            .map((f) => ({ id: f.id, filename: f.filename, title: f.title })),
        };
        return {
          content: [{ type: 'text', text: JSON.stringify(structured, null, 2) }],
        };
      } catch (err) {
        const msg =
          err instanceof CitePulseApiError
            ? err.message
            : 'Unable to complete CitePulse audit. Please retry or visit https://citepulse.pro/aeo-checker.';
        return {
          isError: true,
          content: [{ type: 'text', text: msg }],
        };
      }
    }
  );

  server.tool(
    'get_agent_fix_spec',
    'Read-only tool that audits a URL via CitePulse and returns a Markdown fix task spec ready for Claude Code / Cursor / Codex to review and apply.',
    {
      url: z.string().min(1).describe('Public website URL to audit (e.g. https://example.com)'),
      forceRefresh: z
        .boolean()
        .optional()
        .default(false)
        .describe('Set true to bypass 24h cache after deploying fixes.'),
    },
    async ({ url, forceRefresh }) => {
      try {
        const report = await runCitePulseAudit(url, { forceRefresh });
        const markdown = buildAgentFixTaskMarkdown(report);
        return {
          content: [{ type: 'text', text: markdown }],
        };
      } catch (err) {
        const msg =
          err instanceof CitePulseApiError
            ? err.message
            : 'Unable to generate CitePulse fix spec. Please retry or visit https://citepulse.pro/aeo-checker.';
        return {
          isError: true,
          content: [{ type: 'text', text: msg }],
        };
      }
    }
  );

  return server;
}

export async function startStdioServer(): Promise<void> {
  const server = createCitePulseServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
