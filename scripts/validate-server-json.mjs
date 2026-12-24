#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';

const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA_FILE = 'schemas/2025-12-11/server.schema.json';
const SEMVER_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/;

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

export async function loadProject(rootDir = PROJECT_ROOT) {
  const [server, pkg, schema] = await Promise.all([
    readJson(join(rootDir, 'server.json')),
    readJson(join(rootDir, 'package.json')),
    readJson(join(rootDir, SCHEMA_FILE)),
  ]);
  return { server, pkg, schema };
}

function compareSemver(a, b) {
  const left = a.split('-')[0].split('.').map(Number);
  const right = b.split('-')[0].split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    if (left[i] !== right[i]) return left[i] - right[i];
  }
  return 0;
}

function githubOwner(repositoryUrl) {
  const match = /github\.com[/:]([^/]+)\//.exec(repositoryUrl ?? '');
  return match?.[1];
}

export function collectServerJsonErrors({ server, pkg, schema }) {
  const errors = [];
  const ajv = new Ajv({ allErrors: true, strict: false });
  ajv.addFormat('uri', {
    type: 'string',
    validate: (value) => {
      try {
        new URL(value);
        return true;
      } catch {
        return false;
      }
    },
  });
  const validate = ajv.compile(schema);
  if (!validate(server)) {
    for (const error of validate.errors ?? []) {
      errors.push(`schema ${error.instancePath || '/'} ${error.message}`);
    }
  }

  if (pkg.mcpName !== server.name) {
    errors.push(
      `package.json mcpName (${pkg.mcpName ?? 'missing'}) must equal server.json name (${server.name})`,
    );
  }

  const owner = githubOwner(pkg.repository?.url);
  if (!owner) {
    errors.push('package.json repository.url must point at a GitHub repository');
  } else if (!server.name.toLowerCase().startsWith(`io.github.${owner.toLowerCase()}/`)) {
    errors.push(`server.json name must start with io.github.${owner.toLowerCase()}/`);
  }

  const npmPackage = (server.packages ?? []).find((entry) => entry.registryType === 'npm');
  if (!npmPackage) {
    errors.push('server.json must declare an npm package entry');
  } else if (npmPackage.identifier !== pkg.name) {
    errors.push(
      `server.json npm identifier (${npmPackage.identifier}) must equal package.json name (${pkg.name})`,
    );
  }

  for (const entry of server.packages ?? []) {
    if (entry.version !== server.version) {
      errors.push(
        `server.json package ${entry.identifier} version (${entry.version}) must equal server version (${server.version})`,
      );
    }
  }

  if (!SEMVER_PATTERN.test(server.version)) {
    errors.push(`server.json version "${server.version}" is not a concrete semver version`);
  }
  if (!SEMVER_PATTERN.test(pkg.version)) {
    errors.push(`package.json version "${pkg.version}" is not a concrete semver version`);
  }
  if (
    SEMVER_PATTERN.test(server.version) &&
    SEMVER_PATTERN.test(pkg.version) &&
    compareSemver(server.version, pkg.version) < 0
  ) {
    errors.push(
      `server.json version ${server.version} is behind package.json version ${pkg.version}; keep server.json at the release being published`,
    );
  }

  return errors;
}

export async function validateServerJson(rootDir = PROJECT_ROOT) {
  const project = await loadProject(rootDir);
  return { ...project, errors: collectServerJsonErrors(project) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { server, pkg, errors } = await validateServerJson();
  if (errors.length > 0) {
    console.error(`server.json validation failed (${errors.length}):`);
    for (const error of errors) console.error(`  - ${error}`);
    process.exit(1);
  }
  console.log(
    `server.json OK: ${server.name} ${server.version} -> npm ${pkg.name}@${server.packages[0].version} (package.json ${pkg.version})`,
  );
}
