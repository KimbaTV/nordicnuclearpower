/**
 * Swedish Hydropower – custom Lovelace card.
 *
 * Data is provided by the companion Home Assistant integration
 * `nordisk_karnkraft` (Swedish Power). The integration registers this module
 * globally via `add_extra_js_url`, so no manual Lovelace resource is required.
 */

const CARD_VERSION = "1.0.0";
const HYDRO_URL = "https://app.kilowattlas.com/sv/elproduktion/sverige/vattenkraft";
const HYDRO_SOURCE_URL = "https://app.kilowattlas.com/sv/elproduktion";
const SMHI_URL = "https://www.smhi.se/data/sjoar-och-vattendrag/vattenforing";
const DEFAULT_MAX_PLANTS = 12;

const ZONE_COLORS = {
  SE1: "#38bdf8",
  SE2: "#22d3ee",
  SE3: "#2dd4bf",
  SE4: "#a78bfa",
};

const ICONS = {
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>`,
  zap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4.09 12.69A1 1 0 0 0 4.86 14H9l-1 8 8.91-10.69A1 1 0 0 0 16.14 10H12l1-8Z"/></svg>`,
  waves: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 7c2.5 0 2.5-1.5 5-1.5S9.5 7 12 7s2.5-1.5 5-1.5S19.5 7 22 7M2 12c2.5 0 2.5-1.5 5-1.5S9.5 12 12 12s2.5-1.5 5-1.5S19.5 12 22 12M2 17c2.5 0 2.5-1.5 5-1.5S9.5 17 12 17s2.5-1.5 5-1.5S19.5 17 22 17"/></svg>`,
  factory: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21V9l6 3V9l6 3V9l6 3v9H3Z"/><path d="M7 21v-4h3v4M14 21v-4h3v4M5 6V3h3v3"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  external: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.3 2.3 4.7-5.1"/></svg>`,
};

const LOGO = `<svg class="nh-logo" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="1" y="1" width="46" height="46" rx="14" fill="#102229"/><rect x="1" y="1" width="46" height="46" rx="14" stroke="#22D3EE" stroke-opacity=".3"/><path d="M24 8.5c-4.6 6.4-8.3 10.9-8.3 16a8.3 8.3 0 0 0 16.6 0c0-5.1-3.7-9.6-8.3-16Z" fill="#22D3EE"/><path d="M10 35c2.3 0 2.3-1.6 4.6-1.6s2.3 1.6 4.6 1.6 2.3-1.6 4.6-1.6 2.3 1.6 4.6 1.6 2.3-1.6 4.6-1.6 2.3 1.6 4.6 1.6" stroke="#67E8F9" stroke-width="1.8" stroke-linecap="round" opacity=".75"/><circle cx="35.25" cy="9" r="1.6" fill="#34D399"/></svg>`;

const STYLES = `
:host {
  display: block;
  --nh-bg: #09090b;
  --nh-panel: rgba(24, 24, 27, 0.82);
  --nh-border: #27272a;
  --nh-border-soft: rgba(63, 63, 70, 0.65);
  --nh-text: #f4f4f5;
  --nh-muted: #a1a1aa;
  --nh-dim: #71717a;
  --nh-cyan: #22d3ee;
  --nh-cyan-soft: #67e8f9;
  --nh-blue: #38bdf8;
  --nh-mono: ui-monospace, "SFMono-Regular", "Cascadia Code", Menlo, Consolas, monospace;
  --nh-sans: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --nh-display: "Montserrat", "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
*, *::before, *::after { box-sizing: border-box; }
a { color: inherit; text-decoration: none; }
button { font: inherit; }
.nh-card {
  position: relative;
  overflow: hidden;
  color: var(--nh-text);
  background:
    radial-gradient(1000px 360px at 12% -8%, rgba(56, 189, 248, 0.12), transparent 62%),
    radial-gradient(700px 300px at 95% 0%, rgba(45, 212, 191, 0.07), transparent 60%),
    var(--nh-bg);
  border: 1px solid var(--nh-border);
  border-radius: 18px;
  font-family: var(--nh-sans);
  font-size: 14px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
.nh-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 66px;
  padding: 12px 24px;
  border-bottom: 1px solid var(--nh-border);
  background: rgba(9, 9, 11, 0.78);
  backdrop-filter: blur(10px);
}
.nh-brand { display: inline-flex; align-items: center; gap: 10px; min-width: 0; }
.nh-logo { width: 34px; height: 34px; flex: none; }
.nh-brand-name {
  font-family: var(--nh-display);
  font-size: 16px;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.nh-header-right { display: flex; align-items: center; gap: 10px; flex: none; }
.nh-country {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 13px;
  border: 1px solid var(--nh-border);
  border-radius: 9px;
  background: rgba(24, 24, 27, 0.9);
  color: #a5f3fc;
  font-family: var(--nh-display);
  font-size: 12px;
  font-weight: 700;
}
.nh-live {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #86efac;
  font-family: var(--nh-mono);
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.nh-live-dot {
  width: 7px; height: 7px; border-radius: 999px; background: #34d399;
  box-shadow: 0 0 0 4px rgba(52, 211, 153, 0.12);
}
.nh-main { padding: 26px 24px 8px; }
.nh-hero { padding-bottom: 26px; }
.nh-hero-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; }
.nh-eyebrow {
  margin: 0 0 8px;
  color: var(--nh-cyan-soft);
  font-family: var(--nh-display);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.nh-hero h1 {
  margin: 0;
  color: #fff;
  font-family: var(--nh-display);
  font-size: clamp(1.45rem, 2.7vw, 2.15rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 1.08;
}
.nh-total { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 12px; margin-top: 14px; }
.nh-total-num {
  color: var(--nh-cyan);
  font-family: var(--nh-mono);
  font-size: clamp(2.8rem, 7vw, 5rem);
  font-weight: 800;
  letter-spacing: -0.075em;
  line-height: 0.92;
  text-shadow: 0 0 26px rgba(34, 211, 238, 0.22);
  font-variant-numeric: tabular-nums;
}
.nh-total-unit { color: #a1a1aa; font-family: var(--nh-mono); font-size: 1.3rem; font-weight: 700; }
.nh-total-cap { color: var(--nh-dim); font-family: var(--nh-mono); font-size: 0.82rem; white-space: nowrap; }
.nh-util { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; margin-top: 10px; color: var(--nh-muted); font-size: 13px; }
.nh-util strong { color: #e4e4e7; font-family: var(--nh-mono); font-size: 14px; }
.nh-updated {
  flex: none;
  min-width: 178px;
  padding: 11px 13px;
  border: 1px solid var(--nh-border);
  border-radius: 12px;
  background: rgba(24, 24, 27, 0.62);
  color: var(--nh-dim);
  font-family: var(--nh-mono);
  font-size: 10px;
  line-height: 1.55;
  text-align: right;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.nh-updated time { display: block; color: #d4d4d8; font-size: 11px; letter-spacing: 0; text-transform: none; }
.nh-bar {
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
.nh-seg { position: relative; flex: 1 1 0; min-width: 3px; overflow: hidden; border-radius: 999px; background: #27272a; }
.nh-seg-fill { height: 100%; border-radius: 999px; transition: width 0.8s cubic-bezier(0.33, 1, 0.68, 1); }
.nh-summary { max-width: 800px; margin: 0; color: #d4d4d8; font-size: 14px; line-height: 1.6; }
.nh-summary strong { color: #67e8f9; font-family: var(--nh-mono); font-weight: 700; }
.nh-alert {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding: 6px 10px;
  border: 1px solid rgba(56, 189, 248, 0.22);
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.07);
  color: #7dd3fc;
  font-size: 12px;
  font-weight: 600;
}
.nh-alert-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--nh-blue); }
.nh-section { margin-top: 26px; }
.nh-section-head { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.nh-section-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; flex: none;
  border: 1px solid rgba(34, 211, 238, 0.18);
  border-radius: 8px;
  background: rgba(34, 211, 238, 0.07);
  color: var(--nh-cyan);
}
.nh-section-icon svg { width: 15px; height: 15px; }
.nh-section-head h2 {
  margin: 0;
  color: #e4e4e7;
  font-family: var(--nh-display);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.13em;
  text-transform: uppercase;
}
.nh-section-line { flex: 1; height: 1px; background: linear-gradient(90deg, var(--nh-border), transparent); }
.nh-panel {
  padding: 20px;
  border: 1px solid var(--nh-border);
  border-radius: 14px;
  background: var(--nh-panel);
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.16);
}
.nh-grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 292px), 1fr)); }
.nh-zone, .nh-plant {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 19px;
  overflow: hidden;
  border: 1px solid var(--nh-border);
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(24, 24, 27, 0.92), rgba(24, 24, 27, 0.70));
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.18);
  transition: border-color 0.2s ease, background 0.2s ease;
}
.nh-zone:hover, .nh-plant:hover { border-color: #3f3f46; background: linear-gradient(180deg, rgba(24, 24, 27, 0.98), rgba(24, 24, 27, 0.78)); }
.nh-zone::before, .nh-plant::before {
  content: "";
  position: absolute;
  top: -1px; left: 22px; right: 22px; height: 1px;
  background: linear-gradient(90deg, transparent, var(--zc, var(--nh-cyan)), transparent);
  opacity: 0.85;
}
.nh-zone-head, .nh-plant-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 17px; }
.nh-zone-name, .nh-plant-name { margin: 0; color: #fff; font-family: var(--nh-display); font-size: 17px; font-weight: 800; line-height: 1.15; letter-spacing: -0.015em; }
.nh-plant-name { font-size: 15px; }
.nh-zone-name:hover, .nh-plant-name:hover { color: var(--nh-cyan-soft); }
.nh-location { display: flex; align-items: center; gap: 4px; margin-top: 5px; color: var(--nh-muted); font-size: 11.5px; }
.nh-location svg { width: 12px; height: 12px; flex: none; }
.nh-zone-tag {
  display: inline-flex; align-items: center; flex: none;
  padding: 5px 9px;
  border: 1px solid color-mix(in srgb, var(--zc, #22d3ee) 35%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--zc, #22d3ee) 12%, transparent);
  color: var(--zc, #67e8f9);
  font-family: var(--nh-display);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}
.nh-pill {
  display: inline-flex; align-items: center; gap: 6px; flex: none;
  padding: 5px 9px;
  border: 1px solid color-mix(in srgb, var(--zc, #22d3ee) 35%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--zc, #22d3ee) 12%, transparent);
  color: var(--zc, #67e8f9);
  font-family: var(--nh-display);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}
.nh-pill-dot { width: 6px; height: 6px; flex: none; border-radius: 999px; background: var(--zc, #22d3ee); }
.nh-zone-main, .nh-plant-main { display: flex; align-items: center; gap: 17px; margin-bottom: 17px; }
.nh-ring { position: relative; width: 74px; height: 74px; flex: none; }
.nh-ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.nh-ring-track { fill: none; stroke: #27272a; stroke-width: 6; }
.nh-ring-val { fill: none; stroke: var(--zc, #22d3ee); stroke-width: 6; stroke-linecap: round; transition: stroke-dashoffset 0.8s cubic-bezier(0.33, 1, 0.68, 1); }
.nh-ring-label {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  color: #f4f4f5; font-family: var(--nh-mono); font-size: 13px; font-weight: 800;
}
.nh-zone-power, .nh-plant-power { min-width: 0; }
.nh-power {
  color: var(--zc, var(--nh-cyan));
  font-family: var(--nh-mono);
  font-size: clamp(1.9rem, 3vw, 2.25rem);
  font-weight: 800;
  letter-spacing: -0.055em;
  line-height: 0.95;
  font-variant-numeric: tabular-nums;
}
.nh-plant .nh-power { font-size: clamp(1.7rem, 2.6vw, 2rem); }
.nh-power-cap { margin-top: 6px; color: var(--nh-muted); font-family: var(--nh-mono); font-size: 11px; }
.nh-details { display: grid; gap: 8px; margin: 0; padding-top: 14px; border-top: 1px solid var(--nh-border); }
.nh-detail { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.nh-detail dt { flex: none; color: var(--nh-muted); font-size: 11.5px; }
.nh-detail dd { margin: 0; color: #e4e4e7; font-size: 11.5px; font-weight: 600; text-align: right; }
.nh-rivers { display: grid; gap: 0; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); }
.nh-river-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 13px 16px; border-top: 1px solid var(--nh-border); }
.nh-river-row:nth-child(-n+2) { border-top: 0; }
.nh-river-main { min-width: 0; }
.nh-river-name { display: block; color: #f4f4f5; font-family: var(--nh-display); font-size: 13px; font-weight: 700; }
.nh-river-station { display: block; margin-top: 2px; color: var(--nh-muted); font-size: 11px; }
.nh-river-flow { flex: none; text-align: right; }
.nh-river-flow strong { display: block; color: var(--nh-cyan); font-family: var(--nh-mono); font-size: 18px; font-weight: 800; letter-spacing: -0.04em; font-variant-numeric: tabular-nums; }
.nh-river-flow span { color: var(--nh-dim); font-family: var(--nh-mono); font-size: 10px; }
.nh-note { margin: 13px 0 0; color: var(--nh-dim); font-size: 11.5px; line-height: 1.55; }
.nh-footer {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px;
  margin-top: 26px; padding: 17px 24px;
  border-top: 1px solid var(--nh-border);
  background: rgba(9, 9, 11, 0.55);
  color: var(--nh-dim);
  font-size: 10.5px;
}
.nh-footer strong { display: block; margin-bottom: 2px; color: #d4d4d8; font-family: var(--nh-display); font-size: 11.5px; }
.nh-footer a { color: #a1a1aa; text-decoration: underline; text-decoration-color: #52525b; text-underline-offset: 2px; }
.nh-footer a:hover { color: var(--nh-cyan-soft); }
.nh-footer-meta { display: inline-flex; align-items: center; gap: 7px; font-family: var(--nh-mono); white-space: nowrap; }
.nh-loading { display: flex; align-items: center; gap: 12px; padding: 26px 24px; color: var(--nh-muted); }
.nh-loading svg { width: 28px; height: 28px; flex: none; }
.nh-loading strong { display: block; color: #f4f4f5; font-family: var(--nh-display); font-size: 14px; }
.nh-loading span { display: block; margin-top: 2px; font-size: 12px; }
.nh-loading a { color: var(--nh-cyan-soft); text-decoration: underline; text-underline-offset: 2px; }
@media (max-width: 760px) {
  .nh-header { padding: 11px 16px; }
  .nh-main { padding: 20px 16px 6px; }
  .nh-footer { padding: 15px 16px; }
  .nh-hero-top { flex-direction: column; gap: 13px; }
  .nh-updated { min-width: 0; text-align: left; }
  .nh-zone-head, .nh-plant-head { flex-direction: column; gap: 9px; }
  .nh-zone-main, .nh-plant-main { gap: 13px; }
  .nh-river-row:nth-child(-n+2) { border-top: 1px solid var(--nh-border); }
  .nh-river-row:first-child { border-top: 0; }
}
@media (max-width: 460px) {
  .nh-brand-name { font-size: 14px; }
  .nh-country { display: none; }
  .nh-total-num { font-size: 3.2rem; }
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

function zoneColor(code) {
  return ZONE_COLORS[code] || "#22d3ee";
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
  if (!Number.isFinite(number)) return "—";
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

function readSnapshot(hass, config) {
  if (!hass || !hass.states) return null;
  const states = hass.states;
  let overview = null;
  if (config && config.entity && states[config.entity]) {
    overview = states[config.entity];
  }
  if (!overview) {
    overview = Object.values(states).find(
      (state) => state && state.attributes && state.attributes.nk_role === "hydro_overview"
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
  if (!snapshot || (!Array.isArray(snapshot.zones) && !Array.isArray(snapshot.plants))) {
    return null;
  }
  return snapshot;
}

function renderLoading(title, message) {
  return `
    <div class="nh-card">
      <div class="nh-header">
        <div class="nh-brand">${LOGO}<span class="nh-brand-name">Swedish Hydropower</span></div>
        <div class="nh-header-right"><span class="nh-country">Sweden</span></div>
      </div>
      <div class="nh-loading">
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
  const zones = Array.isArray(data.zones) ? data.zones : [];
  const total = formatNumber(data.total_power, ctx.locale);
  const capacity = formatNumber(data.total_capacity, ctx.locale);
  const utilization = clamp(Math.round(Number(data.utilization) || 0), 0, 100);
  const plantCount = Number(data.plant_count) || 0;

  const segments = zones
    .map((zone) => {
      const maxPower = Number(zone.capacity) || 0;
      const percent = clamp(Math.round(Number(zone.utilization) || 0), 0, 100);
      const color = zoneColor(zone.code);
      return `<div class="nh-seg" style="flex:${maxPower} 1 0" title="${escapeAttr(zone.code)} ${escapeAttr(zone.label || "")}: ${formatNumber(zone.power, ctx.locale)} / ${formatNumber(maxPower, ctx.locale)} MW (${percent}%)"><div class="nh-seg-fill" style="width:${percent}%;background:${color};box-shadow:0 0 10px ${color}55"></div></div>`;
    })
    .join("");

  const plantSentence = plantCount > 0
    ? ` The model covers <strong>${formatNumber(plantCount, ctx.locale)}</strong> plants across Sweden's four bidding zones.`
    : "";
  const summary = `Sweden's hydropower plants are producing <strong>${total} MW</strong> right now, <strong>${utilization}%</strong> of the total capacity of ${capacity} MW.${plantSentence}`;

  return `
    <section class="nh-hero">
      <p class="nh-eyebrow">Live · ${escapeHtml(data.country_label || "Sweden")} · Hydropower</p>
      <div class="nh-hero-top">
        <div>
          <h1>Swedish hydropower right now</h1>
          <div class="nh-total">
            <span class="nh-total-num">${total}</span>
            <span class="nh-total-unit">MW</span>
            <span class="nh-total-cap">/ ${capacity} MW</span>
          </div>
          <div class="nh-util"><strong>${utilization}%</strong><span>total utilization</span></div>
        </div>
        <div class="nh-updated">
          Last updated
          <time datetime="${escapeAttr(data.updated_at || "")}">${escapeHtml(formatDateTime(data.updated_at, ctx.locale, ctx.timeZone))}</time>
        </div>
      </div>
      <div class="nh-bar" role="img" aria-label="Hydropower output by bidding zone">${segments}</div>
      <p class="nh-summary">${summary}</p>
      <div class="nh-alert"><span class="nh-alert-dot"></span>National total from ENTSO-E · zone and plant figures are model estimates</div>
    </section>
  `;
}

function renderZones(data, ctx) {
  const zones = Array.isArray(data.zones) ? data.zones : [];
  if (zones.length === 0) return "";
  const totalPower = Number(data.total_power) || 0;

  const cards = zones
    .map((zone) => {
      const color = zoneColor(zone.code);
      const utilization = clamp(Math.round(Number(zone.utilization) || 0), 0, 100);
      const power = formatNumber(zone.power, ctx.locale);
      const capacity = formatNumber(zone.capacity, ctx.locale);
      const share = totalPower > 0 ? (Number(zone.power) / totalPower) * 100 : null;
      const radius = 28;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference * (1 - utilization / 100);
      const plants = Number(zone.plant_count) || 0;
      const href = zone.url || HYDRO_SOURCE_URL;
      return `
        <article class="nh-zone" style="--zc:${color}">
          <div class="nh-zone-head">
            <div>
              <h3 class="nh-zone-name"><a href="${escapeAttr(href)}" target="_blank" rel="noopener">${escapeHtml(zone.code || "Zone")}</a></h3>
              <div class="nh-location">${ICONS.pin}<span>${escapeHtml(zone.label || "Bidding zone")}</span></div>
            </div>
            <span class="nh-pill"><span class="nh-pill-dot"></span>${utilization}% utilized</span>
          </div>
          <div class="nh-zone-main">
            <div class="nh-ring" role="img" aria-label="${escapeAttr(zone.code)} utilization ${utilization}%">
              <svg viewBox="0 0 64 64" aria-hidden="true">
                <circle class="nh-ring-track" cx="32" cy="32" r="${radius}"></circle>
                <circle class="nh-ring-val" cx="32" cy="32" r="${radius}" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
              </svg>
              <span class="nh-ring-label">${utilization}%</span>
            </div>
            <div class="nh-zone-power">
              <div class="nh-power">${power}</div>
              <div class="nh-power-cap">/ ${capacity} MW</div>
            </div>
          </div>
          <dl class="nh-details">
            <div class="nh-detail"><dt>Share of hydropower</dt><dd>${share === null ? "—" : `${formatShare(share)}%`}</dd></div>
            <div class="nh-detail"><dt>Plants in zone</dt><dd>${plants ? formatNumber(plants, ctx.locale) : "—"}</dd></div>
            <div class="nh-detail"><dt>Zone</dt><dd>${escapeHtml(zone.code || "—")} · ${escapeHtml(zone.label || "—")}</dd></div>
          </dl>
        </article>
      `;
    })
    .join("");

  return `
    <section class="nh-section">
      <div class="nh-section-head">
        <span class="nh-section-icon">${ICONS.map}</span>
        <h2>Hydropower by bidding zone</h2>
        <div class="nh-section-line"></div>
      </div>
      <div class="nh-grid">${cards}</div>
    </section>
  `;
}

function renderPlants(data, ctx) {
  const plants = Array.isArray(data.plants) ? data.plants : [];
  if (plants.length === 0) return "";
  const limit = Math.max(1, Number(ctx.maxPlants) || DEFAULT_MAX_PLANTS);
  const visible = plants.slice(0, limit);

  const cards = visible
    .map((plant) => {
      const color = zoneColor(plant.zone);
      const utilizationValue = Number(plant.utilization);
      const hasUtilization = Number.isFinite(utilizationValue);
      const utilization = hasUtilization ? clamp(Math.round(utilizationValue), 0, 100) : 0;
      const power = formatNumber(plant.power, ctx.locale);
      const capacity = formatNumber(plant.capacity, ctx.locale);
      const radius = 28;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference * (1 - utilization / 100);
      const location = [plant.municipality, plant.county].filter(Boolean).join(" · ");
      const href = plant.url || HYDRO_SOURCE_URL;
      return `
        <article class="nh-plant" style="--zc:${color}">
          <div class="nh-plant-head">
            <div>
              <h3 class="nh-plant-name"><a href="${escapeAttr(href)}" target="_blank" rel="noopener">${escapeHtml(plant.name || "Hydropower plant")}</a></h3>
              <div class="nh-location">${ICONS.pin}<span>${escapeHtml(location || "Sweden")}</span></div>
            </div>
            <span class="nh-zone-tag">${escapeHtml(plant.zone || "SE")}</span>
          </div>
          <div class="nh-plant-main">
            <div class="nh-ring" role="img" aria-label="${escapeAttr(plant.name)} utilization ${hasUtilization ? `${utilization}%` : "unknown"}">
              <svg viewBox="0 0 64 64" aria-hidden="true">
                <circle class="nh-ring-track" cx="32" cy="32" r="${radius}"></circle>
                <circle class="nh-ring-val" cx="32" cy="32" r="${radius}" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
              </svg>
              <span class="nh-ring-label">${hasUtilization ? `${utilization}%` : "—"}</span>
            </div>
            <div class="nh-plant-power">
              <div class="nh-power">${power}</div>
              <div class="nh-power-cap">/ ${capacity} MW</div>
            </div>
          </div>
          <dl class="nh-details">
            <div class="nh-detail"><dt>Operator</dt><dd>${escapeHtml(plant.operator || "—")}</dd></div>
            <div class="nh-detail"><dt>River</dt><dd>${escapeHtml(plant.river || "—")}</dd></div>
            <div class="nh-detail"><dt>Zone</dt><dd>${escapeHtml(plant.zone || "—")}</dd></div>
            <div class="nh-detail"><dt>Commissioned</dt><dd>${plant.start_year ? escapeHtml(plant.start_year) : "—"}</dd></div>
          </dl>
        </article>
      `;
    })
    .join("");

  return `
    <section class="nh-section">
      <div class="nh-section-head">
        <span class="nh-section-icon">${ICONS.zap}</span>
        <h2>Largest hydropower plants right now</h2>
        <div class="nh-section-line"></div>
      </div>
      <div class="nh-grid">${cards}</div>
      <p class="nh-note">Per-plant output is a model estimate from Kilowattlas. National and zone totals come from ENTSO-E, and individual plant figures can differ from metered production.</p>
    </section>
  `;
}

function renderRivers(data, ctx) {
  const rivers = Array.isArray(data.rivers) ? data.rivers : [];
  if (rivers.length === 0) return "";

  const rows = rivers
    .map((river) => {
      const flow = formatNumber(river.flow, ctx.locale, 1);
      return `
        <div class="nh-river-row">
          <div class="nh-river-main">
            <span class="nh-river-name">${escapeHtml(river.river || "River")}</span>
            <span class="nh-river-station">${escapeHtml(river.station || "")}</span>
          </div>
          <div class="nh-river-flow">
            <strong>${flow}</strong>
            <span>${escapeHtml(river.unit || "m³/s")}</span>
          </div>
        </div>
      `;
    })
    .join("");

  return `
    <section class="nh-section">
      <div class="nh-section-head">
        <span class="nh-section-icon">${ICONS.waves}</span>
        <h2>Water flow in major rivers</h2>
        <div class="nh-section-line"></div>
      </div>
      <div class="nh-panel">
        <div class="nh-rivers">${rows}</div>
        <p class="nh-note">Real-time flow at SMHI monitoring stations, updated every 15 minutes. It shows hydrological conditions in the rivers, not hydropower output.</p>
      </div>
    </section>
  `;
}

function renderFooter(data, ctx) {
  return `
    <footer class="nh-footer">
      <div>
        <strong>Swedish Hydropower</strong>
        <span>Unofficial Home Assistant card · Data from <a href="${HYDRO_SOURCE_URL}" target="_blank" rel="noopener">Kilowattlas / ENTSO-E</a> and <a href="${SMHI_URL}" target="_blank" rel="noopener">SMHI</a> · Not affiliated with the sites</span>
      </div>
      <div class="nh-footer-meta"><span class="nh-live-dot"></span>Polled via Home Assistant</div>
    </footer>
  `;
}

function renderCard(data, ctx) {
  const config = ctx.config || {};
  const showHeader = config.show_header !== false;
  const showZones = config.show_zones !== false;
  const showPlants = config.show_plants !== false;
  const showRivers = config.show_rivers !== false;
  const showFooter = config.show_footer !== false;

  return `
    <div class="nh-card">
      ${
        showHeader
          ? `<header class="nh-header">
              <a class="nh-brand" href="${HYDRO_URL}" target="_blank" rel="noopener" aria-label="Swedish hydropower on Kilowattlas">
                ${LOGO}
                <span class="nh-brand-name">Swedish Hydropower</span>
              </a>
              <div class="nh-header-right">
                <span class="nh-country">${escapeHtml(data.country_label || "Sweden")}</span>
                <span class="nh-live"><span class="nh-live-dot"></span>Live</span>
              </div>
            </header>`
          : ""
      }
      <main class="nh-main">
        ${renderHero(data, ctx)}
        ${showZones ? renderZones(data, ctx) : ""}
        ${showPlants ? renderPlants(data, ctx) : ""}
        ${showRivers ? renderRivers(data, ctx) : ""}
      </main>
      ${showFooter ? renderFooter(data, ctx) : ""}
    </div>
  `;
}

class SwedishHydropowerCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = {};
    this._lastSnapshot = undefined;
    this._lastLocale = "";
    this._lastTimeZone = undefined;
  }

  static getStubConfig() {
    return {};
  }

  static getConfigForm() {
    return {
      schema: [
        { name: "show_header", selector: { boolean: {} } },
        { name: "show_zones", selector: { boolean: {} } },
        { name: "show_plants", selector: { boolean: {} } },
        { name: "show_rivers", selector: { boolean: {} } },
        { name: "show_footer", selector: { boolean: {} } },
        { name: "max_plants", selector: { number: { min: 1, max: 12, mode: "box" } } },
      ],
      computeLabel: (schema) => {
        const labels = {
          show_header: "Show header",
          show_zones: "Show bidding-zone cards",
          show_plants: "Show largest plant cards",
          show_rivers: "Show river-flow panel",
          show_footer: "Show footer",
          max_plants: "Plant cards to show",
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
    this._render();
  }

  getCardSize() {
    const sections = [
      this._config.show_zones !== false,
      this._config.show_plants !== false,
      this._config.show_rivers !== false,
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
        "Swedish Hydropower",
        "Waiting for Home Assistant data…"
      )}`;
      return;
    }
    const snapshot = readSnapshot(this._hass, this._config);
    if (!snapshot) {
      this.shadowRoot.innerHTML = `${style}${renderLoading(
        "Swedish Hydropower",
        'No data yet. Install the <a href="/config/integrations" target="_top">Swedish Power integration</a> and add it under Devices &amp; services, then reload this dashboard.'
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
      maxPlants: this._config.max_plants,
    };
    this.shadowRoot.innerHTML = `${style}${renderCard(snapshot, ctx)}`;
  }
}

if (!customElements.get("swedish-hydropower-card")) {
  customElements.define("swedish-hydropower-card", SwedishHydropowerCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === "swedish-hydropower-card")) {
  window.customCards.push({
    type: "swedish-hydropower-card",
    name: "Swedish Hydropower",
    description:
      "Live dashboard for Swedish hydropower: output by bidding zone, largest plants and river flow. No iframe.",
    preview: true,
    documentationURL: "https://github.com/KimbaTV/ha-nordic-nuclear-power",
  });
}

console.info(
  `%c SWEDISH-HYDROPOWER-CARD %c v${CARD_VERSION} `,
  "color:#09090b;background:#22d3ee;font-weight:700;border-radius:3px 0 0 3px;",
  "color:#22d3ee;background:#18181b;font-weight:700;border-radius:0 3px 3px 0;"
);
