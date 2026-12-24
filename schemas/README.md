# Vendored MCP Registry schema

- Canonical source: <https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json>
- Retrieved and verified: 2026-12-24
- SHA-256: `3fba09590c99f61735d234822279f4223fab9e300c0a81e81c91ab62a4114de0`
- Dialect: JSON Schema draft-07, root `$ref: #/definitions/ServerDetail`
- Used by: `server.json` (`$schema`) and `npm run validate:server-json`

Re-vendor with:

```bash
curl -fsSL https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json \
  -o schemas/2025-12-11/server.schema.json && shasum -a 256 schemas/2025-12-11/server.schema.json
```
