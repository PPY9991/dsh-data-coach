window.__ModuleLoader__.load({
  id: 'dsh-data-coach',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useMemo, useCallback, useRef } = React;
    const MASTERY_NAMES = { 1: '识别', 2: '应用', 3: '迁移', 4: '影响' };
    const learnerDraft = (learner = {}) => ({
      name: learner.name || '',
      goal: learner.goal || '',
      dailyMinutes: learner.dailyMinutes || 45,
      obsidianVault: learner.obsidianVault || '',
    });

    const STYLE = `
/* Data Lab visual system
   Type:
   - UI and body: SF Pro Text / Segoe UI for Latin and digits, PingFang SC / Microsoft YaHei for Chinese.
   - Display: SF Pro Display for large lesson titles and key numbers; Chinese falls back to PingFang SC Semibold.
   - Technical: SF Mono / JetBrains Mono / Cascadia Code for counters, indices and prompts; code falls back to Menlo / Consolas.
   Chinese and English share one optical size per role, so mixed course names do not jump in weight or size.
   Readable supporting copy stays at 12px or above and never uses a low-contrast tertiary token. */
/* Spacing scale: 4px base. Outer → inner: page 32 / section 24 / card 20 / group 16 / stack 12 / inline 8 / micro 4. */
.dc-root {
  --dc-blue: #2563eb;
  --dc-blue-strong: #1d4ed8;
  --dc-green: #15803d;
  --dc-amber: #b45309;
  --dc-red: #b91c1c;
  --dc-ink: var(--dsw-alias-label-primary, #172033);
  --dc-text-2: color-mix(in srgb, var(--dc-ink) 80%, transparent);
  --dc-text-3: color-mix(in srgb, var(--dc-ink) 66%, transparent);
  --dc-muted: var(--dc-text-2);
  --dc-dim: var(--dc-text-3);
  --dc-border: var(--dsw-alias-border-l1, rgba(23, 32, 51, .11));
  --dc-border-2: var(--dsw-alias-border-l2, rgba(23, 32, 51, .2));
  --dc-surface: var(--dsw-alias-bg-layer-1, #ffffff);
  --dc-surface-2: var(--dsw-alias-bg-layer-2, #f7f8fa);
  --dc-surface-3: var(--dsw-alias-bg-layer-3, #eef1f5);
  --dc-base: var(--dsw-alias-bg-base, #ffffff);
  --dc-font-ui: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", "Inter", "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --dc-font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", "Inter", "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --dc-font-mono: "SF Mono", "JetBrains Mono", "Cascadia Code", "Roboto Mono", ui-monospace, Menlo, Consolas, monospace;
  --dc-space-1: 4px;
  --dc-space-2: 8px;
  --dc-space-3: 12px;
  --dc-space-4: 16px;
  --dc-space-5: 20px;
  --dc-space-6: 24px;
  --dc-space-8: 32px;
  --dc-space-10: 40px;
  --dc-space-12: 48px;
  --dc-page-x: var(--dc-space-8);
  --dc-section-gap: var(--dc-space-6);
  --dc-card-pad: var(--dc-space-5);
  --dc-group-gap: var(--dc-space-4);
  --dc-stack-gap: var(--dc-space-3);
  --dc-inline-gap: var(--dc-space-2);
  --dc-micro-gap: var(--dc-space-1);
  --dc-radius-sm: 8px;
  --dc-radius-md: 12px;
  --dc-radius-lg: 16px;
  height: 100%;
  overflow: auto;
  background: var(--dc-base);
  color: var(--dc-ink);
  font-family: var(--dc-font-ui);
  font-size: 14px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
.dc-root *, .dc-root *::before, .dc-root *::after { box-sizing: border-box; }
.dc-root button, .dc-root input, .dc-root textarea, .dc-root select { font: inherit; }
.dc-root button { cursor: pointer; }
.dc-root button:disabled { cursor: not-allowed; }
.dc-root button:focus-visible, .dc-root input:focus-visible, .dc-root textarea:focus-visible, .dc-root select:focus-visible, .dc-root summary:focus-visible, .dc-root a:focus-visible {
  outline: 2px solid var(--dc-blue);
  outline-offset: 2px;
}
.dc-root .dc-textarea:focus-visible, .dc-root .dc-input:focus-visible, .dc-root .dc-select:focus-visible { outline: none; }
.dc-shell { max-width: 980px; margin: 0 auto; padding: var(--dc-space-6) var(--dc-page-x) var(--dc-space-12); }

.dc-top { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: var(--dc-space-5); padding: 0 0 var(--dc-space-5); border-bottom: 1px solid var(--dc-border); }
.dc-brand { justify-self: start; display: flex; align-items: center; gap: var(--dc-inline-gap); font-family: var(--dc-font-display); font-size: 18px; font-weight: 700; letter-spacing: -.01em; white-space: nowrap; }
.dc-brand-mark { display: block; flex-shrink: 0; transform-origin: center; transition: transform .16s cubic-bezier(.2, .8, .2, 1); }
.dc-sidebar-mark { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; transform-origin: center; transition: transform .16s cubic-bezier(.2, .8, .2, 1); }
.dc-brand > .dc-brand-mark:hover, .dc-sidebar-mark:hover { transform: scale(1.1); }
.dc-sidebar-mark .dc-brand-mark { transition: none; }
/* Claude Style rotates every hovered button SVG (and pseudo-element glyph) by 90°.
   That breaks navigation icons across the Harness, not only this plugin. Cancel the
   theme's generic transform; our BrandMark keeps its own subtle scale on the wrapper. */
body[data-dsh-claude-style] button:hover svg,
body[data-dsh-claude-style] button:hover::before { transform: none !important; }
.dc-nav { justify-self: center; display: inline-flex; align-items: center; gap: 4px; padding: 4px; border: 1px solid var(--dc-border); border-radius: 14px; background: var(--dc-surface-2); }
.dc-navbtn { min-width: 112px; min-height: 40px; border: 1px solid transparent; background: transparent; color: var(--dc-text-2); padding: 0 24px; border-radius: 10px; font-size: 15px; font-weight: 600; line-height: 1.4; transition: background .15s ease, color .15s ease, border-color .15s ease, box-shadow .15s ease; }
.dc-navbtn:hover { color: var(--dc-ink); background: color-mix(in srgb, var(--dc-base) 55%, transparent); }
.dc-navbtn.is-active { color: color-mix(in srgb, var(--dc-blue) 78%, var(--dc-ink)); background: var(--dc-base); border-color: color-mix(in srgb, var(--dc-blue) 28%, var(--dc-border)); box-shadow: 0 1px 2px rgba(15, 23, 42, .08); font-weight: 700; }
.dc-icon-btn { justify-self: end; display: grid; place-items: center; width: 36px; height: 36px; flex-shrink: 0; border: 1px solid transparent; border-radius: var(--dc-radius-sm); background: transparent; color: var(--dc-text-2); }
.dc-icon-btn:hover:not(:disabled) { background: var(--dc-surface-2); color: var(--dc-ink); border-color: var(--dc-border); }

.dc-btn { display: inline-flex; align-items: center; justify-content: center; gap: var(--dc-inline-gap); min-height: 38px; border: 1px solid transparent; border-radius: var(--dc-radius-sm); padding: var(--dc-inline-gap) var(--dc-group-gap); font-size: 14px; font-weight: 600; line-height: 1.35; white-space: nowrap; transition: background .15s ease, border-color .15s ease, color .15s ease; }
.dc-btn:disabled { opacity: .5; }
.dc-btn-primary { background: var(--dc-blue); color: #ffffff; border-color: var(--dc-blue); }
.dc-btn-primary:hover:not(:disabled) { background: var(--dc-blue-strong); border-color: var(--dc-blue-strong); }
.dc-btn-soft { background: var(--dc-surface-2); color: var(--dc-ink); border-color: var(--dc-border); }
.dc-btn-soft:hover:not(:disabled) { background: var(--dc-surface-3); border-color: var(--dc-border-2); }
.dc-btn-ghost { background: transparent; color: var(--dc-text-2); border-color: transparent; }
.dc-btn-ghost:hover:not(:disabled) { background: var(--dc-surface-2); color: var(--dc-ink); }
.dc-btn-danger { background: transparent; color: var(--dc-red); border-color: var(--dc-border); }
.dc-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--dc-red) 7%, transparent); border-color: color-mix(in srgb, var(--dc-red) 35%, var(--dc-border)); }
.dc-btn-sm { min-height: 34px; padding: var(--dc-space-1) var(--dc-stack-gap); font-size: 13px; border-radius: var(--dc-radius-sm); }
.dc-btn-lg { min-height: 44px; padding: var(--dc-inline-gap) var(--dc-space-5); font-size: 14.5px; border-radius: var(--dc-radius-md); }
.dc-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--dc-inline-gap); margin-top: var(--dc-stack-gap); }

.dc-bar { display: block; height: 4px; border-radius: 999px; background: var(--dc-surface-3); overflow: hidden; }
.dc-bar > i { display: block; height: 100%; border-radius: inherit; background: var(--dc-blue); transition: width .25s ease; }

/* Learning overview: one balanced hero instead of a separate progress line and a tall single-column card. */
.dc-focus {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(320px, 360px);
  align-items: center;
  gap: var(--dc-section-gap);
  margin-top: var(--dc-section-gap);
  padding: var(--dc-card-pad) var(--dc-space-6);
  border: 1px solid color-mix(in srgb, var(--dc-blue) 16%, var(--dc-border));
  border-radius: var(--dc-radius-lg);
  background: linear-gradient(135deg, color-mix(in srgb, var(--dc-blue) 6%, var(--dc-surface)) 0%, var(--dc-surface) 62%);
  box-shadow: 0 1px 2px rgba(15, 23, 42, .04), 0 16px 32px -28px rgba(37, 99, 235, .45);
}
.dc-focus-main { min-width: 0; }
.dc-focus-eyebrow { display: flex; align-items: center; flex-wrap: wrap; gap: var(--dc-inline-gap); margin: 0; }
.dc-focus-stage-index { display: inline-flex; align-items: center; flex-shrink: 0; padding: var(--dc-space-1) var(--dc-inline-gap); border-radius: 6px; background: color-mix(in srgb, var(--dc-blue) 11%, transparent); color: var(--dc-blue-strong); font-size: 12px; font-weight: 700; line-height: 1.45; letter-spacing: .02em; white-space: nowrap; }
.dc-focus-stage-name { color: var(--dc-ink); font-size: 14px; font-weight: 600; line-height: 1.5; }
.dc-focus-title { margin: var(--dc-inline-gap) 0 0; max-width: 760px; color: var(--dc-ink); font-family: var(--dc-font-display); font-size: 28px; font-weight: 700; line-height: 1.35; letter-spacing: -.015em; }
.dc-focus-meta { display: flex; align-items: center; flex-wrap: wrap; gap: var(--dc-inline-gap); margin-top: var(--dc-stack-gap); color: var(--dc-text-2); font-size: 13.5px; line-height: 1.5; }
.dc-focus-meta-item { white-space: nowrap; font-variant-numeric: tabular-nums; }
.dc-meta-dot { width: 3px; height: 3px; flex-shrink: 0; border-radius: 50%; background: var(--dc-text-3); }
.dc-focus-side { display: flex; flex-direction: column; gap: var(--dc-stack-gap); min-width: 0; padding-left: var(--dc-space-6); border-left: 1px solid var(--dc-border); }
.dc-progress-mini { display: flex; flex-direction: column; gap: var(--dc-inline-gap); }
.dc-progress-head { display: flex; align-items: baseline; justify-content: space-between; gap: var(--dc-stack-gap); color: var(--dc-text-2); font-size: 13px; font-weight: 500; line-height: 1.5; }
.dc-progress-count { color: var(--dc-ink); font-family: var(--dc-font-mono); font-size: 12.5px; font-weight: 600; white-space: nowrap; }
.dc-progress-breakdown { display: flex; flex-wrap: wrap; gap: var(--dc-micro-gap) var(--dc-stack-gap); color: var(--dc-text-2); font-size: 12.5px; line-height: 1.5; font-variant-numeric: tabular-nums; }
.dc-progress-breakdown span { white-space: nowrap; }
.dc-progress-breakdown b { color: var(--dc-ink); font-weight: 600; }
.dc-focus-actions { display: flex; align-items: center; flex-wrap: wrap; gap: var(--dc-stack-gap); }
.dc-focus-hint { margin: 0; color: var(--dc-text-2); font-size: 13px; line-height: 1.5; }

.dc-roadmap-head { display: flex; align-items: baseline; justify-content: space-between; gap: var(--dc-stack-gap); margin: var(--dc-section-gap) 0 var(--dc-group-gap); }
.dc-roadmap-head h2 { margin: 0; color: var(--dc-ink); font-family: var(--dc-font-display); font-size: 17px; font-weight: 700; letter-spacing: -.01em; }
.dc-roadmap-meta { color: var(--dc-text-2); font-size: 13px; line-height: 1.5; white-space: nowrap; }
.dc-phase + .dc-phase { margin-top: var(--dc-section-gap); }
.dc-phase-head { display: flex; align-items: center; gap: var(--dc-inline-gap); margin-bottom: var(--dc-stack-gap); }
.dc-phase-dot { width: 8px; height: 8px; flex-shrink: 0; border-radius: 50%; background: var(--dc-phase-color, var(--dc-blue)); }
.dc-phase-head h3 { margin: 0; color: var(--dc-ink); font-size: 13.5px; font-weight: 600; line-height: 1.5; white-space: nowrap; }
.dc-phase-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dc-text-2); font-size: 14px; font-weight: 500; line-height: 1.5; }
.dc-phase-count { margin-left: auto; color: var(--dc-text-2); font-family: var(--dc-font-mono); font-size: 12.5px; line-height: 1.5; white-space: nowrap; font-variant-numeric: tabular-nums; }
.dc-stage-list { border-top: 1px solid var(--dc-border); }
.dc-stage { border-bottom: 1px solid var(--dc-border); }
.dc-stage-btn { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto 72px 64px 20px; align-items: center; gap: var(--dc-inline-gap); width: calc(100% + 16px); margin: 0 -8px; padding: var(--dc-stack-gap) var(--dc-inline-gap); border: 0; border-radius: var(--dc-radius-sm); background: transparent; color: inherit; text-align: left; }
.dc-stage-btn:hover { background: var(--dc-surface-2); }
.dc-stage-num { color: var(--dc-text-2); font-family: var(--dc-font-mono); font-size: 12.5px; font-weight: 500; font-variant-numeric: tabular-nums; }
.dc-stage-title { display: flex; align-items: center; flex-wrap: wrap; gap: var(--dc-micro-gap) var(--dc-inline-gap); min-width: 0; color: var(--dc-ink); font-size: 14.5px; font-weight: 600; line-height: 1.45; }
.dc-current { flex-shrink: 0; padding: var(--dc-micro-gap) var(--dc-inline-gap); border-radius: 999px; background: color-mix(in srgb, var(--dc-blue) 12%, transparent); color: var(--dc-blue-strong); font-size: 12px; font-weight: 600; line-height: 1.4; }
.dc-stage-status { display: inline-flex; align-items: center; justify-content: center; padding: 0 8px; border-radius: 999px; font-size: 12px; font-weight: 600; line-height: 1.55; white-space: nowrap; font-variant-numeric: tabular-nums; }
.dc-stage-status.is-learning { background: var(--dc-surface-2); color: var(--dc-text-2); }
.dc-stage-status.is-graduated { background: color-mix(in srgb, var(--dc-green) 12%, transparent); color: var(--dc-green); }
.dc-stage-status.is-ready { background: color-mix(in srgb, var(--dc-amber) 11%, transparent); color: var(--dc-amber); }
.dc-stage-status.is-pending { background: color-mix(in srgb, var(--dc-blue) 10%, transparent); color: var(--dc-blue-strong); }
.dc-stage-weeks { color: var(--dc-text-2); font-size: 12.5px; line-height: 1.5; white-space: nowrap; }
.dc-stage-bar { width: 64px; }
.dc-stage-bar .dc-bar { height: 4px; }
.dc-chevron { display: grid; place-items: center; flex-shrink: 0; color: var(--dc-text-2); transition: transform .18s ease; }
.dc-chevron.is-open { transform: rotate(180deg); }
.dc-stage-body { padding: 0 0 var(--dc-group-gap) var(--dc-space-8); }

.dc-lesson { border-top: 1px solid color-mix(in srgb, var(--dc-border) 75%, transparent); }
.dc-lesson:first-child { border-top: 0; }
.dc-lesson-btn { display: grid; grid-template-columns: 24px minmax(0, 1fr) auto; align-items: center; gap: var(--dc-inline-gap); width: calc(100% + 16px); margin: 0 -8px; padding: var(--dc-inline-gap); border: 0; border-radius: var(--dc-radius-sm); background: transparent; color: inherit; text-align: left; }
.dc-lesson-btn:hover { background: var(--dc-surface-2); }
.dc-lesson-mark { display: flex; justify-content: center; color: var(--dc-text-2); font-family: var(--dc-font-mono); font-size: 12px; line-height: 1.5; font-variant-numeric: tabular-nums; }
.dc-lesson-mark.is-done { color: var(--dc-green); }
.dc-lesson-title { min-width: 0; color: var(--dc-ink); font-size: 14px; font-weight: 500; line-height: 1.55; }
.dc-lesson-hours { flex-shrink: 0; color: var(--dc-text-2); font-size: 12.5px; line-height: 1.5; white-space: nowrap; }
.dc-lesson-detail { padding: var(--dc-micro-gap) 0 var(--dc-group-gap) var(--dc-space-8); }
.dc-label { margin-bottom: var(--dc-micro-gap); color: var(--dc-text-2); font-size: 12.5px; font-weight: 600; line-height: 1.5; }
.dc-points { margin: 0; padding-left: var(--dc-space-5); color: var(--dc-text-2); font-size: 13.5px; line-height: 1.75; }
.dc-practice { margin-top: var(--dc-stack-gap); padding: var(--dc-stack-gap) var(--dc-group-gap); border: 1px solid var(--dc-border); border-radius: var(--dc-radius-md); background: var(--dc-surface-2); }
.dc-practice p { margin: 0; color: var(--dc-ink); font-size: 13.5px; line-height: 1.7; }
.dc-practice .dc-deliverable { margin-top: var(--dc-micro-gap); color: var(--dc-text-2); font-size: 13px; }
.dc-deliverable b, .dc-evidence b { color: var(--dc-ink); font-weight: 600; }
.dc-evidence { margin: var(--dc-inline-gap) 0 0; color: var(--dc-text-2); font-size: 13px; line-height: 1.65; }

.dc-pill { display: inline-flex; align-items: center; flex-shrink: 0; padding: var(--dc-micro-gap) var(--dc-inline-gap); border-radius: 999px; font-size: 12px; font-weight: 600; line-height: 1.4; white-space: nowrap; }
.dc-pill-l1 { background: var(--dc-surface-3); color: var(--dc-text-2); }
.dc-pill-l2 { background: color-mix(in srgb, var(--dc-blue) 10%, transparent); color: var(--dc-blue-strong); }
.dc-pill-l3 { background: color-mix(in srgb, var(--dc-green) 12%, transparent); color: var(--dc-green); }
.dc-pill-l4 { background: color-mix(in srgb, var(--dc-amber) 12%, transparent); color: var(--dc-amber); }

.dc-project { margin-top: var(--dc-group-gap); padding: var(--dc-group-gap); border: 1px solid var(--dc-border); border-radius: var(--dc-radius-md); background: var(--dc-surface-2); }
.dc-project-head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--dc-stack-gap); }
.dc-project-label { color: var(--dc-text-2); font-size: 12.5px; font-weight: 600; line-height: 1.5; }
.dc-project-title { margin-top: var(--dc-micro-gap); color: var(--dc-ink); font-size: 14.5px; font-weight: 600; line-height: 1.5; }
.dc-details { margin-top: var(--dc-inline-gap); color: var(--dc-text-2); font-size: 13px; }
.dc-stage-body > .dc-details { margin-top: var(--dc-stack-gap); }
.dc-details summary { cursor: pointer; width: fit-content; border-radius: 4px; color: var(--dc-text-2); font-size: 13px; font-weight: 500; line-height: 1.6; }
.dc-details summary:hover { color: var(--dc-ink); }
.dc-details-body { padding-top: var(--dc-inline-gap); line-height: 1.75; }
.dc-details-body p { margin: 0 0 var(--dc-inline-gap); }
.dc-details-body p:last-child { margin-bottom: 0; }
.dc-details-body b { color: var(--dc-ink); font-weight: 600; }
.dc-resource { display: block; margin-top: var(--dc-inline-gap); padding: var(--dc-inline-gap) 0; border-top: 1px solid var(--dc-border); color: var(--dc-text-2); text-decoration: none; line-height: 1.55; }
.dc-resource:hover { color: var(--dc-ink); }
.dc-resource-label { display: block; font-size: 13.5px; font-weight: 500; }
.dc-resource-note { display: block; margin-top: 0; color: var(--dc-text-2); font-size: 12.5px; }

.dc-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin-top: var(--dc-space-5); border: 1px solid var(--dc-border); border-radius: var(--dc-radius-lg); background: var(--dc-surface); overflow: hidden; }
.dc-stat { min-width: 0; padding: var(--dc-group-gap) var(--dc-card-pad); }
.dc-stat + .dc-stat { border-left: 1px solid var(--dc-border); }
.dc-stat-num { color: var(--dc-ink); font-family: var(--dc-font-display); font-size: 24px; font-weight: 700; line-height: 1.3; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.dc-stat-label { margin-top: var(--dc-micro-gap); color: var(--dc-text-2); font-size: 13px; line-height: 1.5; }
.dc-columns { margin-top: var(--dc-section-gap); }
.dc-card { min-width: 0; padding: var(--dc-card-pad); border: 1px solid var(--dc-border); border-radius: var(--dc-radius-lg); background: var(--dc-surface); }
.dc-card h3 { margin: 0 0 var(--dc-group-gap); color: var(--dc-ink); font-family: var(--dc-font-display); font-size: 15.5px; font-weight: 700; line-height: 1.4; }
.dc-input::placeholder { color: var(--dc-text-3); opacity: 1; }
.dc-input:focus, .dc-select:focus { border-color: var(--dc-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dc-blue) 14%, transparent); }
.dc-input, .dc-select { display: block; width: 100%; padding: var(--dc-inline-gap) var(--dc-stack-gap); border: 1px solid var(--dc-border-2); border-radius: var(--dc-radius-sm); background: var(--dc-base); color: var(--dc-ink); font-size: 14px; line-height: 1.5; outline: none; }
.dc-hint { margin: var(--dc-group-gap) 0 0; color: var(--dc-text-2); font-size: 13px; line-height: 1.65; }
.dc-field .dc-hint { margin-top: 0; }
.dc-hint code { padding: 0 4px; border: 1px solid var(--dc-border); border-radius: 4px; background: var(--dc-surface-2); color: var(--dc-ink); font-family: var(--dc-font-mono); font-size: 12.5px; }
.dc-field { display: flex; flex-direction: column; gap: var(--dc-inline-gap); }
.dc-field + .dc-field { margin-top: var(--dc-group-gap); }
.dc-field + .dc-actions { margin-top: var(--dc-group-gap); }
.dc-field label { color: var(--dc-text-2); font-size: 13px; font-weight: 600; line-height: 1.5; }
.dc-section-label { display: block; color: var(--dc-text-2); font-size: 13px; font-weight: 600; line-height: 1.55; }
.dc-profile-head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--dc-group-gap); }
.dc-profile-intro { min-width: 0; }
.dc-profile-greeting { margin: var(--dc-micro-gap) 0 0; color: var(--dc-ink); font-family: var(--dc-font-display); font-size: 24px; font-weight: 700; line-height: 1.35; letter-spacing: -.01em; overflow-wrap: anywhere; }
.dc-profile-lede { margin: var(--dc-inline-gap) 0 0; color: var(--dc-text-2); font-size: 14px; line-height: 1.65; }
.dc-profile-tools { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--dc-inline-gap); flex-shrink: 0; }
.dc-profile-body { display: flex; flex-direction: column; gap: var(--dc-group-gap); margin-top: var(--dc-group-gap); padding-top: var(--dc-group-gap); border-top: 1px solid var(--dc-border); }
.dc-profile-block { min-width: 0; }
.dc-profile-label { display: block; color: var(--dc-text-2); font-size: 13px; font-weight: 600; line-height: 1.55; }
.dc-profile-goal { margin: var(--dc-inline-gap) 0 0; color: var(--dc-ink); font-size: 14.5px; line-height: 1.75; }
.dc-profile-facts { display: grid; grid-template-columns: minmax(0, .55fr) minmax(0, 1.45fr); gap: var(--dc-group-gap); padding-top: var(--dc-group-gap); border-top: 1px solid var(--dc-border); }
.dc-profile-fact { min-width: 0; }
.dc-profile-fact-head { display: flex; align-items: center; flex-wrap: wrap; gap: var(--dc-inline-gap); }
.dc-profile-value { display: block; margin-top: var(--dc-inline-gap); color: var(--dc-ink); font-family: var(--dc-font-display); font-size: 18px; font-weight: 700; line-height: 1.45; font-variant-numeric: tabular-nums; }
.dc-profile-status { display: inline-flex; align-items: center; padding: 0 var(--dc-inline-gap); border-radius: 999px; background: var(--dc-surface-3); color: var(--dc-text-2); font-size: 12px; font-weight: 600; line-height: 1.6; white-space: nowrap; }
.dc-profile-status.is-ready { background: color-mix(in srgb, var(--dc-green) 10%, transparent); color: var(--dc-green); }
.dc-profile-path { display: block; margin-top: var(--dc-inline-gap); color: var(--dc-ink); font-family: var(--dc-font-mono); font-size: 13px; line-height: 1.6; overflow-wrap: anywhere; }
.dc-profile-path.is-empty { color: var(--dc-text-2); font-family: var(--dc-font-ui); }
.dc-profile-foot { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--dc-inline-gap); margin-top: var(--dc-group-gap); padding-top: var(--dc-group-gap); border-top: 1px solid var(--dc-border); }
.dc-profile-foot .dc-hint { margin: 0; }
.dc-danger { display: flex; flex-direction: column; align-items: flex-start; gap: var(--dc-inline-gap); margin-top: var(--dc-space-5); padding-top: var(--dc-group-gap); border-top: 1px solid var(--dc-border); }
.dc-danger-text { color: var(--dc-text-2); font-size: 13px; line-height: 1.6; }
.dc-method { margin-top: var(--dc-section-gap); padding-top: var(--dc-group-gap); border-top: 1px solid var(--dc-border); color: var(--dc-text-2); font-size: 13.5px; line-height: 1.75; }
.dc-method summary { cursor: pointer; width: fit-content; border-radius: 4px; color: var(--dc-text-2); font-size: 13.5px; font-weight: 600; }
.dc-method summary:hover { color: var(--dc-ink); }
.dc-method p { max-width: 760px; margin: var(--dc-inline-gap) 0 0; }

.dc-review { margin-top: var(--dc-stack-gap); padding: var(--dc-stack-gap) var(--dc-group-gap); border: 1px solid color-mix(in srgb, var(--dc-blue) 24%, var(--dc-border)); border-radius: var(--dc-radius-md); background: linear-gradient(135deg, color-mix(in srgb, var(--dc-blue) 6%, var(--dc-surface)), var(--dc-surface)); }
.dc-review.is-pending { border-style: dashed; border-color: var(--dc-border); background: var(--dc-surface-2); }
.dc-review-head { display: flex; align-items: center; flex-wrap: wrap; gap: var(--dc-inline-gap); }
.dc-review-icon { display: inline-flex; color: var(--dc-blue); }
.dc-review-title { color: var(--dc-ink); font-size: 13.5px; font-weight: 700; line-height: 1.55; }
.dc-review-meta { margin-left: auto; padding: 0 8px; border-radius: 999px; background: color-mix(in srgb, var(--dc-green) 11%, transparent); color: var(--dc-green); font-size: 12px; font-weight: 600; line-height: 1.55; }
.dc-review-excerpt { margin: var(--dc-inline-gap) 0 0; color: var(--dc-text); font-size: 13.5px; line-height: 1.78; overflow-wrap: anywhere; }
.dc-review .dc-actions { margin-top: var(--dc-stack-gap); }

.dc-modal-backdrop { position: fixed; inset: 0; z-index: 900; display: flex; align-items: center; justify-content: center; padding: var(--dc-space-6); background: rgba(15, 23, 42, .46); backdrop-filter: blur(4px); }
.dc-modal { display: flex; flex-direction: column; width: min(760px, 100%); max-height: min(84vh, 760px); border: 1px solid var(--dc-border); border-radius: var(--dc-radius-lg); background: var(--dc-surface); box-shadow: 0 24px 70px -20px rgba(15, 23, 42, .45); overflow: hidden; }
.dc-modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--dc-stack-gap); padding: var(--dc-card-pad); border-bottom: 1px solid var(--dc-border); }
.dc-modal-head h2 { margin: 0; color: var(--dc-ink); font-family: var(--dc-font-display); font-size: 17px; font-weight: 700; line-height: 1.45; }
.dc-modal-eyebrow { margin-bottom: var(--dc-micro-gap); color: var(--dc-blue); font-size: 12.5px; font-weight: 700; line-height: 1.5; }
.dc-modal-path { display: flex; align-items: flex-start; gap: var(--dc-inline-gap); margin: var(--dc-inline-gap) 0 0; color: var(--dc-text-2); font-family: var(--dc-font-mono); font-size: 12.5px; line-height: 1.65; overflow-wrap: anywhere; }
.dc-modal-body { flex: 1 1 auto; min-height: 0; padding: var(--dc-group-gap) var(--dc-card-pad); overflow: auto; }
.dc-modal-note { margin: 0 0 var(--dc-stack-gap); padding: var(--dc-stack-gap) var(--dc-group-gap); border: 1px solid var(--dc-border); border-radius: var(--dc-radius-sm); background: var(--dc-surface-2); color: var(--dc-text-2); font-size: 13.5px; line-height: 1.65; }
.dc-modal-note.is-warn { border-color: color-mix(in srgb, var(--dc-amber) 32%, var(--dc-border)); background: color-mix(in srgb, var(--dc-amber) 6%, var(--dc-surface)); color: var(--dc-ink); }
.dc-modal-preview { margin: 0; padding: var(--dc-group-gap); border: 1px solid var(--dc-border); border-radius: var(--dc-radius-md); background: var(--dc-base); color: var(--dc-ink); font-family: var(--dc-font-mono); font-size: 12.5px; line-height: 1.7; white-space: pre-wrap; overflow-wrap: anywhere; }
.dc-review-paper { padding: var(--dc-card-pad); border: 1px solid var(--dc-border); border-radius: var(--dc-radius-md); background: var(--dc-surface); color: var(--dc-text); font-family: var(--dc-font-body); font-size: 14.5px; line-height: 1.85; overflow-wrap: anywhere; }
.dc-review-paper > :first-child { margin-top: 0; }
.dc-review-paper > :last-child { margin-bottom: 0; }
.dc-review-paper .dc-review-h { margin: 0 0 var(--dc-stack-gap); color: var(--dc-ink); font-family: var(--dc-font-display); font-size: 18px; font-weight: 700; line-height: 1.5; }
.dc-review-paper .dc-review-h:not(:first-child) { margin-top: var(--dc-group-gap); padding-top: var(--dc-stack-gap); border-top: 1px solid var(--dc-border); }
.dc-review-paper .dc-review-subh { margin: var(--dc-group-gap) 0 var(--dc-inline-gap); color: var(--dc-ink); font-size: 15px; font-weight: 700; line-height: 1.6; }
.dc-review-paper .dc-review-p { margin: var(--dc-stack-gap) 0 0; }
.dc-review-paper .dc-review-list { margin: var(--dc-stack-gap) 0 0; padding-left: 1.35em; }
.dc-review-paper .dc-review-list li { margin: var(--dc-micro-gap) 0; padding-left: 0; }
.dc-review-paper code { padding: 0 4px; border: 1px solid var(--dc-border); border-radius: 4px; background: var(--dc-base); color: var(--dc-ink); font-family: var(--dc-font-mono); font-size: .88em; }
.dc-review-paper strong { color: var(--dc-ink); font-weight: 700; }
.dc-modal-foot { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--dc-stack-gap); padding: var(--dc-group-gap) var(--dc-card-pad); border-top: 1px solid var(--dc-border); background: var(--dc-surface-2); }
.dc-modal-status { color: var(--dc-text-2); font-size: 13px; line-height: 1.55; }

.dc-notice { margin-top: var(--dc-group-gap); padding: var(--dc-group-gap); border: 1px solid color-mix(in srgb, var(--dc-amber) 35%, var(--dc-border)); border-radius: var(--dc-radius-md); background: color-mix(in srgb, var(--dc-amber) 6%, var(--dc-surface)); color: var(--dc-ink); font-size: 13.5px; line-height: 1.65; }
.dc-notice p { margin: 0; font-size: 13.5px; }
.dc-notice-head { display: flex; align-items: center; justify-content: space-between; gap: var(--dc-inline-gap); margin-bottom: var(--dc-stack-gap); font-weight: 600; }
.dc-notice textarea { display: block; width: 100%; min-height: 96px; resize: vertical; padding: var(--dc-stack-gap); border: 1px solid var(--dc-border-2); border-radius: var(--dc-radius-sm); background: var(--dc-base); color: var(--dc-ink); font-family: var(--dc-font-mono); font-size: 12.5px; line-height: 1.65; }
.dc-notice-actions { display: flex; justify-content: flex-end; gap: var(--dc-inline-gap); margin-top: var(--dc-stack-gap); }
.dc-toast { position: fixed; top: var(--dc-space-6); right: var(--dc-space-6); z-index: 1000; display: flex; align-items: flex-start; justify-content: space-between; gap: var(--dc-stack-gap); max-width: 420px; padding: var(--dc-stack-gap) var(--dc-group-gap); border: 1px solid var(--dc-border-2); border-radius: var(--dc-radius-md); background: var(--dc-surface); color: var(--dc-ink); font-size: 13.5px; line-height: 1.55; box-shadow: 0 12px 30px -18px rgba(0, 0, 0, .35); }
.dc-toast.is-success { border-color: color-mix(in srgb, var(--dc-green) 42%, var(--dc-border)); }
.dc-toast.is-error { border-color: color-mix(in srgb, var(--dc-red) 42%, var(--dc-border)); }
.dc-toast-close { display: grid; place-items: center; flex-shrink: 0; width: 28px; height: 28px; border: 0; border-radius: 6px; background: transparent; color: var(--dc-text-2); }
.dc-state { min-height: 60vh; display: grid; place-items: center; padding: var(--dc-space-8) var(--dc-group-gap); }
.dc-state-inner { max-width: 380px; text-align: center; }
.dc-state-title { margin: 0 0 var(--dc-inline-gap); color: var(--dc-ink); font-family: var(--dc-font-display); font-size: 18px; font-weight: 700; }
.dc-state-text { margin: 0 0 var(--dc-space-5); color: var(--dc-text-2); font-size: 14px; line-height: 1.7; }
.dc-spinner { width: 24px; height: 24px; margin: 0 auto var(--dc-group-gap); border-radius: 50%; border: 3px solid var(--dc-border-2); border-top-color: var(--dc-blue); animation: dc-spin .8s linear infinite; }
@keyframes dc-spin { to { transform: rotate(360deg); } }

@media (max-width: 900px) {
  .dc-focus { grid-template-columns: minmax(0, 1fr); gap: var(--dc-group-gap); }
  .dc-focus-side { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, auto); align-items: center; gap: var(--dc-group-gap); padding: var(--dc-group-gap) 0 0; border-top: 1px solid var(--dc-border); border-left: 0; }
  .dc-focus-actions { justify-content: flex-end; }
}
@media (max-width: 820px) {
  .dc-stage-weeks, .dc-stage-bar { display: none; }
  .dc-stage-btn { grid-template-columns: 28px minmax(0, 1fr) auto 20px; }
}
@media (max-width: 720px) {
  .dc-top { grid-template-columns: minmax(0, 1fr) auto; row-gap: var(--dc-space-4); }
  .dc-brand { grid-column: 1; grid-row: 1; }
  .dc-icon-btn { grid-column: 2; grid-row: 1; justify-self: end; }
  .dc-nav { grid-column: 1 / -1; grid-row: 2; justify-self: stretch; width: 100%; }
  .dc-navbtn { flex: 1; }
}
@media (max-width: 600px) {
  .dc-shell { padding: var(--dc-space-5) var(--dc-space-5) var(--dc-space-10); }
  .dc-top { gap: var(--dc-stack-gap); padding-bottom: var(--dc-stack-gap); }
  .dc-brand { gap: var(--dc-inline-gap); font-size: 16px; }
  .dc-navbtn { flex: 1; padding: 0 var(--dc-space-4); }
  .dc-focus { gap: var(--dc-stack-gap); margin-top: var(--dc-space-5); padding: var(--dc-group-gap); border-radius: var(--dc-radius-lg); }
  .dc-focus-title { font-size: 24px; }
  .dc-focus-side { grid-template-columns: minmax(0, 1fr); gap: var(--dc-stack-gap); padding-top: var(--dc-stack-gap); }
  .dc-focus-actions { justify-content: flex-start; gap: var(--dc-inline-gap); }
  .dc-roadmap-head { margin-top: var(--dc-space-5); }
  .dc-roadmap-meta { display: none; }
  .dc-phase + .dc-phase { margin-top: var(--dc-space-5); }
  .dc-phase-head { flex-wrap: wrap; row-gap: var(--dc-micro-gap); }
  .dc-phase-title { flex: 1 1 100%; order: 3; white-space: normal; }
  .dc-phase-count { margin-left: auto; }
  .dc-stage-btn { grid-template-columns: 28px minmax(0, 1fr) 20px; row-gap: var(--dc-micro-gap); }
  .dc-stage-num { grid-column: 1; grid-row: 1; align-self: start; }
  .dc-stage-title { grid-column: 2; grid-row: 1; }
  .dc-stage-status { grid-column: 2; grid-row: 2; justify-self: start; }
  .dc-chevron { grid-column: 3; grid-row: 1; }
  .dc-stage-body { padding-left: var(--dc-group-gap); }
  .dc-lesson-detail { padding-left: var(--dc-group-gap); }
  .dc-stats { grid-template-columns: 1fr; margin-top: var(--dc-space-5); }
  .dc-stat { display: flex; align-items: baseline; justify-content: space-between; gap: var(--dc-stack-gap); padding: var(--dc-stack-gap) var(--dc-group-gap); }
  .dc-stat + .dc-stat { border-left: 0; border-top: 1px solid var(--dc-border); }
  .dc-stat-num { font-size: 20px; }
  .dc-stat-label { margin-top: 0; }
  .dc-columns { margin-top: var(--dc-space-5); }
  .dc-card { padding: var(--dc-group-gap); }
  .dc-card h3 { margin-bottom: var(--dc-stack-gap); }
  .dc-field + .dc-field, .dc-field + .dc-actions { margin-top: var(--dc-stack-gap); }
  .dc-profile-head { flex-direction: column; }
  .dc-profile-tools { justify-content: flex-start; }
  .dc-profile-facts { grid-template-columns: 1fr; }
  .dc-danger { margin-top: var(--dc-group-gap); padding-top: var(--dc-stack-gap); }
  .dc-toast { top: var(--dc-group-gap); left: var(--dc-group-gap); right: var(--dc-group-gap); max-width: none; }
  .dc-modal-backdrop { align-items: flex-end; padding: var(--dc-space-4); }
  .dc-modal { max-height: 88vh; }
  .dc-modal-head, .dc-modal-body, .dc-modal-foot { padding-left: var(--dc-group-gap); padding-right: var(--dc-group-gap); }
  .dc-btn { min-height: 40px; }
  .dc-btn-sm { min-height: 36px; }
  .dc-btn-lg { min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .dc-root *, .dc-root *::before, .dc-root *::after { transition: none !important; animation: none !important; }
  .dc-brand > .dc-brand-mark:hover, .dc-sidebar-mark:hover { transform: none; }
}
`;

    const ICONS = {
      check: [['path', { d: 'M5 12l5 5L20 7' }]],
      chevronDown: [['path', { d: 'M6 9l6 6 6-6' }]],
      refresh: [['path', { d: 'M20 7v5h-5' }], ['path', { d: 'M4 17v-5h5' }], ['path', { d: 'M6.1 8.2A7 7 0 0 1 19 9l1 3' }], ['path', { d: 'M4 15l1 3a7 7 0 0 0 12.9.8' }]],
      copy: [['rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }], ['path', { d: 'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1' }]],
      close: [['path', { d: 'M6 6l12 12' }], ['path', { d: 'M18 6L6 18' }]],
      trash: [['path', { d: 'M4 7h16' }], ['path', { d: 'M9 7V4h6v3' }], ['path', { d: 'M6 7l1 14h10l1-14' }]],
      download: [['path', { d: 'M12 3v12' }], ['path', { d: 'M7 10l5 5 5-5' }], ['path', { d: 'M4 21h16' }]],
      note: [['path', { d: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z' }], ['path', { d: 'M14 3v6h6' }], ['path', { d: 'M8 13h8' }], ['path', { d: 'M8 17h5' }]],
    };

    function Icon({ name, size = 16 }) {
      const shapes = ICONS[name] || ICONS.check;
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { flexShrink: 0, display: 'block' },
      }, shapes.map((shape, index) => h(shape[0], Object.assign({ key: index }, shape[1]))));
    }

    function BrandMark({ size = 28 }) {
      return h('span', {
        className: 'dc-brand-mark',
        style: {
          width: size, height: size, borderRadius: Math.round(size * 0.28), background: '#2563eb',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0, boxSizing: 'border-box', verticalAlign: 'middle',
        },
      },
        h('svg', { width: size - 5, height: size - 5, viewBox: '0 0 24 24', 'aria-hidden': true, style: { display: 'block' } },
          h('path', { d: 'M3 15l5-6 4 3 6-8', style: { fill: 'none', stroke: '#fff' }, strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' }),
          h('circle', { cx: 18, cy: 4, r: 1.7, style: { fill: '#fbbf24' } }),
          h('path', { d: 'M3 20h14', style: { fill: 'none', stroke: 'rgba(255,255,255,.45)' }, strokeWidth: 1.6, strokeLinecap: 'round' })
        )
      );
    }

    function MasteryPill({ entry }) {
      if (!entry || !entry.done) return null;
      const level = entry.mastery || 2;
      return h('span', { className: `dc-pill dc-pill-l${level}` }, `L${level} ${MASTERY_NAMES[level] || '应用'}`);
    }

    function reviewPlainText(content) {
      return String(content || '')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/^[-*]\s+/gm, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function renderInline(text, keyPrefix) {
      const parts = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
      return parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) return h('strong', { key: `${keyPrefix}-${index}` }, part.slice(2, -2));
        if (part.startsWith('`') && part.endsWith('`')) return h('code', { key: `${keyPrefix}-${index}` }, part.slice(1, -1));
        return part;
      });
    }

    function ReviewContent({ content }) {
      const lines = String(content || '').replace(/\r\n?/g, '\n').split('\n');
      const blocks = [];
      let paragraph = [];
      let list = null;
      let listType = 'ul';
      let key = 0;
      const flushParagraph = () => {
        if (!paragraph.length) return;
        const text = paragraph.join(' ').trim();
        paragraph = [];
        if (!text) return;
        const blockKey = `p${key++}`;
        blocks.push(h('p', { key: blockKey }, renderInline(text, blockKey)));
      };
      const flushList = () => {
        if (!list) return;
        const items = list;
        const type = listType;
        list = null;
        const blockKey = `l${key++}`;
        blocks.push(h(type === 'ol' ? 'ol' : 'ul', { key: blockKey, className: `dc-review-list${type === 'ol' ? ' is-ordered' : ''}` },
          items.map((item, index) => h('li', { key: index }, renderInline(item, `${blockKey}-${index}`)))
        ));
      };
      lines.forEach((line) => {
        const text = line.trim();
        if (!text) { flushParagraph(); flushList(); return; }
        let match;
        if ((match = /^(#{2,3})\s+(.+)$/.exec(text))) {
          flushParagraph(); flushList();
          const headingKey = `h${key++}`;
          blocks.push(h(match[1].length === 2 ? 'h3' : 'h4', { key: headingKey, className: match[1].length === 2 ? 'dc-review-h' : 'dc-review-subh' }, renderInline(match[2], headingKey)));
          return;
        }
        if ((match = /^[-*]\s+(.+)$/.exec(text))) {
          flushParagraph();
          if (list && listType !== 'ul') flushList();
          if (!list) { list = []; listType = 'ul'; }
          list.push(match[1]);
          return;
        }
        if ((match = /^\d+[.)]\s+(.+)$/.exec(text))) {
          flushParagraph();
          if (list && listType !== 'ol') flushList();
          if (!list) { list = []; listType = 'ol'; }
          list.push(match[1]);
          return;
        }
        if (/^---+$/.test(text)) { flushParagraph(); flushList(); return; }
        if (list) flushList();
        paragraph.push(text.replace(/^>\s?/, ''));
      });
      flushParagraph(); flushList();
      return blocks.length ? h(React.Fragment, null, blocks) : null;
    }

    function ReviewCard({ entry, busy, onOpen, onExport }) {
      if (!entry || !entry.done) return null;
      const review = entry.review;
      if (!review || !review.content) {
        return h('div', { className: 'dc-review is-pending' },
          h('div', { className: 'dc-review-head' },
            h('span', { className: 'dc-review-icon' }, h(Icon, { name: 'note', size: 15 })),
            h('span', { className: 'dc-review-title' }, '个性化复盘尚未生成')
          ),
          h('p', { className: 'dc-review-excerpt' }, '这份记录还没有复盘。点击「检验掌握度」，通过后复盘会写在这里。')
        );
      }
      const exportInfo = review.export || {};
      let meta = '';
      if (exportInfo.status === 'written') meta = '已保存到 Obsidian';
      else if (exportInfo.status === 'exists') meta = 'Obsidian 中已有同名文件';
      else if (exportInfo.status === 'error') meta = '上次导出未完成';
      const plain = reviewPlainText(review.content);
      const excerpt = plain.length > 150 ? `${plain.slice(0, 150)}…` : plain;
      return h('div', { className: 'dc-review' },
        h('div', { className: 'dc-review-head' },
          h('span', { className: 'dc-review-icon' }, h(Icon, { name: 'note', size: 15 })),
          h('span', { className: 'dc-review-title' }, '本次学习复盘'),
          meta ? h('span', { className: 'dc-review-meta' }, meta) : null
        ),
        h('p', { className: 'dc-review-excerpt' }, excerpt),
        h('div', { className: 'dc-actions' },
          h('button', { type: 'button', className: 'dc-btn dc-btn-soft dc-btn-sm', disabled: Boolean(busy), onClick: onOpen }, '阅读复盘'),
          h('button', { type: 'button', className: 'dc-btn dc-btn-ghost dc-btn-sm', disabled: Boolean(busy), onClick: onExport }, '导出到 Obsidian')
        )
      );
    }

    function formatTime(iso) {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      const hh = String(date.getHours()).padStart(2, '0');
      const mm = String(date.getMinutes()).padStart(2, '0');
      return `${date.getMonth() + 1}月${date.getDate()}日 ${hh}:${mm}`;
    }

    function StageBlock({ stage, state, stats, openStageId, setOpenStageId, openLessonId, setOpenLessonId, busy, onStartLesson, onDefendLesson, onDefendProject, onOpenReview, onExportReview }) {
      const isOpen = openStageId === stage.id;
      const isCurrentStage = stats.nextAction && stats.nextAction.type !== 'complete' && stats.nextAction.stageId === stage.id;
      const stageStat = stats.stages.find((item) => item.id === stage.id) || { completed: 0, total: stage.lessons.length, percent: 0, projectDone: false, graduated: false };
      const projectEntry = state.projects[stage.id];
      const projectDone = Boolean(projectEntry && projectEntry.done);
      const project = stage.project;
      const lessonsComplete = stageStat.completed === stageStat.total && stageStat.total > 0;
      const statusClass = stageStat.graduated
        ? 'is-graduated'
        : (lessonsComplete ? 'is-ready' : (stageStat.projectDone ? 'is-pending' : 'is-learning'));
      const statusText = stageStat.graduated
        ? '已毕业'
        : (lessonsComplete
            ? `待项目评审 · 课时 ${stageStat.completed}/${stageStat.total}`
            : (stageStat.projectDone
                ? `项目已通过 · 还差 ${stageStat.total - stageStat.completed} 节课`
                : `学习中 · 课时 ${stageStat.completed}/${stageStat.total}`));
      const projectBadge = projectDone
        ? { text: '项目已通过', cls: 'dc-pill dc-pill-l3' }
        : (lessonsComplete ? { text: '待评审', cls: 'dc-pill dc-pill-l4' } : null);

      return h('div', { className: 'dc-stage' },
        h('button', {
          type: 'button', className: 'dc-stage-btn', 'aria-expanded': isOpen,
          onClick: () => setOpenStageId(isOpen ? null : stage.id),
        },
          h('span', { className: 'dc-stage-num' }, String(stage.order).padStart(2, '0')),
          h('span', { className: 'dc-stage-title' }, stage.title, isCurrentStage ? h('span', { className: 'dc-current' }, '当前') : null),
          h('span', { className: `dc-stage-status ${statusClass}` }, statusText),
          h('span', { className: 'dc-stage-weeks' }, stage.weeks),
          h('span', { className: 'dc-stage-bar', 'aria-hidden': true }, h('span', { className: 'dc-bar' }, h('i', { style: { width: `${stageStat.percent}%` } }))),
          h('span', { className: `dc-chevron${isOpen ? ' is-open' : ''}` }, h(Icon, { name: 'chevronDown', size: 16 }))
        ),
        isOpen ? h('div', { className: 'dc-stage-body' },
          h('div', { className: 'dc-lessons' }, stage.lessons.map((lesson, index) => {
            const entry = state.lessons[lesson.id];
            const done = Boolean(entry && entry.done);
            const open = openLessonId === lesson.id;
            return h('div', { className: 'dc-lesson', key: lesson.id },
              h('button', {
                type: 'button', className: 'dc-lesson-btn', 'aria-expanded': open,
                onClick: () => setOpenLessonId(open ? null : lesson.id),
              },
                h('span', { className: `dc-lesson-mark${done ? ' is-done' : ''}` }, done ? h(Icon, { name: 'check', size: 14 }) : String(index + 1).padStart(2, '0')),
                h('span', { className: 'dc-lesson-title' }, lesson.title),
                done ? h(MasteryPill, { entry }) : h('span', { className: 'dc-lesson-hours' }, `约 ${lesson.hours} 小时`)
              ),
              open ? h('div', { className: 'dc-lesson-detail' },
                h('div', { className: 'dc-label' }, '学完你能'),
                h('ul', { className: 'dc-points' }, (lesson.objectives || []).map((item, i) => h('li', { key: i }, item))),
                h('div', { className: 'dc-practice' },
                  h('div', { className: 'dc-label' }, '练习'),
                  h('p', null, lesson.practice),
                  h('p', { className: 'dc-deliverable' }, h('b', null, '交付：'), lesson.deliverable)
                ),
                done && entry.evidence ? h('p', { className: 'dc-evidence' }, h('b', null, '掌握度依据：'), entry.evidence) : null,
                h(ReviewCard, {
                  entry, busy,
                  onOpen: () => onOpenReview('lesson', lesson.id),
                  onExport: () => onExportReview('lesson', lesson.id),
                }),
                h('div', { className: 'dc-actions' },
                  h('button', { type: 'button', className: 'dc-btn dc-btn-primary dc-btn-sm', disabled: Boolean(busy), onClick: () => onStartLesson(lesson, stage) }, '学习这一节'),
                  done ? h('button', { type: 'button', className: 'dc-btn dc-btn-soft dc-btn-sm', disabled: Boolean(busy), onClick: () => onDefendLesson(lesson, stage) }, done && entry.review?.content ? '重新检验' : '检验掌握度') : null
                )
              ) : null
            );
          })),
          h('div', { className: 'dc-project' },
            h('div', { className: 'dc-project-head' },
              h('div', null,
                h('div', { className: 'dc-project-label' }, '阶段项目'),
                h('div', { className: 'dc-project-title' }, project.title)
              ),
              projectBadge ? h('span', { className: projectBadge.cls }, projectBadge.text) : null
            ),
            h('details', { className: 'dc-details' },
              h('summary', null, '项目说明与评分标准'),
              h('div', { className: 'dc-details-body' },
                h('p', null, project.brief),
                h('p', null, h('b', null, '交付：'), project.deliverable),
                h('ul', { className: 'dc-points' }, (project.rubric || []).map((item, i) => h('li', { key: i }, item))),
                projectDone && projectEntry.evidence ? h('p', { className: 'dc-evidence' }, h('b', null, '掌握度依据：'), projectEntry.evidence) : null
              )
            ),
            h(ReviewCard, {
              entry: projectEntry, busy,
              onOpen: () => onOpenReview('project', stage.id),
              onExport: () => onExportReview('project', stage.id),
            }),
            h('div', { className: 'dc-actions' },
              h('button', {
                type: 'button',
                className: `dc-btn dc-btn-sm ${lessonsComplete && !projectDone ? 'dc-btn-primary' : 'dc-btn-soft'}`,
                disabled: Boolean(busy),
                onClick: () => onDefendProject(stage),
              }, projectDone ? '重新评审' : (lessonsComplete ? '评审阶段项目' : '评审项目'))
            )
          ),
          stage.resources && stage.resources.length ? h('details', { className: 'dc-details' },
            h('summary', null, `延伸资料（${stage.resources.length}）`),
            stage.resources.map((resource, i) => h('a', {
              className: 'dc-resource', href: resource.url, target: '_blank', rel: 'noreferrer noopener', key: i,
            }, h('span', { className: 'dc-resource-label' }, resource.label), h('span', { className: 'dc-resource-note' }, resource.note)))
          ) : null
        ) : null
      );
    }

    function LearnView({ data, state, stats, action, openStageId, setOpenStageId, openLessonId, setOpenLessonId, busy, onStartLesson, onDefendLesson, onDefendProject, onOpenReview, onExportReview }) {
      const curriculum = data.curriculum;
      const actionType = action ? action.type : 'complete';
      const actionStage = action ? action.stage : null;
      const actionLesson = action ? action.lesson : null;
      const isComplete = actionType === 'complete' || !actionStage;
      const isProject = actionType === 'project';
      const lessonIndex = actionLesson && actionStage
        ? Math.max(0, actionStage.lessons.findIndex((lesson) => lesson.id === actionLesson.id))
        : 0;
      const primaryBusyKey = actionType === 'lesson'
        ? `lesson-start-${actionLesson.id}`
        : (actionType === 'project' ? `defend-${actionStage.id}` : '');
      const primaryLabel = isComplete ? '全部阶段已毕业' : (isProject ? '评审阶段项目' : action.label || '开始学习');
      const displayTitle = isComplete ? '所有阶段都已毕业' : (isProject ? actionStage.project.title : actionLesson.title);

      return h(React.Fragment, null,
        h('section', { className: 'dc-focus', 'aria-label': '当前学习' },
          h('div', { className: 'dc-focus-main' },
            h('div', { className: 'dc-focus-eyebrow' },
              isComplete
                ? h('span', { className: 'dc-focus-stage-name' }, '学习完成')
                : h(React.Fragment, null,
                    h('span', { className: 'dc-focus-stage-index' }, `阶段 ${String(actionStage.order || 1).padStart(2, '0')}`),
                    h('span', { className: 'dc-focus-stage-name' }, actionStage.title)
                  )
            ),
            h('h2', { className: 'dc-focus-title' }, displayTitle),
            h('div', { className: 'dc-focus-meta' },
              isComplete
                ? h('span', { className: 'dc-focus-meta-item' }, `全部 ${stats.totalStages} 个阶段均已完成课时与项目评审`)
                : (isProject
                    ? h(React.Fragment, null,
                        h('span', { className: 'dc-focus-meta-item' }, '阶段项目'),
                        h('span', { className: 'dc-meta-dot', 'aria-hidden': true }),
                        h('span', { className: 'dc-focus-meta-item' }, '课时已全部通过，完成项目评审后本章毕业')
                      )
                    : h(React.Fragment, null,
                        h('span', { className: 'dc-focus-meta-item' }, `第 ${lessonIndex + 1} 课`),
                        h('span', { className: 'dc-meta-dot', 'aria-hidden': true }),
                        h('span', { className: 'dc-focus-meta-item' }, `约 ${actionLesson.hours} 小时`)
                      ))
            )
          ),
          h('aside', { className: 'dc-focus-side', 'aria-label': '学习进度与操作' },
            h('div', { className: 'dc-progress-mini' },
              h('div', { className: 'dc-progress-head' },
                h('span', null, '已毕业阶段'),
                h('span', { className: 'dc-progress-count' }, `${stats.graduatedStages} / ${stats.totalStages}`)
              ),
              h('span', { className: 'dc-bar', 'aria-hidden': true }, h('i', { style: { width: `${stats.graduationPercent}%` } })),
              h('div', { className: 'dc-progress-breakdown' },
                h('span', null, '课时通过 ', h('b', null, `${stats.doneLessons}/${stats.totalLessons}`)),
                h('span', null, '项目通过 ', h('b', null, `${stats.doneProjects}/${stats.totalProjects}`))
              )
            ),
            h('div', { className: 'dc-focus-actions' },
              h('button', {
                type: 'button', className: 'dc-btn dc-btn-primary dc-btn-lg', disabled: Boolean(busy) || isComplete,
                onClick: () => {
                  if (isComplete) return;
                  if (isProject) return onDefendProject(actionStage);
                  return onStartLesson(actionLesson, actionStage);
                },
              }, busy === primaryBusyKey ? '正在打开…' : primaryLabel),
              isComplete ? null : h('span', { className: 'dc-focus-hint' }, '新会话打开 · 预填提示词后发送')
            )
          )
        ),
        h('div', { className: 'dc-roadmap-head' },
          h('h2', null, '课程路线'),
          h('span', { className: 'dc-roadmap-meta' }, `${curriculum.durationWeeks} 周 · ${curriculum.totalLessons} 节 · ${curriculum.stages.length} 个项目`)
        ),
        curriculum.phases.map((phase) => {
          const stages = curriculum.stages.filter((stage) => stage.phase === phase.id);
          const phaseItems = stats.stages.filter((item) => stages.some((stage) => stage.id === item.id));
          const phaseDone = phaseItems.reduce((sum, item) => sum + item.completed, 0);
          const phaseTotal = stages.reduce((sum, stage) => sum + stage.lessons.length, 0);
          return h('section', {
            className: 'dc-phase', key: phase.id, 'aria-label': phase.label,
            style: { '--dc-phase-color': phase.color || 'var(--dc-blue)' },
          },
            h('div', { className: 'dc-phase-head' },
              h('span', { className: 'dc-phase-dot', 'aria-hidden': true }),
              h('h3', null, phase.label),
              h('span', { className: 'dc-phase-title' }, phase.title),
              h('span', { className: 'dc-phase-count' }, `课时通过 ${phaseDone}/${phaseTotal}`)
            ),
            h('div', { className: 'dc-stage-list' }, stages.map((stage) => h(StageBlock, {
              key: stage.id, stage, state, stats,
              openStageId, setOpenStageId, openLessonId, setOpenLessonId, busy,
              onStartLesson, onDefendLesson, onDefendProject, onOpenReview, onExportReview,
            })))
          );
        })
      );
    }

    function ProfileView({ state, stats, settings, setSettings, busy, editing, onEdit, onCancelEdit, onSaveSettings, onReset, onExport }) {
      const [confirmReset, setConfirmReset] = useState(false);
      const dailyMinutes = state.learner.dailyMinutes || 45;
      const resetText = '重置会清空课程进度与个性化复盘，无法恢复；不会触碰 Obsidian 里的文件。';
      const learner = state.learner;
      const vault = learner.obsidianVault || '';
      const savePending = busy === 'updateSettings';
      const submitSettings = (event) => {
        event.preventDefault();
        if (!busy) onSaveSettings();
      };

      const profileSummary = h(React.Fragment, null,
        h('div', { className: 'dc-profile-head' },
          h('div', { className: 'dc-profile-intro' },
            h('span', { className: 'dc-section-label' }, '学习档案'),
            h('h2', { className: 'dc-profile-greeting' }, learner.name ? `你好，${learner.name}` : '你好'),
            h('p', { className: 'dc-profile-lede' }, learner.name
              ? '这是你的学习档案，称呼、目标与学习节奏都已保存。'
              : '点击「编辑档案」，填写称呼、学习目标和每日学习目标。')
          ),
          h('div', { className: 'dc-profile-tools' },
            h('button', { type: 'button', className: 'dc-btn dc-btn-primary dc-btn-sm', disabled: Boolean(busy), onClick: onEdit }, '编辑档案')
          )
        ),
        h('div', { className: 'dc-profile-body' },
          h('div', { className: 'dc-profile-block' },
            h('span', { className: 'dc-profile-label' }, '学习目标'),
            h('p', { className: 'dc-profile-goal' }, learner.goal || '还没有写下学习目标，编辑档案时补上。')
          ),
          h('div', { className: 'dc-profile-facts' },
            h('div', { className: 'dc-profile-fact' },
              h('span', { className: 'dc-profile-label' }, '每日学习目标'),
              h('strong', { className: 'dc-profile-value' }, `${dailyMinutes} 分钟`)
            ),
            h('div', { className: 'dc-profile-fact' },
              h('div', { className: 'dc-profile-fact-head' },
                h('span', { className: 'dc-profile-label' }, 'Obsidian 复盘仓库'),
                h('span', { className: `dc-profile-status${vault ? ' is-ready' : ''}` }, vault ? '已配置' : '未配置')
              ),
              h('span', { className: `dc-profile-path${vault ? '' : ' is-empty'}`, title: vault || undefined }, vault || '尚未设置仓库路径')
            )
          )
        ),
        h('div', { className: 'dc-profile-foot' },
          h('p', { className: 'dc-hint' }, '档案保存在本机，后续学习会按最新设置继续。'),
          h('button', { type: 'button', className: 'dc-btn dc-btn-soft dc-btn-sm', onClick: onExport }, h(Icon, { name: 'download', size: 14 }), '导出备份')
        )
      );

      const profileForm = h('form', { className: 'dc-profile-form', onSubmit: submitSettings },
        h('h3', null, '编辑档案'),
        h('div', { className: 'dc-field' },
          h('label', { htmlFor: 'dc-setting-name' }, '怎么称呼你'),
          h('input', { id: 'dc-setting-name', className: 'dc-input', value: settings.name, maxLength: 40, placeholder: '例如：小林', autoComplete: 'off', autoFocus: true, onChange: (event) => setSettings(Object.assign({}, settings, { name: event.target.value })) })
        ),
        h('div', { className: 'dc-field' },
          h('label', { htmlFor: 'dc-setting-goal' }, '目标'),
          h('input', { id: 'dc-setting-goal', className: 'dc-input', value: settings.goal, maxLength: 160, onChange: (event) => setSettings(Object.assign({}, settings, { goal: event.target.value })) })
        ),
        h('div', { className: 'dc-field' },
          h('label', { htmlFor: 'dc-setting-minutes' }, '每日学习目标'),
          h('select', { id: 'dc-setting-minutes', className: 'dc-select', value: settings.dailyMinutes, onChange: (event) => setSettings(Object.assign({}, settings, { dailyMinutes: Number(event.target.value) })) },
            Array.from(new Set([15, 30, 45, 60, 90, 120, settings.dailyMinutes])).sort((a, b) => a - b).map((minutes) => h('option', { value: minutes, key: minutes }, `${minutes} 分钟`))
          ),
          h('p', { className: 'dc-hint' }, '只作为安排学习节奏的参考，不统计或打卡学习时长。')
        ),
        h('div', { className: 'dc-field' },
          h('label', { htmlFor: 'dc-setting-vault' }, 'Obsidian 复盘仓库（可选）'),
          h('input', {
            id: 'dc-setting-vault', className: 'dc-input', value: settings.obsidianVault || '', maxLength: 500,
            placeholder: '/Users/你的名字/Documents/MyVault', spellCheck: false, autoCapitalize: 'off', autoCorrect: 'off',
            onChange: (event) => setSettings(Object.assign({}, settings, { obsidianVault: event.target.value })),
          }),
          h('p', { className: 'dc-hint' }, '填写已有 Obsidian 仓库文件夹的绝对路径。个性化复盘会写入其中的 ', h('code', null, 'Data Lab/复盘/'), '；只新建，不覆盖。')
        ),
        h('div', { className: 'dc-actions' },
          h('button', { type: 'submit', className: 'dc-btn dc-btn-primary dc-btn-sm', disabled: Boolean(busy) }, savePending ? '保存中…' : '保存档案'),
          h('button', { type: 'button', className: 'dc-btn dc-btn-ghost dc-btn-sm', disabled: Boolean(busy), onClick: onCancelEdit }, '取消'),
          h('button', { type: 'button', className: 'dc-btn dc-btn-soft dc-btn-sm', onClick: onExport }, h(Icon, { name: 'download', size: 14 }), '导出备份')
        ),
        h('p', { className: 'dc-hint' }, '按 Enter 即可保存。称呼和设置只保存在本机的数据实验室档案里。')
      );

      return h(React.Fragment, null,
        h('div', { className: 'dc-stats' },
          h('div', { className: 'dc-stat' }, h('div', { className: 'dc-stat-num' }, `${stats.graduatedStages} / ${stats.totalStages}`), h('div', { className: 'dc-stat-label' }, '已毕业阶段')),
          h('div', { className: 'dc-stat' }, h('div', { className: 'dc-stat-num' }, `${stats.doneLessons} / ${stats.totalLessons}`), h('div', { className: 'dc-stat-label' }, '通过课时')),
          h('div', { className: 'dc-stat' }, h('div', { className: 'dc-stat-num' }, `${stats.doneProjects} / ${stats.totalProjects}`), h('div', { className: 'dc-stat-label' }, '通过项目'))
        ),
        h('div', { className: 'dc-columns' },
          h('section', { className: 'dc-card' },
            editing ? profileForm : profileSummary,
            h('div', { className: 'dc-danger' },
              h('span', { className: 'dc-danger-text' }, resetText),
              confirmReset
                ? h('div', { className: 'dc-actions', style: { marginTop: 0 } },
                    h('button', { type: 'button', className: 'dc-btn dc-btn-danger dc-btn-sm', disabled: Boolean(busy), onClick: () => { setConfirmReset(false); onReset(); } }, '确认清空'),
                    h('button', { type: 'button', className: 'dc-btn dc-btn-ghost dc-btn-sm', onClick: () => setConfirmReset(false) }, '取消')
                  )
                : h('button', { type: 'button', className: 'dc-btn dc-btn-danger dc-btn-sm', disabled: Boolean(busy), onClick: () => setConfirmReset(true) }, '重置档案')
            )
          )
        ),
        h('details', { className: 'dc-method' },
          h('summary', null, '学习方式'),
          h('p', null, '学习节奏：讲解示范 → 带着练习 → 独立尝试 → 复盘检验。默认先讲清楚并示范，再请你尝试；答不上来会先给提示或降低难度，不靠连续追问。'),
          h('p', null, '每个阶段使用同一个固定业务案例；只有你已经能独立完成或主动要求换题时，才会换到相近的新任务与条件。L1 识别、L2 应用、L3 迁移、L4 影响；达到 L3 及以上才记录为通过，依据是你的回答或作品。'),
          h('p', null, '阶段毕业规则：一个阶段的全部课时通过，并且阶段项目通过，才算毕业。项目可以先通过，但不会单独跳章；补齐剩余课时后自动毕业。'),
          h('p', null, '每节或项目通过后，会基于你这次的真实回答、卡点和思路变化，生成一份只属于你的个性化复盘。如果配置了 Obsidian 仓库，复盘会自动写入 ', h('code', null, 'Data Lab/复盘/'), '；未配置或导出失败时，可在复盘卡片里点「导出到 Obsidian」。已有文件永远不会被覆盖。')
        )
      );
    }

    function ReviewModal({ preview, busy, onClose, onWrite, onGoSettings }) {
      const blocked = !preview.configured || Boolean(preview.vaultError);
      const canWrite = !blocked && !preview.exists && !busy;
      let note;
      let status;
      if (!preview.configured) {
        note = '尚未设置 Obsidian 仓库。你仍然可以在这里阅读复盘；配置后可在复盘卡片里导出到 Obsidian。';
        status = '尚未设置仓库';
      } else if (preview.vaultError) {
        note = `仓库不可用：${preview.vaultError} 你仍然可以在这里阅读复盘，或到「档案」检查路径。`;
        status = '仓库不可用';
      } else if (preview.exists) {
        note = '目标复盘已存在。为了不覆盖你在 Obsidian 里的内容，插件不会改写它；你仍然可以在这里阅读当前版本。';
        status = '已存在，不会覆盖';
      } else {
        note = '确认后会在 Obsidian 仓库的 Data Lab/复盘/ 下新建这份复盘；已有文件不会被覆盖。';
        status = '等待导出';
      }
      return h('div', {
        className: 'dc-modal-backdrop',
        onClick: (event) => { if (event.target === event.currentTarget && !busy) onClose(); },
      },
        h('div', { className: 'dc-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dc-review-title' },
          h('div', { className: 'dc-modal-head' },
            h('div', null,
              h('div', { className: 'dc-modal-eyebrow' }, '个性化复盘'),
              h('h2', { id: 'dc-review-title' }, preview.title),
              h('p', { className: 'dc-modal-path', title: preview.absolutePath || undefined }, h(Icon, { name: 'note', size: 14 }), h('span', null, preview.relativePath))
            ),
            h('button', { type: 'button', className: 'dc-icon-btn', title: '关闭复盘', 'aria-label': '关闭复盘', disabled: Boolean(busy), onClick: onClose }, h(Icon, { name: 'close', size: 16 }))
          ),
          h('div', { className: 'dc-modal-body' },
            h('div', { className: `dc-modal-note${blocked ? ' is-warn' : ''}` }, note),
            h('article', { className: 'dc-review-paper', tabIndex: 0, 'aria-label': '个性化复盘正文' },
              h(ReviewContent, { content: preview.reviewContent || preview.content })
            )
          ),
          h('div', { className: 'dc-modal-foot' },
            h('span', { className: 'dc-modal-status' }, status),
            h('div', { className: 'dc-actions', style: { marginTop: 0 } },
              blocked ? h('button', { type: 'button', className: 'dc-btn dc-btn-soft dc-btn-sm', onClick: onGoSettings }, '去设置仓库') : null,
              h('button', { type: 'button', className: 'dc-btn dc-btn-ghost dc-btn-sm', disabled: Boolean(busy), onClick: onClose }, '关闭'),
              !blocked ? h('button', { type: 'button', className: 'dc-btn dc-btn-primary dc-btn-sm', disabled: !canWrite, onClick: onWrite }, busy === 'obsidian-write' ? '正在导出…' : preview.exists ? '已存在，不覆盖' : '导出到 Obsidian') : null
            )
          )
        )
      );
    }

    function DataCoach({ ctx }) {
      const [data, setData] = useState(null);
      const [loading, setLoading] = useState(true);
      const [error, setError] = useState('');
      const [view, setView] = useState('learn');
      const [openStageId, setOpenStageId] = useState(null);
      const [openLessonId, setOpenLessonId] = useState(null);
      const [busy, setBusy] = useState('');
      const [toast, setToast] = useState(null);
      const [fallbackDraft, setFallbackDraft] = useState('');
      const [notePreview, setNotePreview] = useState(null);
      const [settings, setSettings] = useState(learnerDraft());
      const [profileEditing, setProfileEditing] = useState(false);
      const initializedRef = useRef(false);

      const showToast = useCallback((text, kind = 'info') => {
        setToast({ text, kind });
      }, []);

      const loadData = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        try {
          const response = await fetch('/data-coach-api/bootstrap', { cache: 'no-store' });
          const payload = await response.json();
          if (!response.ok) throw new Error(payload && payload.error ? payload.error : `请求失败（${response.status}）`);
          setData({ curriculum: payload.curriculum, state: payload.state, stats: payload.stats });
          setError('');
          return payload;
        } catch (cause) {
          const message = cause instanceof Error ? cause.message : String(cause);
          setError(message);
          return null;
        } finally {
          if (!silent) setLoading(false);
        }
      }, []);

      useEffect(() => {
        loadData(false);
      }, [loadData]);

      useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(() => setToast(null), 3600);
        return () => clearTimeout(timer);
      }, [toast]);

      useEffect(() => {
        if (!notePreview) return undefined;
        const handleKey = (event) => {
          if (event.key === 'Escape' && !busy) setNotePreview(null);
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
      }, [notePreview, busy]);

      useEffect(() => {
        if (!data || initializedRef.current) return;
        initializedRef.current = true;
        const state = data.state;
        setOpenStageId((data.stats.nextAction && data.stats.nextAction.stageId) || state.focus.stageId);
        setOpenLessonId(null);
        setSettings(learnerDraft(state.learner));
      }, [data]);

      useEffect(() => {
        const handleFocus = () => {
          if (initializedRef.current) loadData(true);
        };
        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
      }, [loadData]);

      const refresh = async () => {
        setBusy('refresh');
        const payload = await loadData(true);
        setBusy('');
        if (payload) {
          setOpenStageId((payload.stats && payload.stats.nextAction && payload.stats.nextAction.stageId) || payload.state.focus.stageId);
          setOpenLessonId(null);
          setSettings(learnerDraft(payload.state.learner));
          setProfileEditing(false);
          showToast('进度已刷新。', 'success');
        }
      };

      const runAction = useCallback(async (payload, busyKey) => {
        setBusy(busyKey || payload.type);
        try {
          const response = await fetch('/data-coach-api/action', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result && result.error ? result.error : `操作失败（${response.status}）`);
          setData((prev) => prev ? { curriculum: prev.curriculum, state: result.state, stats: result.stats } : prev);
          if (result.message) showToast(result.message, 'success');
          if (payload.type === 'setFocus') {
            const focusLessonId = result.state.focus.lessonId;
            const stage = data && data.curriculum.stages.find((item) => item.lessons.some((lesson) => lesson.id === focusLessonId));
            if (stage) setOpenStageId(stage.id);
            setOpenLessonId(focusLessonId);
          }
          return result;
        } catch (cause) {
          showToast(cause instanceof Error ? cause.message : String(cause), 'error');
          return null;
        } finally {
          setBusy('');
        }
      }, [data, showToast]);

      const lessonLookup = useMemo(() => {
        const map = {};
        if (!data) return map;
        for (const stage of data.curriculum.stages) {
          for (const lesson of stage.lessons) map[lesson.id] = { lesson, stage };
        }
        return map;
      }, [data]);

      if (loading && !data) {
        return h('div', { className: 'dc-root' },
          h('style', null, STYLE),
          h('div', { className: 'dc-state' },
            h('div', { className: 'dc-state-inner' },
              h('div', { className: 'dc-spinner' }),
              h('h2', { className: 'dc-state-title' }, '正在打开学习档案'),
              h('p', { className: 'dc-state-text' }, '读取课程与进度…')
            )
          )
        );
      }

      if (!data) {
        return h('div', { className: 'dc-root' },
          h('style', null, STYLE),
          h('div', { className: 'dc-state' },
            h('div', { className: 'dc-state-inner' },
              h('h2', { className: 'dc-state-title' }, '学习档案暂时打不开'),
              h('p', { className: 'dc-state-text' }, error || '未能连接到本地数据服务。'),
              h('button', { type: 'button', className: 'dc-btn dc-btn-primary', onClick: () => loadData(false) }, '重新加载')
            )
          )
        );
      }

      const { curriculum, state, stats } = data;
      const focusInfo = lessonLookup[state.focus.lessonId] || lessonLookup[curriculum.stages[0].lessons[0].id];
      const focusStage = focusInfo.stage;
      const focusLesson = focusInfo.lesson;
      const nextAction = stats.nextAction || { type: 'lesson', stageId: focusStage.id, lessonId: focusLesson.id, label: '开始学习' };
      let currentAction;
      if (nextAction.type === 'project' || nextAction.type === 'complete') {
        const actionStage = curriculum.stages.find((stage) => stage.id === nextAction.stageId) || focusStage;
        currentAction = { type: nextAction.type, stage: actionStage, lesson: null, label: nextAction.label || '' };
      } else {
        const actionInfo = lessonLookup[nextAction.lessonId] || focusInfo;
        currentAction = { type: 'lesson', stage: actionInfo.stage, lesson: actionInfo.lesson, label: nextAction.label || '继续下一节' };
      }

      const anchorPrompt = (stage) => {
        const anchor = stage.anchorCase;
        if (!anchor) return '';
        return `本阶段固定案例（练习用合成示例）：${anchor.company}；业务角色：${anchor.role}；情境：${anchor.situation}；核心决策：${anchor.decision}。本课讲解和练习请沿用这一个案例，不要临时换成奶茶店、HR 等其他行业。`;
      };
      const buildStartPrompt = (lesson, stage) =>
        `【数据实验室｜开始学习】请先调用 data_coach(action:"status") 读取我的档案，再按当前进度带我学习「${stage.title} / ${lesson.title}」（lessonId: ${lesson.id}）。如果这不是我的当前焦点，请先把焦点设到这一节。${anchorPrompt(stage)}教学方式：先讲解并示范本节一个核心概念，再给我一个带提示的小练习；不要开场让我回答诊断题，也不要连续追问。我答不出时，请先缩小问题、给提示或再示范；一次只推进一个概念。`;
      const buildDefendLessonPrompt = (lesson, stage) =>
        `【数据实验室｜掌握度检验】请先调用 data_coach(action:"status")。请按“先简短回顾并示范 → 带提示检查 → 一个相近的独立小任务”检验我对「${stage.title} / ${lesson.title}」（lessonId: ${lesson.id}）的掌握。${anchorPrompt(stage)}一次只问一个主要问题；答错或说“不知道”时先给提示、缩小问题或再示范，不连续换行业。只有在你看到本次对话中达到 L3 的证据后，才根据这次对话写一份只属于我的个性化复盘（引用我的具体回答、卡点、纠正和思路变化，不要用固定模板），并调用 data_coach(action:"complete_lesson", mastery:3 或 4, evidence:..., review:...) 记录掌握度、证据和复盘；不要提前标记完成，也不要在普通反馈里反复强调“还没完成”。`;
      const buildDefendProjectPrompt = (stage) =>
        `【数据实验室｜项目评审】请先调用 data_coach(action:"status")。我要完成阶段项目「${stage.project.title}」（stageId: ${stage.id}）的评审。${anchorPrompt(stage)}请按项目交付物与评分标准，围绕本阶段的固定案例一次问我一个评审问题，先问第一题，不要提前给答案；我答偏时先给提示或缩小问题，不连续换行业。全部达到 L3 后，根据这次评审中我的具体回答、卡点和修正写一份只属于我的个性化复盘（不要用固定模板），再调用 data_coach(action:"complete_project", mastery:3 或 4, evidence:..., review:...) 记录掌握度、证据和复盘。`;

      const openCoach = async (prompt, key = 'draft') => {
        setBusy(key);
        const workspace = ctx && ctx.uiWorkspace;
        if (workspace && typeof workspace.startSession === 'function') {
          try {
            await workspace.startSession(undefined, { prompt, whenDraftExists: 'replace' });
            setFallbackDraft('');
            setBusy('');
            return;
          } catch (cause) {
            setFallbackDraft(prompt);
            showToast(`没能自动打开新会话：${cause instanceof Error ? cause.message : String(cause)}。请复制下方提示词发送。`, 'error');
            setBusy('');
            return;
          }
        }
        setFallbackDraft(prompt);
        showToast('已生成提示词，请复制到对话输入框发送。', 'info');
        setBusy('');
      };

      const startLesson = async (lesson, stage) => {
        if (state.focus.lessonId !== lesson.id) {
          const result = await runAction({ type: 'setFocus', lessonId: lesson.id }, 'focus');
          if (!result) return;
        }
        await openCoach(buildStartPrompt(lesson, stage), `lesson-start-${lesson.id}`);
      };
      const defendLesson = async (lesson, stage) => {
        const stageStat = stats.stages.find((item) => item.id === stage.id);
        if (stageStat && !stageStat.graduated && state.focus.lessonId !== lesson.id) {
          const result = await runAction({ type: 'setFocus', lessonId: lesson.id }, 'focus');
          if (!result) return;
        }
        await openCoach(buildDefendLessonPrompt(lesson, stage), `defend-${lesson.id}`);
      };
      const defendProject = async (stage) => {
        const stageStat = stats.stages.find((item) => item.id === stage.id);
        if (stageStat && !stageStat.graduated && focusStage.id !== stage.id) {
          const result = await runAction({ type: 'setFocus', stageId: stage.id }, 'focus');
          if (!result) return;
        }
        await openCoach(buildDefendProjectPrompt(stage), `defend-${stage.id}`);
      };

      const openObsidianNote = async (kind, id) => {
        setBusy('obsidian-preview');
        try {
          const response = await fetch('/data-coach-api/obsidian/preview', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ kind, id }),
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result && result.error ? result.error : `打开复盘失败（${response.status}）`);
          setNotePreview(result);
        } catch (cause) {
          showToast(cause instanceof Error ? cause.message : String(cause), 'error');
        } finally {
          setBusy('');
        }
      };

      const exportReview = async (kind, id, fromModal = false) => {
        setBusy('obsidian-write');
        try {
          const response = await fetch('/data-coach-api/obsidian/write', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ kind, id }),
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result && result.error ? result.error : `导出复盘失败（${response.status}）`);
          setData((prev) => prev ? { curriculum: prev.curriculum, state: result.state, stats: result.stats } : prev);
          if (fromModal) setNotePreview(null);
          const toastKind = result.status === 'written' ? 'success' : (result.status === 'exists' || result.status === 'not_configured') ? 'info' : 'error';
          showToast(result.message || '已处理复盘导出。', toastKind);
          return result;
        } catch (cause) {
          showToast(cause instanceof Error ? cause.message : String(cause), 'error');
          return null;
        } finally {
          setBusy('');
        }
      };
      const writeObsidianNote = () => {
        if (!notePreview) return Promise.resolve(null);
        return exportReview(notePreview.kind, notePreview.id, true);
      };

      const beginEditProfile = () => {
        setSettings(learnerDraft(state.learner));
        setProfileEditing(true);
      };
      const cancelEditProfile = () => {
        setSettings(learnerDraft(state.learner));
        setProfileEditing(false);
      };
      const saveSettings = async () => {
        const result = await runAction({
          type: 'updateSettings', name: settings.name, goal: settings.goal, dailyMinutes: settings.dailyMinutes, obsidianVault: settings.obsidianVault || '',
        }, 'updateSettings');
        if (result) {
          setSettings(learnerDraft(result.state.learner));
          setProfileEditing(false);
        }
        return result;
      };

      const resetAll = async () => {
        const result = await runAction({ type: 'reset' }, 'reset');
        if (result) {
          setOpenStageId('s0');
          setOpenLessonId(null);
          setNotePreview(null);
          setFallbackDraft('');
          setSettings(learnerDraft(result.state.learner));
          setProfileEditing(false);
        }
      };

      const exportData = () => {
        try {
          const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), state }, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = `data-lab-backup-${stats.today}.json`;
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showToast('学习档案已导出。', 'success');
        } catch (cause) {
          showToast(`导出失败：${cause instanceof Error ? cause.message : String(cause)}`, 'error');
        }
      };

      const copyDraft = async () => {
        try {
          await navigator.clipboard.writeText(fallbackDraft);
          showToast('提示词已复制。', 'success');
        } catch {
          showToast('复制失败，请手动选中文本复制。', 'error');
        }
      };

      const tabs = [
        { id: 'learn', label: '学习' },
        { id: 'profile', label: '档案' },
      ];

      return h('div', { className: 'dc-root' },
        h('style', null, STYLE),
        toast ? h('div', { className: `dc-toast is-${toast.kind}`, role: 'status', 'aria-live': 'polite' },
          h('span', null, toast.text),
          h('button', { type: 'button', className: 'dc-toast-close', 'aria-label': '关闭提示', onClick: () => setToast(null) }, h(Icon, { name: 'close', size: 14 }))
        ) : null,
        notePreview ? h(ReviewModal, {
          preview: notePreview, busy,
          onClose: () => setNotePreview(null),
          onWrite: writeObsidianNote,
          onGoSettings: () => {
            setNotePreview(null);
            setSettings(learnerDraft(state.learner));
            setProfileEditing(true);
            setView('profile');
          },
        }) : null,
        h('div', { className: 'dc-shell' },
          h('header', { className: 'dc-top' },
            h('div', { className: 'dc-brand' }, h(BrandMark, { size: 28 }), h('span', null, '数据实验室')),
            h('nav', { className: 'dc-nav', 'aria-label': '主导航' }, tabs.map((tab) =>
              h('button', {
                type: 'button', key: tab.id, className: `dc-navbtn${view === tab.id ? ' is-active' : ''}`,
                'aria-current': view === tab.id ? 'page' : undefined,
                onClick: () => setView(tab.id),
              }, tab.label)
            )),
            h('button', { type: 'button', className: 'dc-icon-btn', title: '刷新学习档案', 'aria-label': '刷新学习档案', disabled: Boolean(busy), onClick: refresh }, h(Icon, { name: 'refresh', size: 16 }))
          ),
          fallbackDraft ? h('div', { className: 'dc-notice', role: 'status' },
            h('div', { className: 'dc-notice-head' },
              h('span', null, '把提示词复制到对话输入框'),
              h('button', { type: 'button', className: 'dc-btn dc-btn-ghost dc-btn-sm', onClick: () => setFallbackDraft('') }, '关闭')
            ),
            h('textarea', { readOnly: true, value: fallbackDraft, onFocus: (event) => event.target.select(), 'aria-label': '待发送的学习提示词' }),
            h('div', { className: 'dc-notice-actions' },
              h('button', { type: 'button', className: 'dc-btn dc-btn-primary dc-btn-sm', onClick: copyDraft }, h(Icon, { name: 'copy', size: 13 }), '复制提示词')
            )
          ) : null,
          error && data ? h('div', { className: 'dc-notice', role: 'alert' },
            h('div', { className: 'dc-notice-head' },
              h('span', null, '刷新档案失败'),
              h('button', { type: 'button', className: 'dc-btn dc-btn-ghost dc-btn-sm', onClick: () => setError('') }, '关闭')
            ),
            h('p', null, error)
          ) : null,
          view === 'learn' ? h(LearnView, {
            data, state, stats, action: currentAction, openStageId, setOpenStageId, openLessonId, setOpenLessonId, busy,
            onStartLesson: startLesson,
            onDefendLesson: defendLesson,
            onDefendProject: defendProject,
            onOpenReview: openObsidianNote,
            onExportReview: exportReview,
          }) : null,
          view === 'profile' ? h(ProfileView, {
            state, stats, settings, setSettings, busy, editing: profileEditing,
            onEdit: beginEditProfile,
            onCancelEdit: cancelEditProfile,
            onSaveSettings: saveSettings,
            onReset: resetAll,
            onExport: exportData,
          }) : null
        )
      );
    }

    function SidebarIcon({ size, active }) {
      return h('span', { className: 'dc-sidebar-mark', style: { opacity: active === false ? .8 : 1 } },
        h(BrandMark, { size: size || 20 })
      );
    }

    return {
      name: 'data-coach',
      inject: ['slots', 'layout', 'uiWorkspace'],
      apply(ctx) {
        ctx.slots.register({ name: 'main', key: 'data-coach' }, function MainPanel() {
          return h(DataCoach, { ctx });
        });
        ctx.slots.register({
          name: 'sidebar.panellist', id: 'data-coach', order: 35,
          label: () => '数据实验室',
        }, SidebarIcon);
      },
    };
  },
});
