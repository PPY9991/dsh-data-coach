import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8');
const css = source.match(/const STYLE = `([\s\S]*?)`;/)[1];
const defs = Object.fromEntries(
  [...css.matchAll(/--dc-([\w-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]),
);

function resolve(value) {
  let result = value;
  for (let depth = 0; depth < 8; depth++) {
    result = result.replace(/var\(--dc-([\w-]+)\)/g, (_, key) => defs[key] ?? `var(--dc-${key})`);
  }
  return result;
}

function px(value, label) {
  const resolved = resolve(value);
  const match = resolved.match(/^(\d+(?:\.\d+)?)px$/);
  assert.ok(match, `${label} should resolve to a single px value, got ${resolved}`);
  return Number(match[1]);
}

test('spacing tokens stay on the 4px grid and descend inward', () => {
  for (const key of ['space-1', 'space-2', 'space-3', 'space-4', 'space-5', 'space-6', 'space-8', 'space-10', 'space-12']) {
    const value = px(defs[key], key);
    assert.equal(value % 4, 0, `${key} must be a multiple of 4`);
  }
  const ladder = ['page-x', 'section-gap', 'card-pad', 'group-gap', 'stack-gap', 'inline-gap', 'micro-gap'].map((key) => px(defs[key], key));
  assert.deepEqual(ladder, [32, 24, 20, 16, 12, 8, 4]);
});

test('every layout margin, padding and gap resolves to a multiple of 4px', () => {
  const declaration = /\b(margin(?:-[a-z]+)?|padding(?:-[a-z]+)?|gap|row-gap|column-gap)\s*:\s*([^;}]+)/g;
  for (const [, property, value] of css.matchAll(declaration)) {
    const resolved = resolve(value);
    for (const match of resolved.matchAll(/(-?\d+(?:\.\d+)?)px/g)) {
      assert.ok(Number(match[1]) % 4 === 0, `${property}: ${value} resolves to ${resolved}`);
    }
  }
});

test('form fields avoid stacked bottom and top margins', () => {
  const field = css.match(/\.dc-field\s*\{([^}]*)\}/)[1];
  assert.doesNotMatch(field, /margin-bottom/);
  assert.match(css, /\.dc-field \+ \.dc-field\s*\{[^}]*margin-top:\s*var\(--dc-group-gap\)/);
  assert.match(css, /\.dc-field \+ \.dc-actions\s*\{[^}]*margin-top:\s*var\(--dc-group-gap\)/);
});
