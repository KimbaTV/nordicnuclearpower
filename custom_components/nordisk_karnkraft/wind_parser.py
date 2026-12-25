"""Parser and snapshot builder for Swedish wind power data."""

from __future__ import annotations

import html as html_lib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .const import (
    HYDRO_ZONES,
    WIND_COUNTRY_URL,
    WIND_PLANT_BASE_URL,
    WIND_PLANT_URL,
    WIND_ZONE_URL,
)


class WindParseError(ValueError):
    """Raised when wind power source pages cannot be parsed."""


_WIND_PLANTS_PATH = Path(__file__).with_name("wind_plants.json")
WIND_PLANTS: tuple[dict[str, Any], ...] = tuple(
    json.loads(_WIND_PLANTS_PATH.read_text(encoding="utf-8"))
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


def _parse_country_assignments(page: str) -> dict[str, Any]:
    """Parse the `a.wind_mw=...;` country summary used on wind pages."""
    match = re.search(r"\b([A-Za-z_$][\w$]*)\.wind_mw\s*=", page)
    if not match:
        return {}
    variable = re.escape(match.group(1))
    block_match = re.search(
        rf"((?:{variable}\.[A-Za-z_]\w*=(?:\"(?:[^\"\\]|\\.)*\"|[^;]+);\s*)+)",
        page,
        re.S,
    )
    if not block_match:
        return {}
    result: dict[str, Any] = {}
    for key, value in re.findall(
        rf"{variable}\.([A-Za-z_]\w*)=(\"(?:[^\"\\]|\\.)*\"|[^;]+);",
        block_match.group(1),
        re.S,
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


def _as_float(value: Any) -> float | None:
    try:
        return float(value) if value is not None else None
    except (TypeError, ValueError):
        return None


def _round_utilization(power: Any, capacity: Any) -> float | None:
    power_number = _as_float(power)
    capacity_number = _as_float(capacity)
    if power_number is None or capacity_number is None or capacity_number <= 0:
        return None
    return round(max(0.0, min(100.0, power_number / capacity_number * 100)), 1)


def parse_country_page(page: str) -> dict[str, Any]:
    """Parse Sweden's wind summary from a Kilowattlas country page."""
    match = re.search(r"countrySummaries:\{SE:\{([^{}]*)\}", page, re.S)
    fields = _parse_js_fields(match.group(1)) if match else {}
    if not fields:
        fields = _parse_country_assignments(page)
    if fields.get("wind_mw") is None or fields.get("wind_capacity_mw") is None:
        raise WindParseError("Swedish wind power totals are missing")
    return {
        "timestamp": fields.get("timestamp"),
        "wind_mw": float(fields["wind_mw"]),
        "wind_capacity_mw": float(fields["wind_capacity_mw"]),
        "wind_plant_count": int(fields.get("wind_plant_count") or 0),
        "data_source": fields.get("data_source") or "entsoe",
    }


def parse_zone_page(page: str, zone: dict[str, str]) -> dict[str, Any]:
    """Parse the wind power row from a bidding-zone production page."""
    row = re.search(
        r"<th[^>]*>\s*Vindkraft\s*</th>\s*"
        r"<td[^>]*>(.*?)</td>\s*"
        r"<td[^>]*>(.*?)</td>\s*"
        r"<td[^>]*>(.*?)</td>",
        page,
        re.S | re.I,
    )
    if not row:
        raise WindParseError(f"Could not find wind power row for {zone['code']}")
    power = _parse_number(row.group(1))
    capacity = _parse_number(row.group(2))
    plant_count = _parse_number(row.group(3))
    if power is None or capacity is None:
        raise WindParseError(f"Invalid wind power row for {zone['code']}")
    return {
        "id": zone["id"],
        "code": zone["code"],
        "label": zone["label"],
        "power": power,
        "capacity": capacity,
        "utilization": _round_utilization(power, capacity),
        "plant_count": int(plant_count or 0),
        "url": WIND_ZONE_URL.format(zone=zone["id"]),
    }


def parse_plant_page(page: str, plant: dict[str, Any]) -> dict[str, Any]:
    """Parse a wind farm's estimated production from its public page."""
    item: dict[str, Any] = {
        "id": plant.get("id"),
        "slug": plant.get("slug"),
        "name": plant.get("name"),
        "operator": plant.get("operator"),
        "zone": plant.get("zone"),
        "county": plant.get("county"),
        "municipality": plant.get("municipality"),
        "latitude": plant.get("latitude"),
        "longitude": plant.get("longitude"),
        "start_year": plant.get("start_year"),
        "capacity": plant.get("capacity"),
        "power": None,
        "utilization": None,
        "wind_speed_ms": None,
        "updated_at": None,
        "url": WIND_PLANT_URL.format(slug=plant.get("slug", "")),
    }

    plant_match = re.search(r"plant:\{([^{}]*)\}", page, re.S)
    plant_fields = _parse_js_fields(plant_match.group(1)) if plant_match else {}
    if plant_fields:
        if plant_fields.get("operator"):
            item["operator"] = plant_fields["operator"]
        if plant_fields.get("bidding_zone"):
            item["zone"] = plant_fields["bidding_zone"]
        if plant_fields.get("county_name"):
            item["county"] = plant_fields["county_name"]
        if plant_fields.get("municipality_name"):
            item["municipality"] = plant_fields["municipality_name"]
        if plant_fields.get("capacity_mw") is not None:
            item["capacity"] = plant_fields["capacity_mw"]
        if plant_fields.get("start_year") is not None:
            item["start_year"] = plant_fields["start_year"]

    match = re.search(r"production:\{([^{}]*)\}", page, re.S)
    if not match:
        return item
    fields = _parse_js_fields(match.group(1))
    power = _as_float(fields.get("production_mw"))
    capacity = fields.get("capacity_mw") or item["capacity"]
    item["power"] = power
    if capacity is not None:
        item["capacity"] = capacity
    utilization = _round_utilization(power, capacity)
    if utilization is None:
        factor = _as_float(fields.get("capacity_factor"))
        if factor is not None:
            utilization = round(max(0.0, min(100.0, factor * 100)), 1)
    item["utilization"] = utilization
    item["wind_speed_ms"] = _as_float(fields.get("wind_speed_ms"))
    item["updated_at"] = fields.get("timestamp")
    return item


def _build_conditions(plants: list[dict[str, Any]]) -> dict[str, Any]:
    wind_rows = [
        plant
        for plant in plants
        if _as_float(plant.get("wind_speed_ms")) is not None
    ]
    utilization_rows = [
        plant
        for plant in plants
        if _as_float(plant.get("utilization")) is not None
    ]
    conditions: dict[str, Any] = {
        "average_wind_speed_ms": None,
        "strongest": None,
        "calmest": None,
        "average_capacity_factor": None,
    }
    if wind_rows:
        average_speed = sum(
            float(plant["wind_speed_ms"]) for plant in wind_rows
        ) / len(wind_rows)
        strongest = max(wind_rows, key=lambda plant: float(plant["wind_speed_ms"]))
        calmest = min(wind_rows, key=lambda plant: float(plant["wind_speed_ms"]))
        conditions.update(
            {
                "average_wind_speed_ms": round(average_speed, 1),
                "strongest": {
                    "name": strongest.get("name"),
                    "zone": strongest.get("zone"),
                    "wind_speed_ms": round(float(strongest["wind_speed_ms"]), 1),
                },
                "calmest": {
                    "name": calmest.get("name"),
                    "zone": calmest.get("zone"),
                    "wind_speed_ms": round(float(calmest["wind_speed_ms"]), 1),
                },
            }
        )
    if utilization_rows:
        conditions["average_capacity_factor"] = round(
            sum(float(plant["utilization"]) for plant in utilization_rows)
            / len(utilization_rows),
            1,
        )
    return conditions


def build_wind_snapshot(
    country: dict[str, Any],
    zones: list[dict[str, Any]],
    plants: list[dict[str, Any]],
    fetched_at: str | None = None,
) -> dict[str, Any]:
    """Combine parsed wind power pieces into one card snapshot."""
    total_power = float(country["wind_mw"])
    total_capacity = float(country["wind_capacity_mw"])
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
        or int(country.get("wind_plant_count") or 0),
        "data_source": country.get("data_source"),
        "source": "Kilowattlas / ENTSO-E",
        "source_url": WIND_COUNTRY_URL,
        "plant_source": "Kilowattlas (ECMWF model estimate)",
        "plant_source_url": WIND_PLANT_BASE_URL,
        "weather_source": "ECMWF via Kilowattlas",
        "zones": zones,
        "plants": plants,
        "conditions": _build_conditions(plants),
    }


def parse_wind_bundle(
    country_page: str,
    zone_pages: dict[str, str | None],
    plant_pages: dict[str, str | None],
    fetched_at: str | None = None,
) -> dict[str, Any]:
    """Parse all fetched wind power pages into a single snapshot."""
    country = parse_country_page(country_page)

    zones: list[dict[str, Any]] = []
    for zone in HYDRO_ZONES:
        page = zone_pages.get(zone["id"])
        if not page:
            continue
        try:
            zones.append(parse_zone_page(page, zone))
        except WindParseError:
            continue

    plants: list[dict[str, Any]] = []
    for plant in WIND_PLANTS:
        page = plant_pages.get(str(plant.get("slug")))
        if not page:
            plants.append(parse_plant_page("", plant))
            continue
        plants.append(parse_plant_page(page, plant))
    return build_wind_snapshot(country, zones, plants, fetched_at)
