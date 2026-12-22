"""HTTP client for nordiskkarnkraft.se."""

from __future__ import annotations

import asyncio
import json
from typing import Any

import aiohttp

from .const import LIVE_URL, PAGE_URL

USER_AGENT = "HomeAssistant-NordicNuclearPower/1.0"


class NordicNuclearPowerClient:
    """Small async client for the public live API and server-rendered page."""

    def __init__(self, session: aiohttp.ClientSession) -> None:
        self._session = session

    async def _async_get_text(self, url: str) -> str:
        headers = {
            "User-Agent": USER_AGENT,
            "Accept": "application/json, text/html;q=0.9, */*;q=0.8",
            "Cache-Control": "no-cache",
        }
        timeout = aiohttp.ClientTimeout(total=30)
        async with self._session.get(url, headers=headers, timeout=timeout) as response:
            response.raise_for_status()
            return await response.text()

    async def async_get_live(self) -> dict[str, Any]:
        """Return the JSON payload from /api/live/se."""
        text = await self._async_get_text(LIVE_URL)
        data = json.loads(text)
        if not isinstance(data, dict):
            raise ValueError("Unexpected live API response")
        return data

    async def async_get_page(self) -> str:
        """Return the English Sweden page HTML."""
        return await self._async_get_text(PAGE_URL)

    async def async_get_all(self) -> tuple[dict[str, Any], str]:
        """Fetch live data and page HTML concurrently."""
        live, html = await asyncio.gather(self.async_get_live(), self.async_get_page())
        return live, html
