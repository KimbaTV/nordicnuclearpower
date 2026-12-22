"""Data update coordinator for Nordic Nuclear Power."""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import Any

import aiohttp

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import NordicNuclearPowerClient
from .const import (
    CONF_SCAN_INTERVAL,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
    NAME,
)
from .parser import ParseError, build_snapshot, parse_page

_LOGGER = logging.getLogger(__name__)


class NordicNuclearPowerCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Fetch live power and page metadata from nordiskkarnkraft.se."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: ConfigEntry,
        client: NordicNuclearPowerClient,
    ) -> None:
        self.client = client
        self.entry = entry
        self._page_cache: dict[str, Any] | None = None
        interval = int(entry.options.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL))
        super().__init__(
            hass,
            _LOGGER,
            name=f"{NAME} ({DOMAIN})",
            update_interval=timedelta(seconds=interval),
        )

    async def _async_update_data(self) -> dict[str, Any]:
        try:
            live = await self.client.async_get_live()
        except (aiohttp.ClientError, TimeoutError, ValueError) as err:
            raise UpdateFailed(f"Error fetching live power data: {err}") from err

        try:
            html = await self.client.async_get_page()
            page = await self.hass.async_add_executor_job(parse_page, html)
            self._page_cache = page
        except (aiohttp.ClientError, TimeoutError, ParseError, ValueError) as err:
            if self._page_cache is None:
                raise UpdateFailed(f"Error fetching reactor status page: {err}") from err
            _LOGGER.warning(
                "Could not refresh reactor metadata (%s); using cached metadata",
                err,
            )
            page = self._page_cache

        try:
            return build_snapshot(page, live)
        except (ParseError, KeyError, TypeError, ValueError) as err:
            raise UpdateFailed(f"Unexpected data from nordiskkarnkraft.se: {err}") from err
