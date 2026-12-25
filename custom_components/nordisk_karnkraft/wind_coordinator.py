"""Data update coordinator for Swedish wind power."""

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
    CONF_WIND_SCAN_INTERVAL,
    DEFAULT_WIND_SCAN_INTERVAL,
    DOMAIN,
    HYDRO_ZONES,
    NAME,
)
from .wind_api import SwedishWindClient
from .wind_parser import WIND_PLANTS, WindParseError, parse_wind_bundle

_LOGGER = logging.getLogger(__name__)


class SwedishWindCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Fetch Swedish wind power totals, zone output and farm estimates."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: ConfigEntry,
        client: SwedishWindClient,
    ) -> None:
        self.client = client
        self.entry = entry
        interval = int(
            entry.options.get(
                CONF_WIND_SCAN_INTERVAL, DEFAULT_WIND_SCAN_INTERVAL
            )
        )
        super().__init__(
            hass,
            _LOGGER,
            name=f"{NAME} Wind power ({DOMAIN})",
            update_interval=timedelta(seconds=interval),
        )

    async def _async_update_data(self) -> dict[str, Any]:
        tasks: list[Any] = [self.client.async_get_country()]
        tasks.extend(
            self.client.async_get_zone(zone["id"]) for zone in HYDRO_ZONES
        )
        tasks.extend(
            self.client.async_get_plant(str(plant["slug"]))
            for plant in WIND_PLANTS
        )

        results = await asyncio.gather(*tasks, return_exceptions=True)

        country_result = results[0]
        if isinstance(country_result, Exception):
            if isinstance(country_result, (aiohttp.ClientError, TimeoutError, ValueError)):
                raise UpdateFailed(
                    f"Error fetching wind power overview: {country_result}"
                ) from country_result
            raise UpdateFailed(
                f"Unexpected error fetching wind power overview: {country_result}"
            ) from country_result

        zone_results = results[1 : 1 + len(HYDRO_ZONES)]
        plant_results = results[1 + len(HYDRO_ZONES) :]

        zone_pages: dict[str, str | None] = {}
        for zone, result in zip(HYDRO_ZONES, zone_results, strict=True):
            if isinstance(result, Exception):
                zone_pages[zone["id"]] = None
            else:
                zone_pages[zone["id"]] = result

        plant_pages: dict[str, str | None] = {}
        for plant, result in zip(WIND_PLANTS, plant_results, strict=True):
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
                "Wind power refresh had %s failed source request(s); using partial data",
                failed,
            )

        fetched_at = (
            datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        )
        try:
            return await self.hass.async_add_executor_job(
                parse_wind_bundle,
                country_result,
                zone_pages,
                plant_pages,
                fetched_at,
            )
        except (WindParseError, KeyError, TypeError, ValueError) as err:
            raise UpdateFailed(
                f"Unexpected wind power data from Kilowattlas: {err}"
            ) from err
