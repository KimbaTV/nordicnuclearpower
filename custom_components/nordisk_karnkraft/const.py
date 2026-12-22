"""Constants for the Nordic Nuclear Power integration."""

from __future__ import annotations

from homeassistant.const import Platform

DOMAIN = "nordisk_karnkraft"
NAME = "Nordic Nuclear Power"

CONF_COUNTRY = "country"
CONF_SCAN_INTERVAL = "scan_interval"

COUNTRY_SE = "se"
DEFAULT_SCAN_INTERVAL = 300
MIN_SCAN_INTERVAL = 60
MAX_SCAN_INTERVAL = 3600

SITE_URL = "https://www.nordiskkarnkraft.se/en/se"
LIVE_URL = "https://www.nordiskkarnkraft.se/api/live/se"
PAGE_URL = "https://www.nordiskkarnkraft.se/en/se"

CARD_URL_PATH = "/nordisk_karnkraft"
CARD_JS_FILE = "nordic-nuclear-power-card.js"
CARD_JS_URL = f"{CARD_URL_PATH}/{CARD_JS_FILE}"
DATA_CARD_REGISTERED = f"{DOMAIN}_card_registered"

ATTR_NK_ROLE = "nk_role"
ROLE_OVERVIEW = "overview"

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
