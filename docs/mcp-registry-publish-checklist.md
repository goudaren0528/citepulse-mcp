# MCP Registry publish checklist (owner)
`0.1.0` is already on npm and immutable without `mcpName`, so registry publication requires `citepulse-mcp@0.1.1`; `server.json` already pins `0.1.1`.
Prerequisites: PR merged, `npm login` done, `brew install mcp-publisher`, GitHub account `goudaren0528`.
1. `npm version 0.1.1 --no-git-tag-version`
2. `npm publish --access public`
3. `node scripts/validate-server-json.mjs`
4. `mcp-publisher login github` (device flow)
5. `mcp-publisher publish`
6. Verify: `curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.goudaren0528/citepulse-mcp"`
Verify page: <https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.goudaren0528/citepulse-mcp>
