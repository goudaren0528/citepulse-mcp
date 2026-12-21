import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

test('package.json declares bin, MIT license, and MCP SDK dependency', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'citepulse-mcp');
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.bin['citepulse-mcp'], 'dist/cli.js');
  assert.ok(pkg.dependencies['@modelcontextprotocol/sdk']);
  assert.ok(pkg.dependencies['zod']);
});

test('README documents Claude Code, Cursor, and Codex setup plus read-only boundary', () => {
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  assert.match(readme, /claude mcp add citepulse/);
  assert.match(readme, /\.cursor\/mcp\.json/);
  assert.match(readme, /mcp_servers\.citepulse/);
  assert.match(readme, /100% read-only/);
  assert.match(readme, /https:\/\/citepulse\.pro/);
});
