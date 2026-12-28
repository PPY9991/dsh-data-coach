import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8');
const css = source.match(/const STYLE = `([\s\S]*?)`;/)[1];

test('font roles cover Latin, Chinese and technical content without web fonts', () => {
  const stack = (name) => css.match(new RegExp(`--dc-font-${name}:\\s*([^;]+);`))[1];
  const ui = stack('ui');
  const display = stack('display');
  const mono = stack('mono');
  for (const family of ['SF Pro Text', 'Segoe UI', 'PingFang SC', 'Microsoft YaHei']) assert.match(ui, new RegExp(family));
  for (const family of ['SF Pro Display', 'PingFang SC', 'Microsoft YaHei']) assert.match(display, new RegExp(family));
  for (const family of ['SF Mono', 'JetBrains Mono', 'Cascadia Code', 'Menlo', 'Consolas']) assert.match(mono, new RegExp(family));
  assert.doesNotMatch(css, /@import\s|@font-face\s/);
});

test('readable copy stays at 12px or above', () => {
  for (const [, value] of css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) {
    assert.ok(Number(value) >= 12, `font-size ${value}px is below the readability floor`);
  }
});

test('supporting text derives contrast from primary ink instead of host tertiary gray', () => {
  assert.doesNotMatch(css, /--dsw-alias-label-tertiary/);
  assert.match(css, /--dc-text-2:\s*color-mix\(in srgb, var\(--dc-ink\) 80%, transparent\)/);
  assert.match(css, /--dc-text-3:\s*color-mix\(in srgb, var\(--dc-ink\) 66%, transparent\)/);
});

test('stage name is a dark navigation label and action hint sits beside the CTA', () => {
  const stageName = css.match(/\.dc-focus-stage-name\s*\{([^}]*)\}/)[1];
  assert.match(stageName, /color:\s*var\(--dc-ink\)/);
  assert.match(stageName, /font-size:\s*14px/);
  assert.match(stageName, /font-weight:\s*600/);
  const hint = css.match(/\.dc-focus-hint\s*\{([^}]*)\}/)[1];
  assert.match(hint, /color:\s*var\(--dc-text-2\)/);
  assert.match(hint, /font-size:\s*13px/);
  assert.match(source, /dc-focus-actions[\s\S]*?dc-focus-hint/);
  assert.match(source, /dc-progress-mini/);
  assert.doesNotMatch(source, /dc-overview/);
});

test('directional brand icons scale gently on hover and never rotate', () => {
  const mark = css.match(/\.dc-brand-mark\s*\{([^}]*)\}/)[1];
  const sidebar = css.match(/\.dc-sidebar-mark\s*\{([^}]*)\}/)[1];
  const hover = css.match(/\.dc-brand > \.dc-brand-mark:hover,\s*\.dc-sidebar-mark:hover\s*\{([^}]*)\}/)[1];
  assert.match(mark, /transition:\s*transform/);
  assert.match(sidebar, /transition:\s*transform/);
  assert.match(hover, /transform:\s*scale\(1\.1\)/);
  assert.doesNotMatch(hover, /rotate/);
  assert.match(source, /className: 'dc-sidebar-mark'/);
});

test('native button icons stay upright under the Claude Style theme', () => {
  const override = css.match(/body\[data-dsh-claude-style\] button:hover svg,\s*body\[data-dsh-claude-style\] button:hover::before\s*\{([^}]*)\}/);
  assert.ok(override, 'theme-wide button hover override should exist');
  assert.match(override[1], /transform:\s*none\s*!important/);
  assert.doesNotMatch(css, /\[data-pane="sidebar"\] button:hover/);
});
