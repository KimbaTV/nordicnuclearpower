"""The Nordic Nuclear Power integration."""

from __future__ import annotations

from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import NordicNuclearPowerClient
from .const import (
    CARD_JS_URL,
    CARD_URL_PATH,
    DATA_CARD_REGISTERED,
    DOMAIN,
    PLATFORMS,
)
from .coordinator import NordicNuclearPowerCoordinator

type NordicNuclearPowerConfigEntry = ConfigEntry[NordicNuclearPowerCoordinator]


async def async_register_card(hass: HomeAssistant) -> None:
    """Serve the Lovelace card and load it as a global frontend module."""
    if hass.data.get(DATA_CARD_REGISTERED):
        return
    frontend_dir = Path(__file__).parent / "frontend"
    await hass.http.async_register_static_paths(
        [StaticPathConfig(CARD_URL_PATH, str(frontend_dir), False)]
    )
    add_extra_js_url(hass, CARD_JS_URL)
    hass.data[DATA_CARD_REGISTERED] = True


async def async_setup_entry(
    hass: HomeAssistant, entry: NordicNuclearPowerConfigEntry
) -> bool:
    """Set up Nordic Nuclear Power from a config entry."""
    await async_register_card(hass)

    session = async_get_clientsession(hass)
    client = NordicNuclearPowerClient(session)
    coordinator = NordicNuclearPowerCoordinator(hass, entry, client)
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_update_listener))
    return True


async def _async_update_listener(
    hass: HomeAssistant, entry: NordicNuclearPowerConfigEntry
) -> None:
    """Reload the config entry when options change."""
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(
    hass: HomeAssistant, entry: NordicNuclearPowerConfigEntry
) -> bool:
    """Unload a config entry."""
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
