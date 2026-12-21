#!/usr/bin/env node
import { CitePulseApiError, runCitePulseAudit } from './client.js';
import { buildAgentFixTaskMarkdown, formatTerminalSummary } from './formatter.js';
import { startStdioServer } from './server.js';

function printHelp(): void {
  console.log(`citepulse-mcp v0.1.0 — Read-only AI Search Readiness CLI & MCP Server

Usage:
  citepulse-mcp                              Start MCP stdio server (for Claude Code / Cursor / Codex)
  citepulse-mcp audit <url>                  Run audit and print terminal summary
  citepulse-mcp audit <url> --agent-spec     Output Markdown fix task for Coding Agents
  citepulse-mcp audit <url> --json           Output raw JSON report
  citepulse-mcp audit <url> --refresh        Bypass 24h cache (counts toward 5/day IP limit)
  citepulse-mcp --help                       Show this help

Powered by CitePulse (https://citepulse.pro/aeo-checker)`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    await startStdioServer();
    return;
  }

  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  if (args[0] === 'audit') {
    const url = args[1];
    if (!url || url.startsWith('-')) {
      console.error('Error: Missing URL. Usage: citepulse-mcp audit <url> [--agent-spec|--json|--refresh]');
      process.exit(1);
    }
    const asAgentSpec = args.includes('--agent-spec');
    const asJson = args.includes('--json');
    const forceRefresh = args.includes('--refresh');

    try {
      const report = await runCitePulseAudit(url, { forceRefresh });
      if (asJson) {
        console.log(JSON.stringify(report, null, 2));
      } else if (asAgentSpec) {
        console.log(buildAgentFixTaskMarkdown(report));
      } else {
        console.log(formatTerminalSummary(report));
      }
      return;
    } catch (err) {
      if (err instanceof CitePulseApiError) {
        console.error(`Error (${err.statusCode}): ${err.message}`);
      } else {
        console.error('Error: Failed to complete CitePulse audit.');
      }
      process.exit(1);
    }
  }

  console.error(`Unknown command: ${args[0]}. Run "citepulse-mcp --help" for usage.`);
  process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
