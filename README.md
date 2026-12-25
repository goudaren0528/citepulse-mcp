# citepulse-mcp

> [!IMPORTANT]
> **Archived on 2026-12-25.** CitePulse (`citepulse.pro`) has been archived and is no longer maintained.
> The stateless audit capability of this package now lives in the **[AEO Chart checker](https://aeochart.com/checker)**,
> which includes the R01–R16 `robots.txt` rules.
> This MCP package is **no longer maintained**, and its submission to the Official MCP Registry is **paused**.
> The source, tests, and published `citepulse-mcp@0.1.1` remain available for reference but are not updated, and the
> hosted `https://citepulse.pro/api/audit` endpoint used below may stop responding.

Read-only CLI & Model Context Protocol (MCP) server for **[CitePulse](https://citepulse.pro)** (`citepulse.pro`).

Audit any public website for AI search readiness (`robots.txt` AI crawler access, JSON-LD structured data, citable content structure, metadata/canonical, sitemap, and `llms.txt`) and generate an **Agent-Ready Markdown Fix Task** directly inside **Claude Code**, **Cursor**, or **Codex**.

## Safety & Read-Only Guarantee

- **100% read-only**: Calls `POST https://citepulse.pro/api/audit` on public URLs only.
- **No repository write access**: Never edits your local files, never opens PRs, and never accesses private credentials.
- **Rate limits**: Cached results (24h) are unlimited; fresh uncached audits (`forceRefresh: true`) share the free public limit of 5 per IP per 24 hours. For ongoing weekly multi-engine tracking, see [CitePulse](https://citepulse.pro).

## Quick Setup (MCP)

### Claude Code
```bash
claude mcp add citepulse -- npx -y citepulse-mcp
```

### Cursor (`.cursor/mcp.json`)
```json
{
  "mcpServers": {
    "citepulse": {
      "command": "npx",
      "args": ["-y", "citepulse-mcp"]
    }
  }
}
```

### Codex (`~/.codex/config.toml`)
```toml
[mcp_servers.citepulse]
command = "npx"
args = ["-y", "citepulse-mcp"]
```

## Available MCP Tools

| Tool | Parameters | Description |
| --- | --- | --- |
| `lint_ai_readiness` | `url: string`, `forceRefresh?: boolean` | Returns structured 0–100 score, 6-dimension breakdown, 5 AI crawler statuses (`GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`), and public report link. |
| `get_agent_fix_spec` | `url: string`, `forceRefresh?: boolean` | Returns a Markdown fix task spec with failing checks, required file changes, and a post-deploy verification command. |

## CLI Usage

```bash
# Terminal summary
npx citepulse-mcp audit https://example.com

# Markdown fix task for Claude Code / Cursor
npx citepulse-mcp audit https://example.com --agent-spec

# Raw JSON
npx citepulse-mcp audit https://example.com --json

# Force fresh audit after deploy
npx citepulse-mcp audit https://example.com --refresh
```

## Official MCP Registry

**Paused.** Because CitePulse was archived on 2026-12-25, this package is **not** submitted to the Official MCP Registry. The prepared metadata — registered name `io.github.goudaren0528/citepulse-mcp` in `server.json` and `package.json#mcpName` — is kept as-is for reference only; no further `mcp-publisher` run will be performed. Superseded by <https://aeochart.com/checker>.

## Archive Notice

- **Status**: archived and unmaintained as of 2026-12-25.
- **Superseded by**: <https://aeochart.com/checker> — the stateless AI search readiness / AEO audit, including the R01–R16 `robots.txt` rules, has moved there.
- **Version**: stays at `0.1.1`; no new npm release and no version bump for this notice.
- **Code & tests**: left unchanged so the historical behaviour stays reproducible.

## License

MIT — built by [CitePulse](https://citepulse.pro/aeo-checker) (archived 2026-12-25).
