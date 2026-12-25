"""The Swedish Power integration."""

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
    HYDRO_CARD_JS_URL,
    PLATFORMS,
    WIND_CARD_JS_URL,
)
from .coordinator import NordicNuclearPowerCoordinator
from .hydro_api import SwedishHydroClient
from .hydro_coordinator import SwedishHydroCoordinator
from .runtime import SwedishPowerRuntimeData
from .wind_api import SwedishWindClient
from .wind_coordinator import SwedishWindCoordinator

type SwedishPowerConfigEntry = ConfigEntry[SwedishPowerRuntimeData]


async def async_register_card(hass: HomeAssistant) -> None:
    """Serve the Lovelace cards and load them as global frontend modules."""
    if hass.data.get(DATA_CARD_REGISTERED):
        return
    frontend_dir = Path(__file__).parent / "frontend"
    await hass.http.async_register_static_paths(
        [StaticPathConfig(CARD_URL_PATH, str(frontend_dir), False)]
    )
    add_extra_js_url(hass, CARD_JS_URL)
    add_extra_js_url(hass, HYDRO_CARD_JS_URL)
    add_extra_js_url(hass, WIND_CARD_JS_URL)
    hass.data[DATA_CARD_REGISTERED] = True


async def async_setup_entry(
    hass: HomeAssistant, entry: SwedishPowerConfigEntry
) -> bool:
    """Set up Swedish Power from a config entry."""
    await async_register_card(hass)

    session = async_get_clientsession(hass)
    nuclear_client = NordicNuclearPowerClient(session)
    nuclear_coordinator = NordicNuclearPowerCoordinator(
        hass, entry, nuclear_client
    )
    await nuclear_coordinator.async_config_entry_first_refresh()

    hydro_client = SwedishHydroClient(session)
    hydro_coordinator = SwedishHydroCoordinator(hass, entry, hydro_client)
    await hydro_coordinator.async_refresh()

    wind_client = SwedishWindClient(session)
    wind_coordinator = SwedishWindCoordinator(hass, entry, wind_client)
    await wind_coordinator.async_refresh()

    entry.runtime_data = SwedishPowerRuntimeData(
        nuclear=nuclear_coordinator,
        hydro=hydro_coordinator,
        wind=wind_coordinator,
    )

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_update_listener))
    return True


async def _async_update_listener(
    hass: HomeAssistant, entry: SwedishPowerConfigEntry
) -> None:
    """Reload the config entry when options change."""
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(
    hass: HomeAssistant, entry: SwedishPowerConfigEntry
) -> bool:
    """Unload a config entry."""
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
