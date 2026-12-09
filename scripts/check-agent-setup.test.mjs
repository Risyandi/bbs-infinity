// Validates the AI agent setup: instructions, memory, steering, stack docs, and repo hygiene.
// Run with: npm test (uses node:test; no runtime dependencies in this check).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const lineCount = (rel) => read(rel).split(/\r?\n/).length;

const requiredFiles = [
  'AGENTS.md',
  'CLAUDE.md',
  'README.md',
  'package.json',
  '.gitignore',
  '.editorconfig',
  'bulletin-board-system/AGENTS.md',
  '.kiro/steering/product.md',
  '.kiro/steering/tech.md',
  '.kiro/steering/structure.md',
  'memory/README.md',
  'memory/progress.md',
  'memory/decisions.md',
  'memory/glossary.md',
];

test('all required setup files exist', () => {
  const missing = requiredFiles.filter((f) => !existsSync(join(root, f)));
  assert.deepEqual(missing, [], `Missing files: ${missing.join(', ')}`);
});

test('package.json defines a test script and requires Node.js 22.17 or newer', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.scripts && pkg.scripts.test, 'scripts.test is required');
  assert.equal(pkg.engines && pkg.engines.node, '>=22.17', 'engines.node must be ">=22.17"');
});

test('.gitignore excludes secrets, dependencies, and SvelteKit build cache', () => {
  const lines = read('.gitignore').split(/\r?\n/);
  for (const entry of ['.env', 'node_modules/', '.svelte-kit/']) {
    assert.ok(lines.includes(entry), `.gitignore must include ${entry}`);
  }
});

test('.editorconfig sets UTF-8 and LF', () => {
  const ec = read('.editorconfig');
  assert.match(ec, /charset\s*=\s*utf-8/);
  assert.match(ec, /end_of_line\s*=\s*lf/);
});

test('memory/progress.md stays short enough to load every session', () => {
  assert.ok(lineCount('memory/progress.md') <= 100, 'progress.md must be 100 lines or fewer');
});

test('memory/decisions.md records ADR-001 to ADR-005', () => {
  const text = read('memory/decisions.md');
  for (const id of ['ADR-001', 'ADR-002', 'ADR-003', 'ADR-004', 'ADR-005']) {
    assert.match(text, new RegExp(`^## ${id}`, 'm'), `${id} heading missing`);
  }
});

test('memory/README.md documents the memory protocol and secret rule', () => {
  const text = read('memory/README.md');
  assert.match(text, /append/i, 'must say decisions are append-only');
  assert.match(text, /secret/i, 'must forbid storing secrets');
});

test('AGENTS.md has required sections, the stack, and stays concise', () => {
  const text = read('AGENTS.md');
  const headings = [
    '## Project overview',
    '## Setup and test commands',
    '## Code style',
    '## Memory protocol',
    '## Safety rules',
    '## Definition of done',
  ];
  for (const h of headings) {
    assert.ok(text.includes(h), `missing heading: ${h}`);
  }
  assert.ok(text.includes('npm test'), 'must name the test command');
  for (const term of ['SvelteKit', 'Tailwind', 'Fastify', 'clean architecture']) {
    assert.ok(text.includes(term), `AGENTS.md must mention ${term}`);
  }
  assert.ok(lineCount('AGENTS.md') <= 150, 'AGENTS.md must be 150 lines or fewer');
});

test('nested bulletin-board-system/AGENTS.md marks source data read-only', () => {
  assert.match(read('bulletin-board-system/AGENTS.md'), /read-only/i);
});

test('CLAUDE.md imports AGENTS.md so rules are not duplicated', () => {
  assert.match(read('CLAUDE.md'), /@AGENTS\.md/);
});

test('steering files use front matter with an inclusion mode', () => {
  for (const f of ['product', 'tech', 'structure']) {
    const text = read(`.kiro/steering/${f}.md`);
    assert.match(text, /^---\r?\n[\s\S]*?inclusion:\s*always[\s\S]*?\r?\n---/, `${f}.md front matter`);
  }
});

test('steering files do not duplicate the AGENTS.md safety section', () => {
  for (const f of ['product', 'tech', 'structure']) {
    assert.ok(!read(`.kiro/steering/${f}.md`).includes('## Safety rules'), `${f}.md duplicates safety rules`);
  }
});

test('tech.md names the approved stack', () => {
  const text = read('.kiro/steering/tech.md');
  for (const term of ['SvelteKit', 'Tailwind CSS', 'Fastify', 'Node.js 22.17', 'node:test']) {
    assert.ok(text.includes(term), `tech.md must mention ${term}`);
  }
});

test('structure.md describes the frontend and backend layers', () => {
  const text = read('.kiro/steering/structure.md');
  for (const term of ['frontend/', 'backend/', 'domain', 'ports', 'adapters', 'application']) {
    assert.ok(text.includes(term), `structure.md must mention ${term}`);
  }
});

test('README links to AGENTS.md and describes the stack', () => {
  const text = read('README.md');
  assert.match(text, /\]\(AGENTS\.md\)/);
  assert.ok(text.includes('SvelteKit') && text.includes('Fastify'), 'README stack must name SvelteKit and Fastify');
});
