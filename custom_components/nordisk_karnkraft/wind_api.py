"""HTTP client for Swedish wind power data sources."""

from __future__ import annotations

import aiohttp

from .const import WIND_COUNTRY_URL, WIND_PLANT_URL, WIND_ZONE_URL

USER_AGENT = "HomeAssistant-SwedishPower/1.2"


class SwedishWindClient:
    """Fetch public wind power country, zone and wind farm pages."""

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
        """Return the Swedish wind power overview page HTML."""
        return await self._async_get_text(WIND_COUNTRY_URL)

    async def async_get_zone(self, zone_id: str) -> str:
        """Return a Swedish bidding-zone production page HTML."""
        return await self._async_get_text(WIND_ZONE_URL.format(zone=zone_id))

    async def async_get_plant(self, slug: str) -> str:
        """Return a wind farm page HTML."""
        return await self._async_get_text(WIND_PLANT_URL.format(slug=slug))
