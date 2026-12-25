"""HTTP clients for Swedish hydropower data sources."""

from __future__ import annotations

import json
from typing import Any

import aiohttp

from .const import (
    HYDRO_COUNTRY_URL,
    HYDRO_PLANT_URL,
    HYDRO_ZONE_URL,
    SMHI_RIVER_URL,
)

USER_AGENT = "HomeAssistant-SwedishPower/1.2"


class SwedishHydroClient:
    """Fetch public hydropower pages and SMHI river observations."""

    def __init__(self, session: aiohttp.ClientSession) -> None:
        self._session = session

    async def _async_get_text(
        self, url: str, accept: str = "text/html, application/json;q=0.9, */*;q=0.8"
    ) -> str:
        headers = {
            "User-Agent": USER_AGENT,
            "Accept": accept,
            "Cache-Control": "no-cache",
        }
        timeout = aiohttp.ClientTimeout(total=30)
        async with self._session.get(url, headers=headers, timeout=timeout) as response:
            response.raise_for_status()
            return await response.text()

    async def async_get_country(self) -> str:
        """Return the Swedish production overview page HTML."""
        return await self._async_get_text(HYDRO_COUNTRY_URL)

    async def async_get_zone(self, zone_id: str) -> str:
        """Return a Swedish bidding-zone production page HTML."""
        return await self._async_get_text(HYDRO_ZONE_URL.format(zone=zone_id))

    async def async_get_plant(self, slug: str) -> str:
        """Return a hydropower plant page HTML."""
        return await self._async_get_text(HYDRO_PLANT_URL.format(slug=slug))

    async def async_get_rivers(self) -> dict[str, Any]:
        """Return SMHI's latest 15-minute river-flow observations."""
        text = await self._async_get_text(
            SMHI_RIVER_URL, accept="application/json, */*;q=0.8"
        )
        data = json.loads(text)
        if not isinstance(data, dict):
            raise ValueError("Unexpected SMHI response")
        return data
