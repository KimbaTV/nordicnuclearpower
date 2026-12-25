"""Data update coordinator for Swedish hydropower."""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timedelta, timezone
from typing import Any

import aiohttp

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .const import (
    CONF_HYDRO_SCAN_INTERVAL,
    DEFAULT_HYDRO_SCAN_INTERVAL,
    DOMAIN,
    HYDRO_ZONES,
    NAME,
)
from .hydro_api import SwedishHydroClient
from .hydro_parser import (
    HYDRO_PLANTS,
    HydroParseError,
    parse_hydro_bundle,
)

_LOGGER = logging.getLogger(__name__)


class SwedishHydroCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Fetch Swedish hydropower totals, zone output and plant estimates."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: ConfigEntry,
        client: SwedishHydroClient,
    ) -> None:
        self.client = client
        self.entry = entry
        interval = int(
            entry.options.get(
                CONF_HYDRO_SCAN_INTERVAL, DEFAULT_HYDRO_SCAN_INTERVAL
            )
        )
        super().__init__(
            hass,
            _LOGGER,
            name=f"{NAME} Hydropower ({DOMAIN})",
            update_interval=timedelta(seconds=interval),
        )

    async def _async_update_data(self) -> dict[str, Any]:
        tasks: list[Any] = [self.client.async_get_country()]
        tasks.extend(
            self.client.async_get_zone(zone["id"]) for zone in HYDRO_ZONES
        )
        tasks.append(self.client.async_get_rivers())
        tasks.extend(
            self.client.async_get_plant(str(plant["slug"]))
            for plant in HYDRO_PLANTS
        )

        results = await asyncio.gather(*tasks, return_exceptions=True)

        country_result = results[0]
        if isinstance(country_result, Exception):
            if isinstance(country_result, (aiohttp.ClientError, TimeoutError, ValueError)):
                raise UpdateFailed(
                    f"Error fetching hydropower overview: {country_result}"
                ) from country_result
            raise UpdateFailed(
                f"Unexpected error fetching hydropower overview: {country_result}"
            ) from country_result

        zone_results = results[1 : 1 + len(HYDRO_ZONES)]
        river_result = results[1 + len(HYDRO_ZONES)]
        plant_results = results[2 + len(HYDRO_ZONES) :]

        zone_pages: dict[str, str | None] = {}
        for zone, result in zip(HYDRO_ZONES, zone_results, strict=True):
            if isinstance(result, Exception):
                zone_pages[zone["id"]] = None
            else:
                zone_pages[zone["id"]] = result

        river_data: dict[str, Any] | None
        if isinstance(river_result, Exception):
            river_data = None
        else:
            river_data = river_result

        plant_pages: dict[str, str | None] = {}
        for plant, result in zip(HYDRO_PLANTS, plant_results, strict=True):
            if isinstance(result, Exception):
                plant_pages[str(plant["slug"])] = None
            else:
                plant_pages[str(plant["slug"])] = result

        failed = sum(
            1
            for result in results[1:]
            if isinstance(result, Exception)
        )
        if failed:
            _LOGGER.warning(
                "Hydropower refresh had %s failed source request(s); using partial data",
                failed,
            )

        fetched_at = (
            datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        )
        try:
            return await self.hass.async_add_executor_job(
                parse_hydro_bundle,
                country_result,
                zone_pages,
                plant_pages,
                river_data,
                fetched_at,
            )
        except (HydroParseError, KeyError, TypeError, ValueError) as err:
            raise UpdateFailed(
                f"Unexpected hydropower data from Kilowattlas: {err}"
            ) from err
