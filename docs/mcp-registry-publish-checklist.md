# MCP Registry publish checklist (owner)

> **Paused — do not run.** CitePulse (`citepulse.pro`) was archived on 2026-12-25 and this package is unmaintained.
> Its stateless audit capability, including the R01–R16 `robots.txt` rules, now lives in <https://aeochart.com/checker>.
> The Official MCP Registry submission for `io.github.goudaren0528/citepulse-mcp` is paused; the steps below are kept for historical reference only.

`citepulse-mcp@0.1.1` adds the registry-required `mcpName`; only the authenticated registry publish remains.
Prerequisites: `brew install mcp-publisher`, GitHub account `goudaren0528`.
1. `mcp-publisher login github` (device flow)
2. `mcp-publisher publish`
3. Verify: `curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.goudaren0528/citepulse-mcp"`
Verify page: <https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.goudaren0528/citepulse-mcp>
