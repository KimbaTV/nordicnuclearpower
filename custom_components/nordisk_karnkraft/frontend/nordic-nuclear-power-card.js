/**
 * Nordic Nuclear Power – custom Lovelace card.
 *
 * Data is provided by the companion Home Assistant integration
 * `nordisk_karnkraft`. The integration registers this module globally via
 * `add_extra_js_url`, so no manual Lovelace resource is required.
 */

const CARD_VERSION = "1.0.0";
const SITE_URL = "https://www.nordiskkarnkraft.se/en/se";
const REACTOR_BASE = "https://www.nordiskkarnkraft.se/en/se";
const DEFAULT_MAX_REVISIONS = 6;

const STATUS_CLASSES = new Set([
  "operational",
  "ramping-up",
  "ramping-down",
  "reduced",
  "maintenance",
  "failure",
  "unknown",
  "partial",
  "offline",
]);

const STATUS_MAP = {
  operational: "operational",
  rampingUp: "ramping-up",
  rampingDown: "ramping-down",
  reduced: "reduced",
  maintenance: "maintenance",
  failure: "failure",
  unknown: "unknown",
  partial: "partial",
  offline: "offline",
};

const ICONS = {
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>`,
  zap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4.09 12.69A1 1 0 0 0 4.86 14H9l-1 8 8.91-10.69A1 1 0 0 0 16.14 10H12l1-8Z"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>`,
  calendarClock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 2v3M8 2v3M3 9h18M21 12V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7"/><circle cx="17" cy="17" r="4"/><path d="M17 15.5V17l1 .7"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  external: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.3 2.3 4.7-5.1"/></svg>`,
};

const LOGO = `<svg class="nk-logo" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="1" y="1" width="46" height="46" rx="14" fill="#102229"/><rect x="1" y="1" width="46" height="46" rx="14" stroke="#22D3EE" stroke-opacity=".3"/><path d="M11 31v-6h3.5v-1.5a7 7 0 0 1 14 0V25H32v6Z" fill="#22D3EE"/><rect x="33.5" y="12" width="3.5" height="19" rx="1" fill="#22D3EE" opacity=".7"/><rect x="8.5" y="30.5" width="31" height="2.2" rx="1.1" fill="#22D3EE"/><path d="M10 37c2.3 0 2.3-1.6 4.6-1.6s2.3 1.6 4.6 1.6 2.3-1.6 4.6-1.6 2.3 1.6 4.6 1.6 2.3-1.6 4.6-1.6 2.3 1.6 4.6 1.6" stroke="#22D3EE" stroke-width="1.8" stroke-linecap="round" opacity=".55"/><circle cx="35.25" cy="9" r="1.6" fill="#34D399"/></svg>`;

const STYLES = `
:host {
  display: block;
  --nk-bg: #09090b;
  --nk-panel: rgba(24, 24, 27, 0.82);
  --nk-panel-solid: #18181b;
  --nk-border: #27272a;
  --nk-border-soft: rgba(63, 63, 70, 0.65);
  --nk-text: #f4f4f5;
  --nk-muted: #a1a1aa;
  --nk-dim: #71717a;
  --nk-cyan: #22d3ee;
  --nk-cyan-soft: #67e8f9;
  --nk-mono: ui-monospace, "SFMono-Regular", "Cascadia Code", Menlo, Consolas, monospace;
  --nk-sans: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --nk-display: "Montserrat", "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
*, *::before, *::after { box-sizing: border-box; }
a { color: inherit; text-decoration: none; }
button { font: inherit; }
.nk-card {
  position: relative;
  overflow: hidden;
  color: var(--nk-text);
  background:
    radial-gradient(1000px 360px at 12% -8%, rgba(34, 211, 238, 0.10), transparent 62%),
    radial-gradient(700px 300px at 95% 0%, rgba(52, 211, 153, 0.06), transparent 60%),
    var(--nk-bg);
  border: 1px solid var(--nk-border);
  border-radius: 18px;
  font-family: var(--nk-sans);
  font-size: 14px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
.nk-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 66px;
  padding: 12px 24px;
  border-bottom: 1px solid var(--nk-border);
  background: rgba(9, 9, 11, 0.78);
  backdrop-filter: blur(10px);
}
.nk-brand { display: inline-flex; align-items: center; gap: 10px; min-width: 0; }
.nk-logo { width: 34px; height: 34px; flex: none; }
.nk-brand-name {
  font-family: var(--nk-display);
  font-size: 16px;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.nk-header-right { display: flex; align-items: center; gap: 10px; flex: none; }
.nk-country {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 13px;
  border: 1px solid var(--nk-border);
  border-radius: 9px;
  background: rgba(24, 24, 27, 0.9);
  color: #a5f3fc;
  font-family: var(--nk-display);
  font-size: 12px;
  font-weight: 700;
}
.nk-live {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #86efac;
  font-family: var(--nk-mono);
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.nk-live-dot {
  width: 7px; height: 7px; border-radius: 999px; background: #34d399;
  box-shadow: 0 0 0 4px rgba(52, 211, 153, 0.12);
}
.nk-main { padding: 26px 24px 8px; }
.nk-hero { padding-bottom: 26px; }
.nk-hero-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; }
.nk-eyebrow {
  margin: 0 0 8px;
  color: var(--nk-cyan-soft);
  font-family: var(--nk-display);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.nk-hero h1 {
  margin: 0;
  color: #fff;
  font-family: var(--nk-display);
  font-size: clamp(1.45rem, 2.7vw, 2.15rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 1.08;
}
.nk-total { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 12px; margin-top: 14px; }
.nk-total-num {
  color: var(--nk-cyan);
  font-family: var(--nk-mono);
  font-size: clamp(2.8rem, 7vw, 5rem);
  font-weight: 800;
  letter-spacing: -0.075em;
  line-height: 0.92;
  text-shadow: 0 0 26px rgba(34, 211, 238, 0.22);
  font-variant-numeric: tabular-nums;
}
.nk-total-unit { color: #a1a1aa; font-family: var(--nk-mono); font-size: 1.3rem; font-weight: 700; }
.nk-total-cap { color: var(--nk-dim); font-family: var(--nk-mono); font-size: 0.82rem; white-space: nowrap; }
.nk-util { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; margin-top: 10px; color: var(--nk-muted); font-size: 13px; }
.nk-util strong { color: #e4e4e7; font-family: var(--nk-mono); font-size: 14px; }
.nk-updated {
  flex: none;
  min-width: 178px;
  padding: 11px 13px;
  border: 1px solid var(--nk-border);
  border-radius: 12px;
  background: rgba(24, 24, 27, 0.62);
  color: var(--nk-dim);
  font-family: var(--nk-mono);
  font-size: 10px;
  line-height: 1.55;
  text-align: right;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.nk-updated time { display: block; color: #d4d4d8; font-size: 11px; letter-spacing: 0; text-transform: none; }
.nk-bar {
  display: flex;
  gap: 3px;
  height: 13px;
  margin: 24px 0 15px;
  padding: 2px;
  overflow: hidden;
  border: 1px solid rgba(63, 63, 70, 0.45);
  border-radius: 999px;
  background: #101012;
}
.nk-seg { position: relative; flex: 1 1 0; min-width: 3px; overflow: hidden; border-radius: 999px; background: #27272a; }
.nk-seg-fill { height: 100%; border-radius: 999px; transition: width 0.8s cubic-bezier(0.33, 1, 0.68, 1); }
.nk-seg-fill.st-operational { background: #34d399; box-shadow: 0 0 10px rgba(52, 211, 153, 0.38); }
.nk-seg-fill.st-maintenance, .nk-seg-fill.st-reduced, .nk-seg-fill.st-partial { background: #fbbf24; box-shadow: 0 0 10px rgba(251, 191, 36, 0.3); }
.nk-seg-fill.st-failure, .nk-seg-fill.st-offline { background: #f87171; box-shadow: 0 0 10px rgba(248, 113, 113, 0.3); }
.nk-seg-fill.st-ramping-up { background: #38bdf8; }
.nk-seg-fill.st-ramping-down { background: #a78bfa; }
.nk-seg-fill.st-unknown { background: #a1a1aa; }
.nk-summary { max-width: 760px; margin: 0; color: #d4d4d8; font-size: 14px; line-height: 1.6; }
.nk-summary strong { color: #67e8f9; font-family: var(--nk-mono); font-weight: 700; }
.nk-alert {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding: 6px 10px;
  border: 1px solid rgba(251, 191, 36, 0.2);
  border-radius: 999px;
  background: rgba(251, 191, 36, 0.07);
  color: #fcd34d;
  font-size: 12px;
  font-weight: 600;
}
.nk-alert-dot { width: 6px; height: 6px; border-radius: 999px; background: #fbbf24; }
.nk-section { margin-top: 26px; }
.nk-section-head { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.nk-section-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; flex: none;
  border: 1px solid rgba(34, 211, 238, 0.18);
  border-radius: 8px;
  background: rgba(34, 211, 238, 0.07);
  color: var(--nk-cyan);
}
.nk-section-icon svg { width: 15px; height: 15px; }
.nk-section-head h2 {
  margin: 0;
  color: #e4e4e7;
  font-family: var(--nk-display);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.13em;
  text-transform: uppercase;
}
.nk-section-line { flex: 1; height: 1px; background: linear-gradient(90deg, var(--nk-border), transparent); }
.nk-panel {
  padding: 20px;
  border: 1px solid var(--nk-border);
  border-radius: 14px;
  background: var(--nk-panel);
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.16);
}
.nk-panel-title {
  display: flex; align-items: center; gap: 10px;
  margin: 0 0 14px;
  color: #f4f4f5;
  font-family: var(--nk-display);
  font-size: 15px;
  font-weight: 700;
}
.nk-panel-title svg { width: 18px; height: 18px; color: var(--nk-cyan); flex: none; }
.nk-outage-list { display: grid; gap: 0; margin: 0; padding: 0; list-style: none; }
.nk-outage-item { padding: 14px 0; border-top: 1px solid var(--nk-border); }
.nk-outage-item:first-child { padding-top: 4px; border-top: 0; }
.nk-outage-item:last-child { padding-bottom: 0; }
.nk-outage-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.nk-outage-name { color: #fff; font-family: var(--nk-display); font-weight: 700; }
.nk-outage-name:hover { color: var(--nk-cyan-soft); }
.nk-outage-label { margin: 10px 0 2px; color: var(--nk-muted); font-size: 12px; }
.nk-outage-date { margin: 0; color: #fafafa; font-family: var(--nk-mono); font-size: clamp(1.35rem, 2.5vw, 1.7rem); font-weight: 800; letter-spacing: -0.04em; }
.nk-progress { height: 6px; margin-top: 11px; overflow: hidden; border-radius: 999px; background: #27272a; }
.nk-progress-fill { height: 100%; border-radius: 999px; background: #fbbf24; transition: width 0.8s cubic-bezier(0.33, 1, 0.68, 1); }
.nk-progress-fill.st-failure, .nk-progress-fill.st-offline { background: #f87171; }
.nk-outage-foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; margin-top: 9px; color: var(--nk-muted); font-size: 12px; }
.nk-outage-type { color: #fcd34d; font-weight: 600; }
.nk-outage-left { color: #e4e4e7; font-family: var(--nk-mono); font-size: 11px; white-space: nowrap; }
.nk-note { margin: 15px 0 0; color: var(--nk-dim); font-size: 11.5px; line-height: 1.55; }
.nk-ok { display: flex; align-items: center; gap: 12px; }
.nk-ok svg { width: 22px; height: 22px; flex: none; color: #34d399; }
.nk-ok h2 { margin: 0 0 2px; color: #f4f4f5; font-family: var(--nk-display); font-size: 14px; font-weight: 700; }
.nk-ok p { margin: 0; color: var(--nk-muted); font-size: 12px; }
.nk-grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 292px), 1fr)); }
.nk-reactor {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 19px;
  overflow: hidden;
  border: 1px solid var(--nk-border);
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(24, 24, 27, 0.92), rgba(24, 24, 27, 0.70));
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.18);
  transition: border-color 0.2s ease, background 0.2s ease;
}
.nk-reactor:hover { border-color: #3f3f46; background: linear-gradient(180deg, rgba(24, 24, 27, 0.98), rgba(24, 24, 27, 0.78)); }
.nk-reactor::before {
  content: "";
  position: absolute;
  top: -1px; left: 22px; right: 22px; height: 1px;
  background: linear-gradient(90deg, transparent, var(--st, #71717a), transparent);
  opacity: 0.85;
}
.st-operational { --st: #34d399; --st-soft: rgba(52, 211, 153, 0.10); --st-border: rgba(52, 211, 153, 0.25); --st-text: #6ee7b7; }
.st-maintenance, .st-reduced, .st-partial { --st: #fbbf24; --st-soft: rgba(251, 191, 36, 0.10); --st-border: rgba(251, 191, 36, 0.25); --st-text: #fcd34d; }
.st-failure, .st-offline { --st: #f87171; --st-soft: rgba(248, 113, 113, 0.10); --st-border: rgba(248, 113, 113, 0.25); --st-text: #fca5a5; }
.st-ramping-up { --st: #38bdf8; --st-soft: rgba(56, 189, 248, 0.10); --st-border: rgba(56, 189, 248, 0.25); --st-text: #7dd3fc; }
.st-ramping-down { --st: #a78bfa; --st-soft: rgba(167, 139, 250, 0.10); --st-border: rgba(167, 139, 250, 0.25); --st-text: #c4b5fd; }
.st-unknown { --st: #a1a1aa; --st-soft: rgba(161, 161, 170, 0.10); --st-border: rgba(161, 161, 170, 0.25); --st-text: #d4d4d8; }
.nk-reactor-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 17px; }
.nk-reactor-name { margin: 0; color: #fff; font-family: var(--nk-display); font-size: 17px; font-weight: 800; line-height: 1.15; letter-spacing: -0.015em; }
.nk-reactor-name:hover { color: var(--nk-cyan-soft); }
.nk-location { display: flex; align-items: center; gap: 4px; margin-top: 5px; color: var(--nk-muted); font-size: 11.5px; }
.nk-location svg { width: 12px; height: 12px; flex: none; }
.nk-pill {
  display: inline-flex; align-items: center; gap: 6px; flex: none;
  padding: 5px 9px;
  border: 1px solid var(--st-border, rgba(161, 161, 170, 0.25));
  border-radius: 999px;
  background: var(--st-soft, rgba(161, 161, 170, 0.1));
  color: var(--st-text, #d4d4d8);
  font-family: var(--nk-display);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}
.nk-pill-dot { width: 6px; height: 6px; flex: none; border-radius: 999px; background: var(--st, #a1a1aa); }
.nk-reactor-main { display: flex; align-items: center; gap: 17px; margin-bottom: 17px; }
.nk-ring { position: relative; width: 74px; height: 74px; flex: none; }
.nk-ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.nk-ring-track { fill: none; stroke: #27272a; stroke-width: 6; }
.nk-ring-val { fill: none; stroke: var(--st, #34d399); stroke-width: 6; stroke-linecap: round; transition: stroke-dashoffset 0.8s cubic-bezier(0.33, 1, 0.68, 1); }
.nk-ring-label {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  color: #f4f4f5; font-family: var(--nk-mono); font-size: 13px; font-weight: 800;
}
.nk-reactor-power { min-width: 0; }
.nk-power {
  color: var(--st, #22d3ee);
  font-family: var(--nk-mono);
  font-size: clamp(1.9rem, 3vw, 2.25rem);
  font-weight: 800;
  letter-spacing: -0.055em;
  line-height: 0.95;
  font-variant-numeric: tabular-nums;
}
.nk-power.st-offline, .nk-reactor.st-maintenance .nk-power { color: #71717a; }
.nk-power-cap { margin-top: 6px; color: var(--nk-muted); font-family: var(--nk-mono); font-size: 11px; }
.nk-details { display: grid; gap: 8px; margin: 0; padding-top: 14px; border-top: 1px solid var(--nk-border); }
.nk-detail { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.nk-detail dt { flex: none; color: var(--nk-muted); font-size: 11.5px; }
.nk-detail dd { margin: 0; color: #e4e4e7; font-size: 11.5px; font-weight: 600; text-align: right; }
.nk-info { display: inline-block; width: 12px; height: 12px; margin-left: 4px; color: var(--nk-dim); vertical-align: -2px; }
.nk-umm { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--nk-border); }
.nk-umm summary { cursor: pointer; color: var(--nk-cyan-soft); font-size: 11.5px; font-weight: 600; list-style: none; }
.nk-umm summary::-webkit-details-marker { display: none; }
.nk-umm summary::before { content: "+"; display: inline-block; width: 13px; color: var(--nk-cyan); font-family: var(--nk-mono); }
.nk-umm[open] summary::before { content: "−"; }
.nk-umm-body { display: grid; gap: 12px; margin-top: 11px; padding: 11px; border: 1px solid var(--nk-border); border-radius: 10px; background: rgba(9, 9, 11, 0.55); }
.nk-umm-message + .nk-umm-message { padding-top: 12px; border-top: 1px solid var(--nk-border); }
.nk-umm-title { margin: 0 0 7px; color: #f4f4f5; font-family: var(--nk-display); font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
.nk-umm-grid { display: grid; grid-template-columns: minmax(90px, auto) 1fr; gap: 5px 10px; margin: 0; font-size: 11px; }
.nk-umm-grid dt { color: var(--nk-dim); }
.nk-umm-grid dd { margin: 0; color: #d4d4d8; overflow-wrap: anywhere; }
.nk-plant { display: flex; flex-direction: column; min-width: 0; padding: 18px; border: 1px solid var(--nk-border); border-radius: 14px; background: var(--nk-panel); }
.nk-plant-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.nk-plant-name { margin: 0; color: #f4f4f5; font-family: var(--nk-display); font-size: 14px; font-weight: 700; line-height: 1.25; }
.nk-plant-name:hover { color: var(--nk-cyan-soft); }
.nk-plant-loc { margin-top: 4px; color: var(--nk-muted); font-size: 11px; line-height: 1.4; }
.nk-plant-status { flex: none; text-align: right; }
.nk-plant-state { display: flex; align-items: center; justify-content: flex-end; gap: 5px; color: var(--st, #34d399); font-size: 11px; font-weight: 700; }
.nk-plant-state-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--st, #34d399); }
.nk-plant-mw { margin-top: 3px; color: #d4d4d8; font-family: var(--nk-mono); font-size: 10.5px; white-space: nowrap; }
.nk-plant-desc { margin: 13px 0 14px; color: var(--nk-muted); font-size: 11.5px; line-height: 1.6; }
.nk-stakes { display: flex; gap: 2px; height: 24px; margin-top: auto; }
.nk-stake {
  display: flex; align-items: center; justify-content: center; min-width: 0; overflow: hidden;
  border-radius: 5px; color: #09090b; font-family: var(--nk-mono); font-size: 10px; font-weight: 800;
}
.nk-stake-legend { display: flex; flex-wrap: wrap; gap: 4px 11px; margin-top: 8px; color: var(--nk-muted); font-size: 10px; }
.nk-stake-legend span { display: inline-flex; align-items: center; gap: 4px; }
.nk-stake-legend i { display: inline-block; width: 6px; height: 6px; border-radius: 2px; }
.nk-revisions { overflow: hidden; border: 1px solid var(--nk-border); border-radius: 14px; background: rgba(24, 24, 27, 0.62); }
.nk-rev-row { display: grid; grid-template-columns: minmax(160px, 1.1fr) minmax(160px, 1.4fr) auto; align-items: center; gap: 8px 18px; padding: 11px 16px; border-top: 1px solid var(--nk-border); }
.nk-rev-row:first-child { border-top: 0; }
.nk-rev-date { color: #e4e4e7; font-family: var(--nk-mono); font-size: 11.5px; }
.nk-rev-main { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 9px; min-width: 0; }
.nk-rev-name { color: #f4f4f5; font-size: 12px; font-weight: 700; }
.nk-rev-name:hover { color: var(--nk-cyan-soft); }
.nk-rev-detail { color: var(--nk-muted); font-size: 11px; overflow-wrap: anywhere; }
.nk-rev-status { color: #fcd34d; }
.nk-rev-duration { color: var(--nk-muted); font-family: var(--nk-mono); font-size: 10.5px; text-align: right; white-space: nowrap; }
.nk-show-more {
  display: inline-flex; align-items: center; justify-content: center;
  margin-top: 11px; padding: 8px 13px;
  border: 1px solid var(--nk-border); border-radius: 9px;
  background: rgba(24, 24, 27, 0.8); color: var(--nk-cyan-soft);
  font-size: 11.5px; font-weight: 600; cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease;
}
.nk-show-more:hover { border-color: #3f3f46; background: #18181b; }
.nk-footer {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px;
  margin-top: 26px; padding: 17px 24px;
  border-top: 1px solid var(--nk-border);
  background: rgba(9, 9, 11, 0.55);
  color: var(--nk-dim);
  font-size: 10.5px;
}
.nk-footer strong { display: block; margin-bottom: 2px; color: #d4d4d8; font-family: var(--nk-display); font-size: 11.5px; }
.nk-footer a { color: #a1a1aa; text-decoration: underline; text-decoration-color: #52525b; text-underline-offset: 2px; }
.nk-footer a:hover { color: var(--nk-cyan-soft); }
.nk-footer-meta { display: inline-flex; align-items: center; gap: 7px; font-family: var(--nk-mono); white-space: nowrap; }
.nk-loading { display: flex; align-items: center; gap: 12px; padding: 26px 24px; color: var(--nk-muted); }
.nk-loading svg { width: 28px; height: 28px; flex: none; }
.nk-loading strong { display: block; color: #f4f4f5; font-family: var(--nk-display); font-size: 14px; }
.nk-loading span { display: block; margin-top: 2px; font-size: 12px; }
.nk-loading a { color: var(--nk-cyan-soft); text-decoration: underline; text-underline-offset: 2px; }
@media (max-width: 760px) {
  .nk-header { padding: 11px 16px; }
  .nk-main { padding: 20px 16px 6px; }
  .nk-footer { padding: 15px 16px; }
  .nk-hero-top { flex-direction: column; gap: 13px; }
  .nk-updated { min-width: 0; text-align: left; }
  .nk-rev-row { grid-template-columns: 1fr auto; gap: 5px 12px; padding: 11px 13px; }
  .nk-rev-main { grid-column: 1 / -1; grid-row: 2; }
  .nk-rev-duration { grid-column: 2; grid-row: 1; }
  .nk-rev-date { grid-column: 1; grid-row: 1; }
  .nk-plant-head { flex-direction: column; gap: 8px; }
  .nk-plant-status { text-align: left; }
  .nk-plant-state { justify-content: flex-start; }
}
@media (max-width: 460px) {
  .nk-brand-name { font-size: 14px; }
  .nk-country { display: none; }
  .nk-total-num { font-size: 3.2rem; }
  .nk-reactor-head { flex-direction: column; gap: 9px; }
  .nk-reactor-main { gap: 13px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important; }
}
`;

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("`", "&#96;");
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function statusClass(status) {
  const mapped = STATUS_MAP[status] || "unknown";
  return STATUS_CLASSES.has(mapped) ? mapped : "unknown";
}

function safeColor(value, fallback = "#3987e5") {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function normalizeLocale(language) {
  if (!language) return "en-US";
  const lower = String(language).toLowerCase();
  if (lower.startsWith("sv")) return "sv-SE";
  if (lower.startsWith("nb") || lower.startsWith("no")) return "nb-NO";
  if (lower.startsWith("da")) return "da-DK";
  if (lower.startsWith("fi")) return "fi-FI";
  if (lower.startsWith("is")) return "is-IS";
  return "en-US";
}

function formatNumber(value, locale, maximumFractionDigits = 0) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  try {
    return new Intl.NumberFormat(locale, { maximumFractionDigits }).format(number);
  } catch {
    return String(Math.round(number));
  }
}

function formatShare(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "0";
  return Number.isInteger(number) ? String(number) : number.toFixed(1).replace(/\.0$/, "");
}

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateTime(value, locale, timeZone) {
  const date = parseDate(value);
  if (!date) return "—";
  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timeZone || undefined,
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

function formatLongDate(value, locale, timeZone, fallback) {
  const date = parseDate(value);
  if (!date) return fallback || "—";
  try {
    return new Intl.DateTimeFormat(locale, {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: timeZone || undefined,
    }).format(date);
  } catch {
    return fallback || date.toLocaleDateString();
  }
}

function titleCase(value) {
  const text = String(value || "").replaceAll("_", " ").trim();
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function reactorHref(reactor) {
  const plant = reactor.plant || String(reactor.id || "").split("-")[0];
  return `${REACTOR_BASE}/${encodeURIComponent(plant)}/${encodeURIComponent(reactor.id)}`;
}

function plantHref(plant) {
  return `${REACTOR_BASE}/${encodeURIComponent(plant.id)}`;
}

function readSnapshot(hass, config) {
  if (!hass || !hass.states) return null;
  const states = hass.states;
  let overview = null;
  if (config && config.entity && states[config.entity]) {
    overview = states[config.entity];
  }
  if (!overview) {
    overview = Object.values(states).find(
      (state) => state && state.attributes && state.attributes.nk_role === "overview"
    );
  }
  if (!overview || !overview.attributes) return null;
  let snapshot = overview.attributes.snapshot;
  if (typeof snapshot === "string") {
    try {
      snapshot = JSON.parse(snapshot);
    } catch {
      snapshot = null;
    }
  }
  if (!snapshot || !Array.isArray(snapshot.reactors)) return null;
  return snapshot;
}

function renderLoading(title, message, isError = false) {
  return `
    <div class="nk-card">
      <div class="nk-header">
        <div class="nk-brand">${LOGO}<span class="nk-brand-name">Nordic Nuclear Power</span></div>
        <div class="nk-header-right"><span class="nk-country">Sweden</span></div>
      </div>
      <div class="nk-loading">
        ${LOGO}
        <div>
          <strong>${escapeHtml(title)}</strong>
          <span>${message}</span>
        </div>
      </div>
    </div>
  `;
}

function renderHero(data, ctx) {
  const reactors = Array.isArray(data.reactors) ? data.reactors : [];
  const total = formatNumber(data.total_power, ctx.locale);
  const capacity = formatNumber(data.total_capacity, ctx.locale);
  const utilization = clamp(Math.round(Number(data.utilization) || 0), 0, 100);
  const online = Number(data.reactors_online) || 0;
  const totalReactors = Number(data.reactors_total) || reactors.length;
  const offlineCapacity = Number(data.offline_capacity) || 0;
  const offlineCount = Math.max(0, totalReactors - online);

  const segments = reactors
    .map((reactor) => {
      const maxPower = Number(reactor.max_power) || 0;
      const percent = clamp(Math.round(Number(reactor.utilization) || 0), 0, 100);
      const cls = statusClass(reactor.status);
      return `<div class="nk-seg" style="flex:${maxPower} 1 0" title="${escapeAttr(reactor.name)}: ${formatNumber(reactor.power, ctx.locale)} / ${formatNumber(maxPower, ctx.locale)} MW (${percent}%)"><div class="nk-seg-fill st-${cls}" style="width:${percent}%"></div></div>`;
    })
    .join("");

  let summary;
  if (online === 0) {
    summary = `No reactors are online right now. Total capacity is <strong>${capacity} MW</strong>.`;
  } else {
    const reactorWord = totalReactors === 1 ? "reactor" : "reactors";
    const verb = online === 1 ? "is" : "are";
    summary = `${online} of ${totalReactors} ${reactorWord} ${verb} online and producing <strong>${total} MW</strong> right now, <strong>${utilization}%</strong> of the total capacity of ${capacity} MW.`;
  }

  const offlineAlert =
    offlineCapacity > 0
      ? `<div class="nk-alert"><span class="nk-alert-dot"></span>${offlineCount} ${offlineCount === 1 ? "reactor" : "reactors"} offline · ${formatNumber(offlineCapacity, ctx.locale)} MW capacity idle</div>`
      : "";

  return `
    <section class="nk-hero">
      <p class="nk-eyebrow">Live · ${escapeHtml(data.country_label || "Sweden")}</p>
      <div class="nk-hero-top">
        <div>
          <h1>Swedish nuclear power right now</h1>
          <div class="nk-total">
            <span class="nk-total-num">${total}</span>
            <span class="nk-total-unit">MW</span>
            <span class="nk-total-cap">/ ${capacity} MW</span>
          </div>
          <div class="nk-util"><strong>${utilization}%</strong><span>total utilization</span></div>
        </div>
        <div class="nk-updated">
          Last updated
          <time datetime="${escapeAttr(data.updated_at || "")}">${escapeHtml(formatDateTime(data.updated_at, ctx.locale, ctx.timeZone))}</time>
        </div>
      </div>
      <div class="nk-bar" role="img" aria-label="Output by reactor">${segments}</div>
      <p class="nk-summary">${summary}</p>
      ${offlineAlert}
    </section>
  `;
}

function renderOutages(data, ctx) {
  const outages = Array.isArray(data.outages) ? data.outages : [];
  if (outages.length === 0) {
    return `
      <section class="nk-panel nk-ok">
        ${ICONS.check}
        <div>
          <h2>All reactors are currently in operation</h2>
          <p>There are no active or upcoming outages reported for Sweden's reactors.</p>
        </div>
      </section>
    `;
  }

  const items = outages
    .map((outage) => {
      const cls = statusClass(outage.status || (outage.type === "Unplanned" ? "failure" : "maintenance"));
      const returnDate = formatLongDate(
        outage.return_at,
        ctx.locale,
        ctx.timeZone,
        outage.return_label
      );
      const progress = clamp(Number(outage.progress) || 0, 0, 100);
      const typeAndReason = [outage.type, outage.reason].filter(Boolean).join(" · ");
      const reactor = {
        id: outage.reactor_id,
        plant: outage.plant,
      };
      return `
        <li class="nk-outage-item">
          <div class="nk-outage-top">
            <a class="nk-outage-name" href="${escapeAttr(reactorHref(reactor))}" target="_blank" rel="noopener">${escapeHtml(outage.reactor_name || outage.reactor_id)}</a>
            <span class="nk-pill st-${cls}"><span class="nk-pill-dot"></span>${escapeHtml(outage.status_label || titleCase(outage.status))}</span>
          </div>
          <p class="nk-outage-label">${escapeHtml(outage.label || "Expected back in operation")}</p>
          <p class="nk-outage-date"><time datetime="${escapeAttr(outage.return_at || "")}">${escapeHtml(returnDate)}</time></p>
          <div class="nk-progress" role="img" aria-label="Outage progress"><div class="nk-progress-fill st-${cls}" style="width:${progress}%"></div></div>
          <div class="nk-outage-foot">
            <span>${typeAndReason ? `<span class="nk-outage-type">${escapeHtml(outage.type || "")}</span>${outage.type && outage.reason ? " · " : ""}${escapeHtml(outage.reason || "")}` : "Planned outage"}</span>
            <span class="nk-outage-left">${escapeHtml(outage.time_left || "")}</span>
          </div>
        </li>
      `;
    })
    .join("");

  return `
    <section class="nk-panel">
      <h2 class="nk-panel-title">${ICONS.calendarClock}When do the nuclear power plants start again?</h2>
      <ul class="nk-outage-list">${items}</ul>
      <p class="nk-note">The dates come from the operators' latest outage messages (UMM) to Nord Pool and can move if the work takes more or less time than planned.</p>
    </section>
  `;
}

function renderUmmMessages(reactor) {
  const messages = Array.isArray(reactor.umm_messages) ? reactor.umm_messages : [];
  if (messages.length === 0) return "";
  const blocks = messages
    .map((message) => {
      const times = message.times || {};
      const rows = [
        ["Message", titleCase(message.type || "planned")],
        ["Status", titleCase(message.status || "maintenance")],
        ["Reason", message.reason],
        ["Publication date", times.publish],
        ["Start", times.start],
        ["Expected completion", times.restart],
        ["Remarks", message.remarks],
      ].filter(([, value]) => value);
      const grid = rows
        .map(
          ([label, value]) =>
            `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`
        )
        .join("");
      return `
        <div class="nk-umm-message">
          <p class="nk-umm-title">Message details</p>
          <dl class="nk-umm-grid">${grid}</dl>
        </div>
      `;
    })
    .join("");
  return `
    <details class="nk-umm">
      <summary>Show message details</summary>
      <div class="nk-umm-body">${blocks}</div>
    </details>
  `;
}

function renderReactors(data, ctx) {
  const reactors = Array.isArray(data.reactors) ? data.reactors : [];
  if (reactors.length === 0) return "";

  const cards = reactors
    .map((reactor) => {
      const cls = statusClass(reactor.status);
      const utilization = clamp(Math.round(Number(reactor.utilization) || 0), 0, 100);
      const power = formatNumber(reactor.power, ctx.locale);
      const maxPower = formatNumber(reactor.max_power, ctx.locale);
      const radius = 28;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference * (1 - utilization / 100);
      const typeInfo = reactor.reactor_type_description
        ? `<span class="nk-info" title="${escapeAttr(reactor.reactor_type_description)}">${ICONS.info}</span>`
        : "";
      const modelInfo = reactor.reactor_model_description
        ? `<span class="nk-info" title="${escapeAttr(reactor.reactor_model_description)}">${ICONS.info}</span>`
        : "";
      const operation = reactor.commercial_operation_label || reactor.commercial_operation || "—";
      const nextOutage = reactor.next_long_outage || "—";
      return `
        <article class="nk-reactor st-${cls}">
          <div class="nk-reactor-head">
            <div>
              <h3 class="nk-reactor-name"><a href="${escapeAttr(reactorHref(reactor))}" target="_blank" rel="noopener">${escapeHtml(reactor.name)}</a></h3>
              <div class="nk-location">${ICONS.pin}<span>${escapeHtml(reactor.location || "—")}</span></div>
            </div>
            <span class="nk-pill"><span class="nk-pill-dot"></span>${escapeHtml(reactor.status_label || titleCase(reactor.status))}</span>
          </div>
          <div class="nk-reactor-main">
            <div class="nk-ring" role="img" aria-label="${escapeAttr(reactor.name)} utilization ${utilization}%">
              <svg viewBox="0 0 64 64" aria-hidden="true">
                <circle class="nk-ring-track" cx="32" cy="32" r="${radius}"></circle>
                <circle class="nk-ring-val" cx="32" cy="32" r="${radius}" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
              </svg>
              <span class="nk-ring-label">${utilization}%</span>
            </div>
            <div class="nk-reactor-power">
              <div class="nk-power">${power}</div>
              <div class="nk-power-cap">/ ${maxPower} MW</div>
            </div>
          </div>
          <dl class="nk-details">
            <div class="nk-detail"><dt>Reactor type${typeInfo}</dt><dd>${escapeHtml(reactor.reactor_type || "—")}</dd></div>
            <div class="nk-detail"><dt>Reactor model${modelInfo}</dt><dd>${escapeHtml(reactor.reactor_model || "—")}</dd></div>
            <div class="nk-detail"><dt>Commercial operation</dt><dd>${escapeHtml(operation)}</dd></div>
            <div class="nk-detail"><dt>Next long outage</dt><dd>${escapeHtml(nextOutage)}</dd></div>
          </dl>
          ${renderUmmMessages(reactor)}
        </article>
      `;
    })
    .join("");

  return `
    <section class="nk-section">
      <div class="nk-section-head">
        <span class="nk-section-icon">${ICONS.zap}</span>
        <h2>Sweden's nuclear reactors right now</h2>
        <div class="nk-section-line"></div>
      </div>
      <div class="nk-grid">${cards}</div>
    </section>
  `;
}

function renderPlants(data, ctx) {
  const plants = Array.isArray(data.plants) ? data.plants : [];
  if (plants.length === 0) return "";

  const cards = plants
    .map((plant) => {
      const cls = statusClass(plant.status);
      const owners = Array.isArray(plant.owners) ? plant.owners : [];
      const stakes = owners
        .map((owner) => {
          const share = Number(owner.share) || 0;
          const color = safeColor(owner.color);
          const title = `${owner.name} ${formatShare(share)}% (${owner.company || ""})`;
          return `<div class="nk-stake" style="flex:${share} 1 0;background:${color}" title="${escapeAttr(title)}">${share >= 12 ? `${formatShare(share)}%` : ""}</div>`;
        })
        .join("");
      const legend = owners
        .map((owner) => {
          const color = safeColor(owner.color);
          return `<span><i style="background:${color}"></i>${escapeHtml(owner.name)} ${formatShare(owner.share)}%</span>`;
        })
        .join("");
      const subtitle = [plant.location, plant.reactor_type_summary].filter(Boolean).join(" · ");
      return `
        <article class="nk-plant st-${cls}">
          <div class="nk-plant-head">
            <div>
              <h3 class="nk-plant-name"><a href="${escapeAttr(plantHref(plant))}" target="_blank" rel="noopener">${escapeHtml(plant.name)} nuclear power plant</a></h3>
              <div class="nk-plant-loc">${escapeHtml(subtitle || "Sweden")}</div>
            </div>
            <div class="nk-plant-status">
              <div class="nk-plant-state"><span class="nk-plant-state-dot"></span>${escapeHtml(plant.status_label || titleCase(plant.status))}</div>
              <div class="nk-plant-mw">${formatNumber(plant.power, ctx.locale)} of ${formatNumber(plant.max_power, ctx.locale)} MW</div>
            </div>
          </div>
          ${plant.description ? `<p class="nk-plant-desc">${escapeHtml(plant.description)}</p>` : ""}
          ${owners.length ? `<div class="nk-stakes" role="img" aria-label="Ownership shares">${stakes}</div><div class="nk-stake-legend">${legend}</div>` : ""}
        </article>
      `;
    })
    .join("");

  return `
    <section class="nk-section">
      <div class="nk-section-head">
        <span class="nk-section-icon">${ICONS.map}</span>
        <h2>Sweden's nuclear power plants</h2>
        <div class="nk-section-line"></div>
      </div>
      <div class="nk-grid">${cards}</div>
    </section>
  `;
}

function renderRevisions(data, ctx) {
  const revisions = Array.isArray(data.revisions) ? data.revisions : [];
  if (revisions.length === 0) return "";

  const limit = Math.max(1, Number(ctx.maxRevisions) || DEFAULT_MAX_REVISIONS);
  const visible = ctx.showAllRevisions ? revisions : revisions.slice(0, limit);
  const years = revisions
    .map((revision) => Number(revision.year))
    .filter((year) => Number.isFinite(year));
  const firstYear = years.length ? Math.min(...years) : null;
  const lastYear = years.length ? Math.max(...years) : null;
  const yearLabel =
    firstYear && lastYear
      ? firstYear === lastYear
        ? String(firstYear)
        : `${firstYear}–${lastYear}`
      : "";
  const heading = `Planned revisions and outages${yearLabel ? ` ${yearLabel}` : ""}`;

  const rows = visible
    .map((revision) => {
      const status = revision.status
        ? `<span class="nk-rev-status">${escapeHtml(revision.status)}</span>`
        : "";
      const reason = revision.reason ? escapeHtml(revision.reason) : "";
      const detail = [status, reason].filter(Boolean).join(reason && status ? " · " : "");
      const reactor = {
        id: revision.reactor_id,
        plant: String(revision.reactor_id || "").split("-")[0],
      };
      return `
        <div class="nk-rev-row">
          <span class="nk-rev-date">${escapeHtml(revision.date_range || "—")}</span>
          <div class="nk-rev-main">
            <a class="nk-rev-name" href="${escapeAttr(reactorHref(reactor))}" target="_blank" rel="noopener">${escapeHtml(revision.reactor_name || revision.reactor_id)}</a>
            ${detail ? `<span class="nk-rev-detail">${detail}</span>` : ""}
          </div>
          <span class="nk-rev-duration">${escapeHtml(revision.duration || "")}</span>
        </div>
      `;
    })
    .join("");

  const toggle =
    revisions.length > limit
      ? `<button class="nk-show-more" type="button" data-action="toggle-revisions" aria-expanded="${ctx.showAllRevisions ? "true" : "false"}">${ctx.showAllRevisions ? "Show fewer" : `Show all (${revisions.length})`}</button>`
      : "";

  return `
    <section class="nk-section">
      <div class="nk-section-head">
        <span class="nk-section-icon">${ICONS.calendar}</span>
        <h2>${escapeHtml(heading)}</h2>
        <div class="nk-section-line"></div>
      </div>
      <div class="nk-revisions">${rows}</div>
      ${toggle}
    </section>
  `;
}

function renderFooter(data, ctx) {
  return `
    <footer class="nk-footer">
      <div>
        <strong>Nordic Nuclear Power</strong>
        <span>Unofficial Home Assistant card · Data from <a href="${SITE_URL}" target="_blank" rel="noopener">nordiskkarnkraft.se</a> · Not affiliated with the site</span>
      </div>
      <div class="nk-footer-meta"><span class="nk-live-dot"></span>Polled via Home Assistant</div>
    </footer>
  `;
}

function renderCard(data, ctx) {
  const config = ctx.config || {};
  const showHeader = config.show_header !== false;
  const showOutages = config.show_outages !== false;
  const showReactors = config.show_reactors !== false;
  const showPlants = config.show_plants !== false;
  const showRevisions = config.show_revisions !== false;
  const showFooter = config.show_footer !== false;

  return `
    <div class="nk-card">
      ${
        showHeader
          ? `<header class="nk-header">
              <a class="nk-brand" href="${SITE_URL}" target="_blank" rel="noopener" aria-label="Nordic Nuclear Power on nordiskkarnkraft.se">
                ${LOGO}
                <span class="nk-brand-name">Nordic Nuclear Power</span>
              </a>
              <div class="nk-header-right">
                <span class="nk-country">${escapeHtml(data.country_label || "Sweden")}</span>
                <span class="nk-live"><span class="nk-live-dot"></span>Live</span>
              </div>
            </header>`
          : ""
      }
      <main class="nk-main">
        ${renderHero(data, ctx)}
        ${showOutages ? renderOutages(data, ctx) : ""}
        ${showReactors ? renderReactors(data, ctx) : ""}
        ${showPlants ? renderPlants(data, ctx) : ""}
        ${showRevisions ? renderRevisions(data, ctx) : ""}
      </main>
      ${showFooter ? renderFooter(data, ctx) : ""}
    </div>
  `;
}

class NordicNuclearPowerCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = {};
    this._lastSnapshot = undefined;
    this._lastLocale = "";
    this._lastTimeZone = undefined;
    this._showAllRevisions = false;
    this._onClick = this._handleClick.bind(this);
  }

  static getStubConfig() {
    return {};
  }

  static getConfigForm() {
    return {
      schema: [
        { name: "show_header", selector: { boolean: {} } },
        { name: "show_outages", selector: { boolean: {} } },
        { name: "show_reactors", selector: { boolean: {} } },
        { name: "show_plants", selector: { boolean: {} } },
        { name: "show_revisions", selector: { boolean: {} } },
        { name: "show_footer", selector: { boolean: {} } },
        { name: "max_revisions", selector: { number: { min: 1, max: 29, mode: "box" } } },
      ],
      computeLabel: (schema) => {
        const labels = {
          show_header: "Show header",
          show_outages: "Show outage panel",
          show_reactors: "Show reactor cards",
          show_plants: "Show plant cards",
          show_revisions: "Show revision calendar",
          show_footer: "Show footer",
          max_revisions: "Revisions shown before “Show all”",
        };
        return labels[schema.name];
      },
    };
  }

  setConfig(config) {
    if (config !== undefined && (config === null || typeof config !== "object" || Array.isArray(config))) {
      throw new Error("Invalid configuration");
    }
    this._config = { ...(config || {}) };
    this._lastSnapshot = undefined;
    this._lastLocale = "";
    this._lastTimeZone = undefined;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._update();
  }

  get hass() {
    return this._hass;
  }

  connectedCallback() {
    this.shadowRoot.addEventListener("click", this._onClick);
    this._render();
  }

  disconnectedCallback() {
    this.shadowRoot.removeEventListener("click", this._onClick);
  }

  getCardSize() {
    const sections = [
      this._config.show_outages !== false,
      this._config.show_reactors !== false,
      this._config.show_plants !== false,
      this._config.show_revisions !== false,
    ].filter(Boolean).length;
    return 10 + sections * 6;
  }

  getGridOptions() {
    return {
      columns: "full",
      min_columns: 6,
      rows: 24,
      min_rows: 6,
    };
  }

  _handleClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest('[data-action="toggle-revisions"]');
    if (!button) return;
    this._showAllRevisions = !this._showAllRevisions;
    this._render();
  }

  _update() {
    const snapshot = readSnapshot(this._hass, this._config);
    const locale = normalizeLocale(
      (this._hass && this._hass.locale && this._hass.locale.language) ||
        (this._hass && this._hass.language) ||
        "en"
    );
    const timeZone =
      (this._hass && this._hass.config && this._hass.config.time_zone) || undefined;
    if (
      snapshot === this._lastSnapshot &&
      locale === this._lastLocale &&
      timeZone === this._lastTimeZone
    ) {
      return;
    }
    this._lastSnapshot = snapshot;
    this._lastLocale = locale;
    this._lastTimeZone = timeZone;
    this._render();
  }

  _render() {
    if (!this.shadowRoot) return;
    const style = `<style>${STYLES}</style>`;
    if (!this._hass) {
      this.shadowRoot.innerHTML = `${style}${renderLoading(
        "Nordic Nuclear Power",
        "Waiting for Home Assistant data…"
      )}`;
      return;
    }
    const snapshot = readSnapshot(this._hass, this._config);
    if (!snapshot) {
      this.shadowRoot.innerHTML = `${style}${renderLoading(
        "Nordic Nuclear Power",
        'No data yet. Install the <a href="/config/integrations" target="_top">Nordic Nuclear Power integration</a> and add it under Devices &amp; services, then reload this dashboard.',
        true
      )}`;
      return;
    }
    const locale = normalizeLocale(
      (this._hass.locale && this._hass.locale.language) ||
        this._hass.language ||
        "en"
    );
    const timeZone =
      (this._hass.config && this._hass.config.time_zone) || undefined;
    const ctx = {
      locale,
      timeZone,
      config: this._config,
      showAllRevisions: this._showAllRevisions,
      maxRevisions: this._config.max_revisions,
    };
    this.shadowRoot.innerHTML = `${style}${renderCard(snapshot, ctx)}`;
  }
}

if (!customElements.get("nordic-nuclear-power-card")) {
  customElements.define("nordic-nuclear-power-card", NordicNuclearPowerCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === "nordic-nuclear-power-card")) {
  window.customCards.push({
    type: "nordic-nuclear-power-card",
    name: "Nordic Nuclear Power",
    description:
      "Live dashboard for Sweden's nuclear reactors: output, utilization, outages, plants and planned revisions. No iframe.",
    preview: true,
    documentationURL: "https://github.com/your-github-username/ha-nordic-nuclear-power",
  });
}

console.info(
  `%c NORDIC-NUCLEAR-POWER-CARD %c v${CARD_VERSION} `,
  "color:#09090b;background:#22d3ee;font-weight:700;border-radius:3px 0 0 3px;",
  "color:#22d3ee;background:#18181b;font-weight:700;border-radius:0 3px 3px 0;"
);
