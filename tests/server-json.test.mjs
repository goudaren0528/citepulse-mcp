import test from 'node:test';
import assert from 'node:assert/strict';
import { validateServerJson } from '../scripts/validate-server-json.mjs';

test('server.json validates against the official MCP Registry schema', async () => {
  const { errors } = await validateServerJson();
  assert.deepEqual(errors, []);
});
