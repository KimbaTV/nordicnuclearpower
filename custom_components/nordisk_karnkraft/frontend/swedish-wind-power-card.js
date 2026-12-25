/**
 * Swedish Wind Power – custom Lovelace card.
 *
 * Data is provided by the companion Home Assistant integration
 * `nordisk_karnkraft` (Swedish Power). The integration registers this module
 * globally via `add_extra_js_url`, so no manual Lovelace resource is required.
 */

const CARD_VERSION = "1.0.0";
const WIND_URL = "https://app.kilowattlas.com/sv/elproduktion/sverige/vindkraft";
const WIND_SOURCE_URL = "https://app.kilowattlas.com/sv/elproduktion";
const DEFAULT_MAX_PLANTS = 12;

const ZONE_COLORS = {
  SE1: "#38bdf8",
  SE2: "#22d3ee",
  SE3: "#2dd4bf",
  SE4: "#a78bfa",
};

const ICONS = {
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>`,
  wind: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/></svg>`,
  turbine: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 10.5V21M8.5 21h7"/><path d="M12 10.5c-.9-2.4-.8-5 0-7.5.8 2.5.9 5.1 0 7.5ZM12 10.5l5.9-3.4c-2-.7-4.4.1-5.9 3.4ZM12 10.5 6.1 7.1c2-.7 4.4.1 5.9 3.4Z"/><circle cx="12" cy="10.5" r="1.5" fill="currentColor" stroke="none"/></svg>`,
  gauge: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.6 17a8 8 0 1 1 14.8 0"/><path d="m12 14 4-4"/><circle cx="12" cy="14" r="1.1" fill="currentColor" stroke="none"/></svg>`,
  trend: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  external: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>`,
};

const LOGO = `<svg class="nw-logo" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="1" y="1" width="46" height="46" rx="14" fill="#0E1A2B"/><rect x="1" y="1" width="46" height="46" rx="14" stroke="#60A5FA" stroke-opacity=".35"/><g class="nw-blades"><path d="M24 20c-1.4-4.2-1.5-9 0-12.4 1.5 3.4 1.4 8.2 0 12.4Z" fill="#7DD3FC"/><path d="M24 20c-1.4-4.2-1.5-9 0-12.4 1.5 3.4 1.4 8.2 0 12.4Z" fill="#7DD3FC" transform="rotate(120 24 20)"/><path d="M24 20c-1.4-4.2-1.5-9 0-12.4 1.5 3.4 1.4 8.2 0 12.4Z" fill="#7DD3FC" transform="rotate(240 24 20)"/></g><circle cx="24" cy="20" r="2.7" fill="#E0F2FE"/><path d="M24 23v14M18 38h12" stroke="#7DD3FC" stroke-width="2.2" stroke-linecap="round"/><path d="M8 13h7M6 17h5M36 10h5" stroke="#93C5FD" stroke-width="1.5" stroke-linecap="round" opacity=".65"/><circle cx="36.5" cy="8.5" r="1.6" fill="#34D399"/></svg>`;

const STYLES = `
:host {
  display: block;
  --nw-bg: #09090b;
  --nw-panel: rgba(24, 24, 27, 0.82);
  --nw-border: #27272a;
  --nw-border-soft: rgba(63, 63, 70, 0.65);
  --nw-text: #f4f4f5;
  --nw-muted: #a1a1aa;
  --nw-dim: #71717a;
  --nw-sky: #7dd3fc;
  --nw-sky-soft: #bae6fd;
  --nw-blue: #60a5fa;
  --nw-indigo: #818cf8;
  --nw-mono: ui-monospace, "SFMono-Regular", "Cascadia Code", Menlo, Consolas, monospace;
  --nw-sans: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --nw-display: "Montserrat", "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
*, *::before, *::after { box-sizing: border-box; }
a { color: inherit; text-decoration: none; }
button { font: inherit; }
.nw-card {
  position: relative;
  overflow: hidden;
  color: var(--nw-text);
  background:
    radial-gradient(1000px 360px at 12% -8%, rgba(96, 165, 250, 0.13), transparent 62%),
    radial-gradient(760px 320px at 96% 2%, rgba(129, 140, 248, 0.09), transparent 62%),
    var(--nw-bg);
  border: 1px solid var(--nw-border);
  border-radius: 18px;
  font-family: var(--nw-sans);
  font-size: 14px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
.nw-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 66px;
  padding: 12px 24px;
  border-bottom: 1px solid var(--nw-border);
  background: rgba(9, 9, 11, 0.78);
  backdrop-filter: blur(10px);
}
.nw-brand { display: inline-flex; align-items: center; gap: 10px; min-width: 0; }
.nw-logo { width: 34px; height: 34px; flex: none; }
.nw-blades { transform-box: view-box; transform-origin: 24px 20px; animation: nw-spin 9s linear infinite; }
@keyframes nw-spin { to { transform: rotate(360deg); } }
.nw-brand-name {
  font-family: var(--nw-display);
  font-size: 16px;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.nw-header-right { display: flex; align-items: center; gap: 10px; flex: none; }
.nw-country {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 13px;
  border: 1px solid var(--nw-border);
  border-radius: 9px;
  background: rgba(24, 24, 27, 0.9);
  color: #bae6fd;
  font-family: var(--nw-display);
  font-size: 12px;
  font-weight: 700;
}
.nw-live {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #86efac;
  font-family: var(--nw-mono);
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.nw-live-dot {
  width: 7px; height: 7px; border-radius: 999px; background: #34d399;
  box-shadow: 0 0 0 4px rgba(52, 211, 153, 0.12);
}
.nw-main { padding: 26px 24px 8px; }
.nw-hero { padding-bottom: 26px; }
.nw-hero-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; }
.nw-eyebrow {
  margin: 0 0 8px;
  color: var(--nw-sky-soft);
  font-family: var(--nw-display);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.nw-hero h1 {
  margin: 0;
  color: #fff;
  font-family: var(--nw-display);
  font-size: clamp(1.45rem, 2.7vw, 2.15rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 1.08;
}
.nw-total { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 12px; margin-top: 14px; }
.nw-total-num {
  color: var(--nw-sky);
  font-family: var(--nw-mono);
  font-size: clamp(2.8rem, 7vw, 5rem);
  font-weight: 800;
  letter-spacing: -0.075em;
  line-height: 0.92;
  text-shadow: 0 0 26px rgba(96, 165, 250, 0.25);
  font-variant-numeric: tabular-nums;
}
.nw-total-unit { color: #a1a1aa; font-family: var(--nw-mono); font-size: 1.3rem; font-weight: 700; }
.nw-total-cap { color: var(--nw-dim); font-family: var(--nw-mono); font-size: 0.82rem; white-space: nowrap; }
.nw-util { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; margin-top: 10px; color: var(--nw-muted); font-size: 13px; }
.nw-util strong { color: #e4e4e7; font-family: var(--nw-mono); font-size: 14px; }
.nw-updated {
  flex: none;
  min-width: 178px;
  padding: 11px 13px;
  border: 1px solid var(--nw-border);
  border-radius: 12px;
  background: rgba(24, 24, 27, 0.62);
  color: var(--nw-dim);
  font-family: var(--nw-mono);
  font-size: 10px;
  line-height: 1.55;
  text-align: right;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.nw-updated time { display: block; color: #d4d4d8; font-size: 11px; letter-spacing: 0; text-transform: none; }
.nw-bar {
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
.nw-seg { position: relative; flex: 1 1 0; min-width: 3px; overflow: hidden; border-radius: 999px; background: #27272a; }
.nw-seg-fill { height: 100%; border-radius: 999px; transition: width 0.8s cubic-bezier(0.33, 1, 0.68, 1); }
.nw-summary { max-width: 800px; margin: 0; color: #d4d4d8; font-size: 14px; line-height: 1.6; }
.nw-summary strong { color: var(--nw-sky-soft); font-family: var(--nw-mono); font-weight: 700; }
.nw-alert {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding: 6px 10px;
  border: 1px solid rgba(96, 165, 250, 0.24);
  border-radius: 999px;
  background: rgba(96, 165, 250, 0.08);
  color: #bfdbfe;
  font-size: 12px;
  font-weight: 600;
}
.nw-alert-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--nw-blue); }
.nw-section { margin-top: 26px; }
.nw-section-head { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.nw-section-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; flex: none;
  border: 1px solid rgba(96, 165, 250, 0.2);
  border-radius: 8px;
  background: rgba(96, 165, 250, 0.08);
  color: var(--nw-sky);
}
.nw-section-icon svg { width: 15px; height: 15px; }
.nw-section-head h2 {
  margin: 0;
  color: #e4e4e7;
  font-family: var(--nw-display);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.13em;
  text-transform: uppercase;
}
.nw-section-line { flex: 1; height: 1px; background: linear-gradient(90deg, var(--nw-border), transparent); }
.nw-panel {
  padding: 20px;
  border: 1px solid var(--nw-border);
  border-radius: 14px;
  background: var(--nw-panel);
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.16);
}
.nw-grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 292px), 1fr)); }
.nw-zone, .nw-plant {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 19px;
  overflow: hidden;
  border: 1px solid var(--nw-border);
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(24, 24, 27, 0.92), rgba(24, 24, 27, 0.70));
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.18);
  transition: border-color 0.2s ease, background 0.2s ease;
}
.nw-zone:hover, .nw-plant:hover { border-color: #3f3f46; background: linear-gradient(180deg, rgba(24, 24, 27, 0.98), rgba(24, 24, 27, 0.78)); }
.nw-zone::before, .nw-plant::before {
  content: "";
  position: absolute;
  top: -1px; left: 22px; right: 22px; height: 1px;
  background: linear-gradient(90deg, transparent, var(--zc, var(--nw-sky)), transparent);
  opacity: 0.85;
}
.nw-zone-head, .nw-plant-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 17px; }
.nw-zone-name, .nw-plant-name { margin: 0; color: #fff; font-family: var(--nw-display); font-size: 17px; font-weight: 800; line-height: 1.15; letter-spacing: -0.015em; }
.nw-plant-name { font-size: 15px; }
.nw-zone-name:hover, .nw-plant-name:hover { color: var(--nw-sky-soft); }
.nw-location { display: flex; align-items: center; gap: 4px; margin-top: 5px; color: var(--nw-muted); font-size: 11.5px; }
.nw-location svg { width: 12px; height: 12px; flex: none; }
.nw-zone-tag {
  display: inline-flex; align-items: center; flex: none;
  padding: 5px 9px;
  border: 1px solid color-mix(in srgb, var(--zc, #7dd3fc) 35%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--zc, #7dd3fc) 12%, transparent);
  color: var(--zc, #bae6fd);
  font-family: var(--nw-display);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}
.nw-pill {
  display: inline-flex; align-items: center; gap: 6px; flex: none;
  padding: 5px 9px;
  border: 1px solid color-mix(in srgb, var(--zc, #7dd3fc) 35%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--zc, #7dd3fc) 12%, transparent);
  color: var(--zc, #bae6fd);
  font-family: var(--nw-display);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}
.nw-pill-dot { width: 6px; height: 6px; flex: none; border-radius: 999px; background: var(--zc, #7dd3fc); }
.nw-zone-main, .nw-plant-main { display: flex; align-items: center; gap: 17px; margin-bottom: 17px; }
.nw-ring { position: relative; width: 74px; height: 74px; flex: none; }
.nw-ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.nw-ring-track { fill: none; stroke: #27272a; stroke-width: 6; }
.nw-ring-val { fill: none; stroke: var(--zc, #7dd3fc); stroke-width: 6; stroke-linecap: round; transition: stroke-dashoffset 0.8s cubic-bezier(0.33, 1, 0.68, 1); }
.nw-ring-label {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  color: #f4f4f5; font-family: var(--nw-mono); font-size: 13px; font-weight: 800;
}
.nw-zone-power, .nw-plant-power { min-width: 0; }
.nw-power {
  color: var(--zc, var(--nw-sky));
  font-family: var(--nw-mono);
  font-size: clamp(1.9rem, 3vw, 2.25rem);
  font-weight: 800;
  letter-spacing: -0.055em;
  line-height: 0.95;
  font-variant-numeric: tabular-nums;
}
.nw-plant .nw-power { font-size: clamp(1.7rem, 2.6vw, 2rem); }
.nw-power-cap { margin-top: 6px; color: var(--nw-muted); font-family: var(--nw-mono); font-size: 11px; }
.nw-details { display: grid; gap: 8px; margin: 0; padding-top: 14px; border-top: 1px solid var(--nw-border); }
.nw-detail { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.nw-detail dt { flex: none; color: var(--nw-muted); font-size: 11.5px; }
.nw-detail dd { margin: 0; color: #e4e4e7; font-size: 11.5px; font-weight: 600; text-align: right; }
.nw-conditions { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr)); }
.nw-condition {
  min-width: 0;
  padding: 15px 16px;
  border: 1px solid var(--nw-border);
  border-radius: 12px;
  background: rgba(24, 24, 27, 0.58);
}
.nw-condition-top { display: flex; align-items: center; gap: 7px; color: var(--nw-muted); font-size: 11px; font-weight: 600; }
.nw-condition-top svg { width: 13px; height: 13px; color: var(--nw-sky); flex: none; }
.nw-condition-value { margin-top: 8px; color: #f4f4f5; font-family: var(--nw-mono); font-size: 23px; font-weight: 800; letter-spacing: -0.05em; line-height: 1; font-variant-numeric: tabular-nums; }
.nw-condition-value small { margin-left: 3px; color: var(--nw-muted); font-size: 11px; font-weight: 600; letter-spacing: 0; }
.nw-condition-sub { margin-top: 7px; color: var(--nw-dim); font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nw-note { margin: 13px 0 0; color: var(--nw-dim); font-size: 11.5px; line-height: 1.55; }
.nw-footer {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px;
  margin-top: 26px; padding: 17px 24px;
  border-top: 1px solid var(--nw-border);
  background: rgba(9, 9, 11, 0.55);
  color: var(--nw-dim);
  font-size: 10.5px;
}
.nw-footer strong { display: block; margin-bottom: 2px; color: #d4d4d8; font-family: var(--nw-display); font-size: 11.5px; }
.nw-footer a { color: #a1a1aa; text-decoration: underline; text-decoration-color: #52525b; text-underline-offset: 2px; }
.nw-footer a:hover { color: var(--nw-sky-soft); }
.nw-footer-meta { display: inline-flex; align-items: center; gap: 7px; font-family: var(--nw-mono); white-space: nowrap; }
.nw-loading { display: flex; align-items: center; gap: 12px; padding: 26px 24px; color: var(--nw-muted); }
.nw-loading svg { width: 28px; height: 28px; flex: none; }
.nw-loading strong { display: block; color: #f4f4f5; font-family: var(--nw-display); font-size: 14px; }
.nw-loading span { display: block; margin-top: 2px; font-size: 12px; }
.nw-loading a { color: var(--nw-sky-soft); text-decoration: underline; text-underline-offset: 2px; }
@media (max-width: 760px) {
  .nw-header { padding: 11px 16px; }
  .nw-main { padding: 20px 16px 6px; }
  .nw-footer { padding: 15px 16px; }
  .nw-hero-top { flex-direction: column; gap: 13px; }
  .nw-updated { min-width: 0; text-align: left; }
  .nw-zone-head, .nw-plant-head { flex-direction: column; gap: 9px; }
  .nw-zone-main, .nw-plant-main { gap: 13px; }
}
@media (max-width: 460px) {
  .nw-brand-name { font-size: 14px; }
  .nw-country { display: none; }
  .nw-total-num { font-size: 3.2rem; }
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

function finiteNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function zoneColor(code) {
  return ZONE_COLORS[code] || "#7dd3fc";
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
  const number = finiteNumber(value);
  if (number === null) return "—";
  try {
    return new Intl.NumberFormat(locale, { maximumFractionDigits }).format(number);
  } catch {
    return String(Math.round(number));
  }
}

function formatShare(value) {
  const number = finiteNumber(value);
  if (number === null) return "—";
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
      (state) => state && state.attributes && state.attributes.nk_role === "wind_overview"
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
    <div class="nw-card">
      <div class="nw-header">
        <div class="nw-brand">${LOGO}<span class="nw-brand-name">Swedish Wind Power</span></div>
        <div class="nw-header-right"><span class="nw-country">Sweden</span></div>
      </div>
      <div class="nw-loading">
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
  const utilization = clamp(Math.round(finiteNumber(data.utilization) || 0), 0, 100);
  const plantCount = finiteNumber(data.plant_count) || 0;

  const segments = zones
    .map((zone) => {
      const maxPower = finiteNumber(zone.capacity) || 0;
      const percent = clamp(Math.round(finiteNumber(zone.utilization) || 0), 0, 100);
      const color = zoneColor(zone.code);
      return `<div class="nw-seg" style="flex:${maxPower} 1 0" title="${escapeAttr(zone.code)} ${escapeAttr(zone.label || "")}: ${formatNumber(zone.power, ctx.locale)} / ${formatNumber(maxPower, ctx.locale)} MW (${percent}%)"><div class="nw-seg-fill" style="width:${percent}%;background:${color};box-shadow:0 0 10px ${color}55"></div></div>`;
    })
    .join("");

  const farmSentence = plantCount > 0
    ? ` The four bidding zones cover <strong>${formatNumber(plantCount, ctx.locale)}</strong> wind farms.`
    : "";
  const summary = `Sweden's wind farms are producing <strong>${total} MW</strong> right now, <strong>${utilization}%</strong> of the total capacity of ${capacity} MW.${farmSentence}`;

  return `
    <section class="nw-hero">
      <p class="nw-eyebrow">Live · ${escapeHtml(data.country_label || "Sweden")} · Wind power</p>
      <div class="nw-hero-top">
        <div>
          <h1>Swedish wind power right now</h1>
          <div class="nw-total">
            <span class="nw-total-num">${total}</span>
            <span class="nw-total-unit">MW</span>
            <span class="nw-total-cap">/ ${capacity} MW</span>
          </div>
          <div class="nw-util"><strong>${utilization}%</strong><span>of installed capacity</span></div>
        </div>
        <div class="nw-updated">
          Last updated
          <time datetime="${escapeAttr(data.updated_at || "")}">${escapeHtml(formatDateTime(data.updated_at, ctx.locale, ctx.timeZone))}</time>
        </div>
      </div>
      <div class="nw-bar" role="img" aria-label="Wind power output by bidding zone">${segments}</div>
      <p class="nw-summary">${summary}</p>
      <div class="nw-alert"><span class="nw-alert-dot"></span>National total from ENTSO-E · zone and farm figures are model estimates</div>
    </section>
  `;
}

function renderZones(data, ctx) {
  const zones = Array.isArray(data.zones) ? data.zones : [];
  if (zones.length === 0) return "";
  const totalPower = finiteNumber(data.total_power) || 0;

  const cards = zones
    .map((zone) => {
      const color = zoneColor(zone.code);
      const utilization = clamp(Math.round(finiteNumber(zone.utilization) || 0), 0, 100);
      const power = formatNumber(zone.power, ctx.locale);
      const capacity = formatNumber(zone.capacity, ctx.locale);
      const share = totalPower > 0 ? (Number(zone.power) / totalPower) * 100 : null;
      const radius = 28;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference * (1 - utilization / 100);
      const farms = finiteNumber(zone.plant_count) || 0;
      const href = zone.url || WIND_SOURCE_URL;
      return `
        <article class="nw-zone" style="--zc:${color}">
          <div class="nw-zone-head">
            <div>
              <h3 class="nw-zone-name"><a href="${escapeAttr(href)}" target="_blank" rel="noopener">${escapeHtml(zone.code || "Zone")}</a></h3>
              <div class="nw-location">${ICONS.pin}<span>${escapeHtml(zone.label || "Bidding zone")}</span></div>
            </div>
            <span class="nw-pill"><span class="nw-pill-dot"></span>${utilization}% utilized</span>
          </div>
          <div class="nw-zone-main">
            <div class="nw-ring" role="img" aria-label="${escapeAttr(zone.code)} utilization ${utilization}%">
              <svg viewBox="0 0 64 64" aria-hidden="true">
                <circle class="nw-ring-track" cx="32" cy="32" r="${radius}"></circle>
                <circle class="nw-ring-val" cx="32" cy="32" r="${radius}" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
              </svg>
              <span class="nw-ring-label">${utilization}%</span>
            </div>
            <div class="nw-zone-power">
              <div class="nw-power">${power}</div>
              <div class="nw-power-cap">/ ${capacity} MW</div>
            </div>
          </div>
          <dl class="nw-details">
            <div class="nw-detail"><dt>Share of wind power</dt><dd>${share === null ? "—" : `${formatShare(share)}%`}</dd></div>
            <div class="nw-detail"><dt>Wind farms in zone</dt><dd>${farms ? formatNumber(farms, ctx.locale) : "—"}</dd></div>
            <div class="nw-detail"><dt>Zone</dt><dd>${escapeHtml(zone.code || "—")} · ${escapeHtml(zone.label || "—")}</dd></div>
          </dl>
        </article>
      `;
    })
    .join("");

  return `
    <section class="nw-section">
      <div class="nw-section-head">
        <span class="nw-section-icon">${ICONS.map}</span>
        <h2>Wind power by bidding zone</h2>
        <div class="nw-section-line"></div>
      </div>
      <div class="nw-grid">${cards}</div>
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
      const utilizationValue = finiteNumber(plant.utilization);
      const hasUtilization = utilizationValue !== null;
      const utilization = hasUtilization ? clamp(Math.round(utilizationValue), 0, 100) : 0;
      const power = formatNumber(plant.power, ctx.locale);
      const capacity = formatNumber(plant.capacity, ctx.locale);
      const windSpeedValue = finiteNumber(plant.wind_speed_ms);
      const windSpeed = windSpeedValue === null
        ? "—"
        : `${formatNumber(windSpeedValue, ctx.locale, 1)} m/s`;
      const radius = 28;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference * (1 - utilization / 100);
      const location = [plant.municipality, plant.county].filter(Boolean).join(" · ");
      const href = plant.url || WIND_SOURCE_URL;
      return `
        <article class="nw-plant" style="--zc:${color}">
          <div class="nw-plant-head">
            <div>
              <h3 class="nw-plant-name"><a href="${escapeAttr(href)}" target="_blank" rel="noopener">${escapeHtml(plant.name || "Wind farm")}</a></h3>
              <div class="nw-location">${ICONS.pin}<span>${escapeHtml(location || "Sweden")}</span></div>
            </div>
            <span class="nw-zone-tag">${escapeHtml(plant.zone || "SE")}</span>
          </div>
          <div class="nw-plant-main">
            <div class="nw-ring" role="img" aria-label="${escapeAttr(plant.name)} utilization ${hasUtilization ? `${utilization}%` : "unknown"}">
              <svg viewBox="0 0 64 64" aria-hidden="true">
                <circle class="nw-ring-track" cx="32" cy="32" r="${radius}"></circle>
                <circle class="nw-ring-val" cx="32" cy="32" r="${radius}" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
              </svg>
              <span class="nw-ring-label">${hasUtilization ? `${utilization}%` : "—"}</span>
            </div>
            <div class="nw-plant-power">
              <div class="nw-power">${power}</div>
              <div class="nw-power-cap">/ ${capacity} MW</div>
            </div>
          </div>
          <dl class="nw-details">
            <div class="nw-detail"><dt>Operator</dt><dd>${escapeHtml(plant.operator || "—")}</dd></div>
            <div class="nw-detail"><dt>Wind speed</dt><dd>${windSpeed}</dd></div>
            <div class="nw-detail"><dt>Capacity factor</dt><dd>${hasUtilization ? `${utilization}%` : "—"}</dd></div>
            <div class="nw-detail"><dt>Commissioned</dt><dd>${plant.start_year ? escapeHtml(plant.start_year) : "—"}</dd></div>
          </dl>
        </article>
      `;
    })
    .join("");

  return `
    <section class="nw-section">
      <div class="nw-section-head">
        <span class="nw-section-icon">${ICONS.turbine}</span>
        <h2>Largest wind farms right now</h2>
        <div class="nw-section-line"></div>
      </div>
      <div class="nw-grid">${cards}</div>
      <p class="nw-note">Per-farm output and wind speed are model estimates from Kilowattlas using ECMWF weather data. National and zone totals come from ENTSO-E, and individual farm figures can differ from metered production.</p>
    </section>
  `;
}

function deriveConditions(data) {
  const conditions = data.conditions && typeof data.conditions === "object"
    ? data.conditions
    : {};
  const plants = Array.isArray(data.plants) ? data.plants : [];
  const windRows = plants.filter((plant) => finiteNumber(plant.wind_speed_ms) !== null);
  const utilizationRows = plants.filter((plant) => finiteNumber(plant.utilization) !== null);

  let averageSpeed = finiteNumber(conditions.average_wind_speed_ms);
  if (averageSpeed === null && windRows.length > 0) {
    averageSpeed = windRows.reduce((sum, plant) => sum + Number(plant.wind_speed_ms), 0) / windRows.length;
  }

  let averageCapacityFactor = finiteNumber(conditions.average_capacity_factor);
  if (averageCapacityFactor === null && utilizationRows.length > 0) {
    averageCapacityFactor = utilizationRows.reduce((sum, plant) => sum + Number(plant.utilization), 0) / utilizationRows.length;
  }

  let strongest = conditions.strongest && typeof conditions.strongest === "object"
    ? conditions.strongest
    : null;
  let calmest = conditions.calmest && typeof conditions.calmest === "object"
    ? conditions.calmest
    : null;
  if ((!strongest || finiteNumber(strongest.wind_speed_ms) === null) && windRows.length > 0) {
    const plant = windRows.reduce((best, item) =>
      Number(item.wind_speed_ms) > Number(best.wind_speed_ms) ? item : best
    );
    strongest = { name: plant.name, zone: plant.zone, wind_speed_ms: plant.wind_speed_ms };
  }
  if ((!calmest || finiteNumber(calmest.wind_speed_ms) === null) && windRows.length > 0) {
    const plant = windRows.reduce((best, item) =>
      Number(item.wind_speed_ms) < Number(best.wind_speed_ms) ? item : best
    );
    calmest = { name: plant.name, zone: plant.zone, wind_speed_ms: plant.wind_speed_ms };
  }

  return {
    averageSpeed: finiteNumber(averageSpeed),
    averageCapacityFactor: finiteNumber(averageCapacityFactor),
    strongest,
    calmest,
  };
}

function renderConditions(data, ctx) {
  const conditions = deriveConditions(data);
  if (
    conditions.averageSpeed === null &&
    conditions.averageCapacityFactor === null &&
    !conditions.strongest &&
    !conditions.calmest
  ) {
    return "";
  }

  const speed = (value) => {
    const number = finiteNumber(value);
    return number === null ? "—" : formatNumber(number, ctx.locale, 1);
  };
  const percent = (value) => {
    const number = finiteNumber(value);
    return number === null ? "—" : formatNumber(number, ctx.locale, 1);
  };
  const plantLabel = (item) => {
    if (!item) return "No data";
    const name = item.name || "Wind farm";
    return item.zone ? `${name} · ${item.zone}` : name;
  };

  return `
    <section class="nw-section">
      <div class="nw-section-head">
        <span class="nw-section-icon">${ICONS.wind}</span>
        <h2>Wind conditions at major farms</h2>
        <div class="nw-section-line"></div>
      </div>
      <div class="nw-panel">
        <div class="nw-conditions">
          <div class="nw-condition">
            <div class="nw-condition-top">${ICONS.wind}<span>Average model wind</span></div>
            <div class="nw-condition-value">${speed(conditions.averageSpeed)}<small>m/s</small></div>
            <div class="nw-condition-sub">Across the tracked major wind farms</div>
          </div>
          <div class="nw-condition">
            <div class="nw-condition-top">${ICONS.trend}<span>Strongest wind</span></div>
            <div class="nw-condition-value">${speed(conditions.strongest && conditions.strongest.wind_speed_ms)}<small>m/s</small></div>
            <div class="nw-condition-sub">${escapeHtml(plantLabel(conditions.strongest))}</div>
          </div>
          <div class="nw-condition">
            <div class="nw-condition-top">${ICONS.gauge}<span>Calmest wind</span></div>
            <div class="nw-condition-value">${speed(conditions.calmest && conditions.calmest.wind_speed_ms)}<small>m/s</small></div>
            <div class="nw-condition-sub">${escapeHtml(plantLabel(conditions.calmest))}</div>
          </div>
          <div class="nw-condition">
            <div class="nw-condition-top">${ICONS.turbine}<span>Average capacity factor</span></div>
            <div class="nw-condition-value">${percent(conditions.averageCapacityFactor)}<small>%</small></div>
            <div class="nw-condition-sub">Output relative to installed capacity</div>
          </div>
        </div>
        <p class="nw-note">Wind speeds are ECMWF forecast values used by Kilowattlas to estimate production at each wind farm. They describe conditions at those farm locations, not a national weather observation.</p>
      </div>
    </section>
  `;
}

function renderFooter() {
  return `
    <footer class="nw-footer">
      <div>
        <strong>Swedish Wind Power</strong>
        <span>Unofficial Home Assistant card · Data from <a href="${WIND_SOURCE_URL}" target="_blank" rel="noopener">Kilowattlas / ENTSO-E</a> with ECMWF wind data · Not affiliated with the sites</span>
      </div>
      <div class="nw-footer-meta"><span class="nw-live-dot"></span>Polled via Home Assistant</div>
    </footer>
  `;
}

function renderCard(data, ctx) {
  const config = ctx.config || {};
  const showHeader = config.show_header !== false;
  const showZones = config.show_zones !== false;
  const showPlants = config.show_plants !== false;
  const showConditions = config.show_conditions !== false;
  const showFooter = config.show_footer !== false;

  return `
    <div class="nw-card">
      ${
        showHeader
          ? `<header class="nw-header">
              <a class="nw-brand" href="${WIND_URL}" target="_blank" rel="noopener" aria-label="Swedish wind power on Kilowattlas">
                ${LOGO}
                <span class="nw-brand-name">Swedish Wind Power</span>
              </a>
              <div class="nw-header-right">
                <span class="nw-country">${escapeHtml(data.country_label || "Sweden")}</span>
                <span class="nw-live"><span class="nw-live-dot"></span>Live</span>
              </div>
            </header>`
          : ""
      }
      <main class="nw-main">
        ${renderHero(data, ctx)}
        ${showZones ? renderZones(data, ctx) : ""}
        ${showPlants ? renderPlants(data, ctx) : ""}
        ${showConditions ? renderConditions(data, ctx) : ""}
      </main>
      ${showFooter ? renderFooter() : ""}
    </div>
  `;
}

class SwedishWindPowerCard extends HTMLElement {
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
        { name: "show_conditions", selector: { boolean: {} } },
        { name: "show_footer", selector: { boolean: {} } },
        { name: "max_plants", selector: { number: { min: 1, max: 12, mode: "box" } } },
      ],
      computeLabel: (schema) => {
        const labels = {
          show_header: "Show header",
          show_zones: "Show bidding-zone cards",
          show_plants: "Show largest wind farm cards",
          show_conditions: "Show wind-conditions panel",
          show_footer: "Show footer",
          max_plants: "Wind farm cards to show",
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
      this._config.show_conditions !== false,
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
        "Swedish Wind Power",
        "Waiting for Home Assistant data…"
      )}`;
      return;
    }
    const snapshot = readSnapshot(this._hass, this._config);
    if (!snapshot) {
      this.shadowRoot.innerHTML = `${style}${renderLoading(
        "Swedish Wind Power",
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

if (!customElements.get("swedish-wind-power-card")) {
  customElements.define("swedish-wind-power-card", SwedishWindPowerCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === "swedish-wind-power-card")) {
  window.customCards.push({
    type: "swedish-wind-power-card",
    name: "Swedish Wind Power",
    description:
      "Live dashboard for Swedish wind power: output by bidding zone, largest wind farms and model wind conditions. No iframe.",
    preview: true,
    documentationURL: "https://github.com/KimbaTV/ha-nordic-nuclear-power",
  });
}

console.info(
  `%c SWEDISH-WIND-POWER-CARD %c v${CARD_VERSION} `,
  "color:#09090b;background:#60a5fa;font-weight:700;border-radius:3px 0 0 3px;",
  "color:#60a5fa;background:#18181b;font-weight:700;border-radius:0 3px 3px 0;"
);
