"""Constants for the Swedish Power integration."""

from __future__ import annotations

from homeassistant.const import Platform

DOMAIN = "nordisk_karnkraft"
NAME = "Swedish Power"

CONF_COUNTRY = "country"
CONF_SCAN_INTERVAL = "scan_interval"
CONF_HYDRO_SCAN_INTERVAL = "hydro_scan_interval"
CONF_WIND_SCAN_INTERVAL = "wind_scan_interval"

COUNTRY_SE = "se"
DEFAULT_SCAN_INTERVAL = 300
MIN_SCAN_INTERVAL = 60
MAX_SCAN_INTERVAL = 3600
DEFAULT_HYDRO_SCAN_INTERVAL = 900
MIN_HYDRO_SCAN_INTERVAL = 300
MAX_HYDRO_SCAN_INTERVAL = 3600
DEFAULT_WIND_SCAN_INTERVAL = 900
MIN_WIND_SCAN_INTERVAL = 300
MAX_WIND_SCAN_INTERVAL = 3600

SITE_URL = "https://www.nordiskkarnkraft.se/en/se"
LIVE_URL = "https://www.nordiskkarnkraft.se/api/live/se"
PAGE_URL = "https://www.nordiskkarnkraft.se/en/se"

HYDRO_COUNTRY_URL = "https://app.kilowattlas.com/sv/elproduktion/sverige/vattenkraft"
HYDRO_ZONE_URL = (
    "https://app.kilowattlas.com/sv/elproduktion/sverige/region/zone/{zone}"
)
HYDRO_PLANT_BASE_URL = (
    "https://app.kilowattlas.com/sv/elproduktion/sverige/anlaggning"
)
HYDRO_PLANT_URL = f"{HYDRO_PLANT_BASE_URL}/{{slug}}"
SMHI_RIVER_URL = (
    "https://opendata-download-hydroobs.smhi.se/api/version/latest/"
    "parameter/2/station-set/all/period/latest-hour/data.json"
)

WIND_COUNTRY_URL = "https://app.kilowattlas.com/sv/elproduktion/sverige/vindkraft"
WIND_ZONE_URL = (
    "https://app.kilowattlas.com/sv/elproduktion/sverige/region/zone/{zone}"
)
WIND_PLANT_BASE_URL = (
    "https://app.kilowattlas.com/sv/elproduktion/sverige/anlaggning"
)
WIND_PLANT_URL = f"{WIND_PLANT_BASE_URL}/{{slug}}"

HYDRO_ZONES: tuple[dict[str, str], ...] = (
    {"id": "se1", "code": "SE1", "label": "Luleå"},
    {"id": "se2", "code": "SE2", "label": "Sundsvall"},
    {"id": "se3", "code": "SE3", "label": "Stockholm"},
    {"id": "se4", "code": "SE4", "label": "Malmö"},
)

CARD_URL_PATH = "/nordisk_karnkraft"
CARD_JS_FILE = "nordic-nuclear-power-card.js"
CARD_JS_URL = f"{CARD_URL_PATH}/{CARD_JS_FILE}"
HYDRO_CARD_JS_FILE = "swedish-hydropower-card.js"
HYDRO_CARD_JS_URL = f"{CARD_URL_PATH}/{HYDRO_CARD_JS_FILE}"
WIND_CARD_JS_FILE = "swedish-wind-power-card.js"
WIND_CARD_JS_URL = f"{CARD_URL_PATH}/{WIND_CARD_JS_FILE}"
DATA_CARD_REGISTERED = f"{DOMAIN}_card_registered"

ATTR_NK_ROLE = "nk_role"
ROLE_OVERVIEW = "overview"
ROLE_HYDRO_OVERVIEW = "hydro_overview"
ROLE_WIND_OVERVIEW = "wind_overview"

PLATFORMS: list[Platform] = [Platform.SENSOR, Platform.BINARY_SENSOR]

REACTOR_STATUS_OPTIONS = [
    "operational",
    "rampingUp",
    "rampingDown",
    "reduced",
    "maintenance",
    "failure",
    "unknown",
]
PLANT_STATUS_OPTIONS = ["operational", "partial", "offline"]
