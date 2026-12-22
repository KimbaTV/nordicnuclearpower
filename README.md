# Nordic Nuclear Power for Home Assistant

A custom Home Assistant integration and Lovelace card for live Swedish nuclear power data from [nordiskkarnkraft.se](https://www.nordiskkarnkraft.se/en/se).

- **No iframe** — the card is a native Web Component rendered with HTML, CSS and SVG.
- **No external frontend dependencies** — no CDN, no build step, no separate HACS plugin.
- **Automatic card registration** — the integration serves and globally loads the card; you only install and configure the integration.
- **Live data** — total output, capacity, utilization, reactor status, outages, plants, ownership and planned revisions.
- **English UI** — English is the default; Swedish translations are included for Home Assistant entity/config UI.

## Repository layout

```text
custom_components/nordisk_karnkraft/   Home Assistant custom integration
  frontend/nordic-nuclear-power-card.js  Bundled Lovelace card
dashboards/nordic_nuclear_power.yaml   Example Lovelace dashboard
hacs.json                              HACS metadata
```

## Before you upload to GitHub

Replace the placeholder `your-github-username` with your GitHub username in:

- `custom_components/nordisk_karnkraft/manifest.json`
- `custom_components/nordisk_karnkraft/frontend/nordic-nuclear-power-card.js`

For example, on macOS/Linux:

```bash
GH_USER="YOUR_GITHUB_USERNAME"  # replace with your GitHub username
sed -i "s/your-github-username/${GH_USER}/g" \
  custom_components/nordisk_karnkraft/manifest.json \
  custom_components/nordisk_karnkraft/frontend/nordic-nuclear-power-card.js
```

Then upload the contents of this folder to a new **public** GitHub repository (for example `ha-nordic-nuclear-power`) and create a release/tag such as `v1.0.0`. HACS custom repositories install most reliably from a release.

Recommended repository settings:

- **Description**: `Home Assistant integration and Lovelace card for live Swedish nuclear power data`
- **Topics**: `home-assistant`, `hacs`, `hacs-integration`, `nuclear-power`, `sweden`

## Install with HACS

1. In Home Assistant, open **HACS**.
2. Open the three-dot menu → **Custom repositories**.
3. Add your repository URL, e.g. `https://github.com/YOUR_GITHUB_USERNAME/ha-nordic-nuclear-power`.
4. Choose category **Integration** and click **Add**.
5. Find **Nordic Nuclear Power** in HACS and click **Download**.
6. Restart Home Assistant.
7. Go to **Settings → Devices & services → Add integration** and search for **Nordic Nuclear Power**.
8. Confirm **Sweden** and submit. The integration creates its sensors and devices immediately.

The card module is served at `/nordisk_karnkraft/nordic-nuclear-power-card.js` and loaded globally by the integration. You do **not** need to add a Lovelace resource manually.

## Add the dashboard card

Open your dashboard → **Edit dashboard** → **Add card** → **Manual**, then paste:

```yaml
type: custom:nordic-nuclear-power-card
max_revisions: 6
```

Alternatively, open **Raw configuration editor** and add the example view from [`dashboards/nordic_nuclear_power.yaml`](dashboards/nordic_nuclear_power.yaml).

The card finds the live snapshot automatically by looking for the sensor attribute `nk_role: overview`. If needed, you can point it at a specific entity with `entity: sensor.nordic_nuclear_power_live_snapshot`.

### Card options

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

## Entities

The integration creates:

- Global sensors: total output, total capacity, utilization, reactors online, offline capacity, last updated, next expected return, and a diagnostic **Live snapshot** sensor that carries the card data.
- Per-reactor sensors: output, capacity, utilization, status, expected return, and an **Online** binary sensor.
- Per-plant sensors: output, capacity, utilization, status, and reactors online.

The `snapshot` attribute on the diagnostic **Live snapshot** sensor is excluded from the recorder to avoid database bloat.

## Options

Open the integration entry → **Configure** to change the polling interval. The default is 300 seconds (5 minutes), matching the site's update cadence; the allowed range is 60–3600 seconds.

## Data source

This is an unofficial project and is not affiliated with nordiskkarnkraft.se. Data is read from the site's public live API (`/api/live/se`) and its English Sweden page (`/en/se`). Outage dates come from the operators' latest outage messages and can change.

## Troubleshooting

- **Card not found**: confirm the integration is installed and loaded, restart Home Assistant, and reload the browser page. The module URL should return JavaScript: `/nordisk_karnkraft/nordic-nuclear-power-card.js`.
- **No data yet**: open **Settings → Devices & services** and check that the **Nordic Nuclear Power** entry loaded without errors. Check the log for `nordisk_karnkraft`.
- **After updating via HACS**: restart Home Assistant and hard-refresh the browser if the old card is cached.

## License

MIT — see [`LICENSE`](LICENSE).
