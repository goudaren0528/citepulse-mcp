# MCP Registry publish checklist (owner)
`citepulse-mcp@0.1.1` adds the registry-required `mcpName`; only the authenticated registry publish remains.
Prerequisites: `brew install mcp-publisher`, GitHub account `goudaren0528`.
1. `mcp-publisher login github` (device flow)
2. `mcp-publisher publish`
3. Verify: `curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.goudaren0528/citepulse-mcp"`
Verify page: <https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.goudaren0528/citepulse-mcp>
