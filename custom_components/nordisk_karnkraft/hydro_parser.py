"""Parser and snapshot builder for Swedish hydropower data."""

from __future__ import annotations

import html as html_lib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .const import (
    HYDRO_COUNTRY_URL,
    HYDRO_PLANT_BASE_URL,
    HYDRO_PLANT_URL,
    HYDRO_ZONE_URL,
    HYDRO_ZONES,
    SMHI_RIVER_URL,
)


class HydroParseError(ValueError):
    """Raised when hydropower source pages cannot be parsed."""


RIVER_STATIONS: tuple[dict[str, str], ...] = (
    {"key": "2395", "river": "Torneälven"},
    {"key": "17", "river": "Kalixälven"},
    {"key": "1387", "river": "Piteälven"},
    {"key": "2238", "river": "Umeälven"},
    {"key": "2117", "river": "Indalsälven"},
    {"key": "1378", "river": "Ångermanälven"},
    {"key": "654", "river": "Dalälven"},
    {"key": "2214", "river": "Göta älv"},
)

_HYDRO_PLANTS_PATH = Path(__file__).with_name("hydro_plants.json")
HYDRO_PLANTS: tuple[dict[str, Any], ...] = tuple(
    json.loads(_HYDRO_PLANTS_PATH.read_text(encoding="utf-8"))
)


def _parse_js_scalar(value: str) -> Any:
    value = value.strip()
    if not value:
        return None
    if value.startswith('"') and value.endswith('"'):
        try:
            return json.loads(value)
        except json.JSONDecodeError:
            return value.strip('"')
    if value == "null" or value == "void 0":
        return None
    if value == "true":
        return True
    if value == "false":
        return False
    try:
        return float(value) if "." in value else int(value)
    except ValueError:
        return value


def _parse_js_fields(block: str) -> dict[str, Any]:
    """Parse flat JS object fields such as `a:1,b:"text",c:.5`."""
    result: dict[str, Any] = {}
    for key, value in re.findall(
        r'(\w+):("(?:[^"\\]|\\.)*"|[^,}]+)', block, re.S
    ):
        result[key] = _parse_js_scalar(value)
    return result


def _strip_tags(value: str) -> str:
    return html_lib.unescape(re.sub(r"<[^>]+>", " ", value))


def _parse_number(value: Any) -> int | float | None:
    text = _strip_tags(str(value)).replace("\xa0", " ").strip()
    match = re.search(r"-?\d[\d\s]*(?:[.,]\d+)?", text)
    if not match:
        return None
    number = match.group(0).replace(" ", "").replace("\xa0", "")
    if "," in number and "." not in number:
        number = number.replace(",", ".")
    try:
        parsed = float(number)
    except ValueError:
        return None
    return int(parsed) if parsed.is_integer() else parsed


def _round_utilization(power: Any, capacity: Any) -> float | None:
    try:
        power_number = float(power)
        capacity_number = float(capacity)
    except (TypeError, ValueError):
        return None
    if capacity_number <= 0:
        return None
    return round(max(0.0, min(100.0, power_number / capacity_number * 100)), 1)


def _iso_from_millis(value: Any) -> str | None:
    try:
        millis = float(value)
    except (TypeError, ValueError):
        return None
    return (
        datetime.fromtimestamp(millis / 1000, tz=timezone.utc)
        .isoformat()
        .replace("+00:00", "Z")
    )


def _parse_country_assignments(page: str) -> dict[str, Any]:
    """Parse the `a.hydro_mw=...;` form of the country summary."""
    match = re.search(r"\b([A-Za-z_$][\w$]*)\.hydro_mw\s*=", page)
    if not match:
        return {}
    pattern = (
        rf"(?<![\w$.]){re.escape(match.group(1))}\.(\w+)\s*=\s*"
        r'("(?:[^"\\]|\\.)*"|[^;,{}()<]+)'
    )
    result: dict[str, Any] = {}
    for key, value in re.findall(pattern, page):
        result.setdefault(key, _parse_js_scalar(value))
    return result


def parse_country_page(page: str) -> dict[str, Any]:
    """Parse the Swedish country summary embedded in the production page."""
    # SE is not necessarily the first country in the object.
    match = re.search(
        r"countrySummaries:\{(?:\w+:\{[^{}]*\},)*?SE:\{([^{}]*)\}", page, re.S
    )
    fields = _parse_js_fields(match.group(1)) if match else {}
    if not fields:
        fields = _parse_country_assignments(page)
    if fields.get("hydro_mw") is None or fields.get("hydro_capacity_mw") is None:
        raise HydroParseError("Swedish hydropower totals are missing")
    return {
        "timestamp": fields.get("timestamp"),
        "hydro_mw": float(fields["hydro_mw"]),
        "hydro_capacity_mw": float(fields["hydro_capacity_mw"]),
        "hydro_plant_count": int(fields.get("hydro_plant_count") or 0),
        "data_source": fields.get("data_source") or "entsoe",
    }


def parse_zone_page(page: str, zone: dict[str, str]) -> dict[str, Any]:
    """Parse the hydropower row from a bidding-zone production page."""
    row = re.search(
        r"<th[^>]*>\s*Vattenkraft\s*</th>\s*"
        r"<td[^>]*>(.*?)</td>\s*"
        r"<td[^>]*>(.*?)</td>\s*"
        r"<td[^>]*>(.*?)</td>",
        page,
        re.S | re.I,
    )
    if not row:
        raise HydroParseError(f"Could not find hydropower row for {zone['code']}")
    power = _parse_number(row.group(1))
    capacity = _parse_number(row.group(2))
    plant_count = _parse_number(row.group(3))
    if power is None or capacity is None:
        raise HydroParseError(f"Invalid hydropower row for {zone['code']}")
    return {
        "id": zone["id"],
        "code": zone["code"],
        "label": zone["label"],
        "power": power,
        "capacity": capacity,
        "utilization": _round_utilization(power, capacity),
        "plant_count": int(plant_count or 0),
        "url": HYDRO_ZONE_URL.format(zone=zone["id"]),
    }


def parse_plant_page(page: str, plant: dict[str, Any]) -> dict[str, Any]:
    """Parse a plant's estimated production from its public page."""
    item: dict[str, Any] = {
        "id": plant.get("id"),
        "slug": plant.get("slug"),
        "name": plant.get("name"),
        "operator": plant.get("operator"),
        "river": plant.get("river"),
        "zone": plant.get("zone"),
        "county": plant.get("county"),
        "municipality": plant.get("municipality"),
        "latitude": plant.get("latitude"),
        "longitude": plant.get("longitude"),
        "start_year": plant.get("start_year"),
        "capacity": plant.get("capacity"),
        "power": None,
        "utilization": None,
        "updated_at": None,
        "url": HYDRO_PLANT_URL.format(slug=plant.get("slug", "")),
    }
    match = re.search(r"production:\{([^{}]*)\}", page, re.S)
    if not match:
        return item
    fields = _parse_js_fields(match.group(1))
    power = fields.get("production_mw")
    capacity = fields.get("capacity_mw") or item["capacity"]
    try:
        item["power"] = float(power) if power is not None else None
    except (TypeError, ValueError):
        item["power"] = None
    if item["power"] is not None and capacity:
        item["capacity"] = capacity
        item["utilization"] = _round_utilization(item["power"], capacity)
    item["updated_at"] = fields.get("timestamp")
    return item


def parse_rivers(data: dict[str, Any] | None) -> list[dict[str, Any]]:
    """Extract latest flows for the selected SMHI river stations."""
    if not isinstance(data, dict):
        return []
    stations = data.get("station")
    if not isinstance(stations, list):
        return []
    by_key = {
        str(station.get("key")): station
        for station in stations
        if isinstance(station, dict) and station.get("key") is not None
    }
    rivers: list[dict[str, Any]] = []
    for selected in RIVER_STATIONS:
        station = by_key.get(selected["key"])
        if not station:
            continue
        values = station.get("value")
        if not isinstance(values, list) or not values:
            continue
        latest = max(
            (value for value in values if isinstance(value, dict)),
            key=lambda value: value.get("date") or 0,
            default=None,
        )
        if not latest or latest.get("value") is None:
            continue
        try:
            flow = float(latest["value"])
        except (TypeError, ValueError):
            continue
        rivers.append(
            {
                "key": selected["key"],
                "river": selected["river"],
                "station": station.get("name") or selected["river"],
                "flow": flow,
                "unit": "m³/s",
                "updated_at": _iso_from_millis(latest.get("date")),
                "latitude": station.get("latitude"),
                "longitude": station.get("longitude"),
                "source": "SMHI",
            }
        )
    return rivers


def build_hydro_snapshot(
    country: dict[str, Any],
    zones: list[dict[str, Any]],
    plants: list[dict[str, Any]],
    rivers: list[dict[str, Any]],
    fetched_at: str | None = None,
) -> dict[str, Any]:
    """Combine parsed hydropower pieces into one card snapshot."""
    total_power = float(country["hydro_mw"])
    total_capacity = float(country["hydro_capacity_mw"])
    zone_plant_count = sum(
        int(zone.get("plant_count") or 0) for zone in zones
    )
    fetched_at = fetched_at or (
        datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    )
    return {
        "country": "se",
        "country_label": "Sweden",
        "updated_at": country.get("timestamp"),
        "fetched_at": fetched_at,
        "total_power": total_power,
        "total_capacity": total_capacity,
        "utilization": _round_utilization(total_power, total_capacity),
        "plant_count": zone_plant_count
        or int(country.get("hydro_plant_count") or 0),
        "data_source": country.get("data_source"),
        "source": "Kilowattlas / ENTSO-E",
        "source_url": HYDRO_COUNTRY_URL,
        "plant_source": "Kilowattlas (model estimate)",
        "plant_source_url": HYDRO_PLANT_BASE_URL,
        "river_source": "SMHI",
        "river_source_url": SMHI_RIVER_URL,
        "zones": zones,
        "plants": plants,
        "rivers": rivers,
    }


def parse_hydro_bundle(
    country_page: str,
    zone_pages: dict[str, str | None],
    plant_pages: dict[str, str | None],
    river_data: dict[str, Any] | None,
    fetched_at: str | None = None,
) -> dict[str, Any]:
    """Parse all fetched hydropower pages into a single snapshot."""
    country = parse_country_page(country_page)

    zones: list[dict[str, Any]] = []
    for zone in HYDRO_ZONES:
        page = zone_pages.get(zone["id"])
        if not page:
            continue
        try:
            zones.append(parse_zone_page(page, zone))
        except HydroParseError:
            continue

    plants: list[dict[str, Any]] = []
    for plant in HYDRO_PLANTS:
        page = plant_pages.get(str(plant.get("slug")))
        if not page:
            plants.append(parse_plant_page("", plant))
            continue
        plants.append(parse_plant_page(page, plant))

    rivers = parse_rivers(river_data)
    return build_hydro_snapshot(country, zones, plants, rivers, fetched_at)
