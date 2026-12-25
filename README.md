# Swedish Power for Home Assistant

A custom Home Assistant integration with three Lovelace cards:

- **Nordic Nuclear Power** — live Swedish nuclear data from [nordiskkarnkraft.se](https://www.nordiskkarnkraft.se/en/se).
- **Swedish Hydropower** — live Swedish hydropower data from [Kilowattlas / ENTSO-E](https://app.kilowattlas.com/sv/elproduktion/sverige/vattenkraft) and river flow from [SMHI](https://www.smhi.se/data/sjoar-och-vattendrag/vattenforing).
- **Swedish Wind Power** — live Swedish wind power data from [Kilowattlas / ENTSO-E](https://app.kilowattlas.com/sv/elproduktion/sverige/vindkraft) with farm-level estimates based on ECMWF wind data.

All three cards are native Web Components rendered with HTML, CSS and SVG:

- **No iframe** and no external frontend dependencies, CDN or build step.
- **Automatic card registration** — the integration serves and globally loads all three cards; you only install and configure the integration.
- **No manual Lovelace resource** is required.
- **English UI** is the default; Swedish translations are included for Home Assistant entity/config UI.

## Repository layout

```text
custom_components/nordisk_karnkraft/        Home Assistant custom integration
  brand/icon.png                            Local brand icon (256 × 256 PNG)
  brand/icon@2x.png                         High-DPI brand icon (512 × 512 PNG)
  frontend/nordic-nuclear-power-card.js     Nuclear dashboard card
  frontend/swedish-hydropower-card.js       Hydropower dashboard card
  frontend/swedish-wind-power-card.js       Wind power dashboard card
  hydro_plants.json                         Top Swedish hydropower plants metadata
  wind_plants.json                          Top Swedish wind farms metadata
dashboards/nordic_nuclear_power.yaml        Example nuclear dashboard
dashboards/swedish_hydropower.yaml          Example hydropower dashboard
dashboards/swedish_wind_power.yaml          Example wind power dashboard
hacs.json                                   HACS metadata
```

## Install with HACS

1. In Home Assistant, open **HACS**.
2. Open the three-dot menu → **Custom repositories**.
3. Add the repository URL: `https://github.com/KimbaTV/ha-nordic-nuclear-power`.
4. Choose category **Integration** and click **Add**.
5. Find **Swedish Power** in HACS and click **Download**.
6. Restart Home Assistant.
7. Go to **Settings → Devices & services → Add integration** and search for **Swedish Power**.
8. Confirm **Sweden** and submit. The integration creates nuclear, hydropower and wind power devices and sensors immediately.

If you already installed an earlier version, updating the same repository and restarting Home Assistant keeps your existing config entry and adds the newer hydropower and wind power cards, devices and sensors.

The card modules are served at:

- `/nordisk_karnkraft/nordic-nuclear-power-card.js`
- `/nordisk_karnkraft/swedish-hydropower-card.js`
- `/nordisk_karnkraft/swedish-wind-power-card.js`

All three are loaded globally by the integration. You do **not** need to add a Lovelace resource manually.

## Add the dashboard cards

### Nuclear card

Open your dashboard → **Edit dashboard** → **Add card** → **Manual**, then paste:

```yaml
type: custom:nordic-nuclear-power-card
max_revisions: 6
```

### Hydropower card

```yaml
type: custom:swedish-hydropower-card
max_plants: 12
```

### Wind power card

```yaml
type: custom:swedish-wind-power-card
max_plants: 12
```

Alternatively, open **Raw configuration editor** and use the example views in [`dashboards/nordic_nuclear_power.yaml`](dashboards/nordic_nuclear_power.yaml), [`dashboards/swedish_hydropower.yaml`](dashboards/swedish_hydropower.yaml) and [`dashboards/swedish_wind_power.yaml`](dashboards/swedish_wind_power.yaml).

Each card finds its live snapshot automatically:

- Nuclear card: sensor attribute `nk_role: overview`
- Hydropower card: sensor attribute `nk_role: hydro_overview`
- Wind power card: sensor attribute `nk_role: wind_overview`

If needed, point a card at a specific entity with `entity: sensor.nordic_nuclear_power_live_snapshot`, `entity: sensor.swedish_hydropower_live_snapshot` or `entity: sensor.swedish_wind_power_live_snapshot`.

### Nuclear card options

| Option | Default | Description |
| --- | --- | --- |
| `entity` | auto-discovered | Overview sensor to read the snapshot from. |
| `show_header` | `true` | Show the card header. |
| `show_outages` | `true` | Show the outage/expected-return panel. |
| `show_reactors` | `true` | Show reactor cards. |
| `show_plants` | `true` | Show plant cards. |
| `show_revisions` | `true` | Show the planned revisions list. |
| `show_footer` | `true` | Show the card footer. |
| `max_revisions` | `6` | Number of revisions shown before **Show all**. |

### Hydropower card options

| Option | Default | Description |
| --- | --- | --- |
| `entity` | auto-discovered | Overview sensor to read the snapshot from. |
| `show_header` | `true` | Show the card header. |
| `show_zones` | `true` | Show SE1–SE4 bidding-zone cards. |
| `show_plants` | `true` | Show the largest hydropower plant cards. |
| `show_rivers` | `true` | Show the SMHI river-flow panel. |
| `show_footer` | `true` | Show the card footer. |
| `max_plants` | `12` | Number of plant cards to show (1–12). |

### Wind power card options

| Option | Default | Description |
| --- | --- | --- |
| `entity` | auto-discovered | Overview sensor to read the snapshot from. |
| `show_header` | `true` | Show the card header. |
| `show_zones` | `true` | Show SE1–SE4 bidding-zone cards. |
| `show_plants` | `true` | Show the largest wind farm cards. |
| `show_conditions` | `true` | Show the model wind-speed and capacity-factor panel. |
| `show_footer` | `true` | Show the card footer. |
| `max_plants` | `12` | Number of wind farm cards to show (1–12). |

## Entities

The integration creates:

### Nuclear

- Global sensors: total output, total capacity, utilization, reactors online, offline capacity, last updated, next expected return, and a diagnostic **Live snapshot** sensor that carries the card data.
- Per-reactor sensors: output, capacity, utilization, status, expected return, and an **Online** binary sensor.
- Per-plant sensors: output, capacity, utilization, status, and reactors online.

### Hydropower

- Global sensors: total output, total capacity, utilization, plants, last updated, and a diagnostic **Live snapshot** sensor that carries the card data.
- Per-zone sensors (SE1–SE4): output, capacity, utilization, and plants.

### Wind power

- Global sensors: total output, total capacity, utilization, wind farms, last updated, and a diagnostic **Live snapshot** sensor that carries the card data.
- Per-zone sensors (SE1–SE4): output, capacity, utilization, and wind farms.

The `snapshot` attributes on the diagnostic **Live snapshot** sensors are excluded from the recorder to avoid database bloat.

## Options

Open the integration entry → **Configure** to change the polling intervals:

- **Nuclear update interval**: default 300 seconds (5 minutes), matching nordiskkarnkraft.se; allowed range 60–3600 seconds.
- **Hydropower update interval**: default 900 seconds (15 minutes), matching Kilowattlas / SMHI; allowed range 300–3600 seconds.
- **Wind power update interval**: default 900 seconds (15 minutes), matching Kilowattlas / ENTSO-E; allowed range 300–3600 seconds.

## Data sources

This is an unofficial project and is not affiliated with nordiskkarnkraft.se, Kilowattlas, SMHI or ECMWF.

- **Nuclear**: data is read from nordiskkarnkraft.se's public live API (`/api/live/se`) and its English Sweden page (`/en/se`). Outage dates come from the operators' latest outage messages and can change.
- **Hydropower totals and zones**: public Kilowattlas pages, based on ENTSO-E production data. The national total and bidding-zone totals update at 15-minute resolution.
- **Hydropower per-plant output**: model estimates shown on each public Kilowattlas plant page. These are estimates, not metered production, and can differ from actual output.
- **River flow**: SMHI's open hydrological observation API, latest 15-minute values for selected monitoring stations in major rivers.
- **Wind power totals and zones**: public Kilowattlas pages, based on ENTSO-E production data. The national total and bidding-zone totals update at 15-minute resolution.
- **Wind per-farm output and wind speed**: model estimates shown on each public Kilowattlas wind farm page, based on ECMWF weather forecasts and turbine capacity. These are estimates, not metered production, and can differ from actual output.
- **Wind conditions**: average, strongest and calmest model wind speeds across the tracked major wind farms, together with their average capacity factor.

## Troubleshooting

- **Card not found**: confirm the integration is installed and loaded, restart Home Assistant, and reload the browser page. The module URLs should return JavaScript:
  - `/nordisk_karnkraft/nordic-nuclear-power-card.js`
  - `/nordisk_karnkraft/swedish-hydropower-card.js`
  - `/nordisk_karnkraft/swedish-wind-power-card.js`
- **No data yet**: open **Settings → Devices & services** and check that the **Swedish Power** entry loaded without errors. Check the log for `nordisk_karnkraft`.
- **Hydropower card shows no data**: check the `sensor.swedish_hydropower_live_snapshot` entity (the entity ID may have a suffix depending on your system language) and look for warnings about Kilowattlas or SMHI in the log.
- **Wind power card shows no data**: check the `sensor.swedish_wind_power_live_snapshot` entity (the entity ID may have a suffix depending on your system language) and look for warnings about Kilowattlas in the log.
- **After updating via HACS**: restart Home Assistant and hard-refresh the browser if the old card is cached.

## License

MIT — see [`LICENSE`](LICENSE).
