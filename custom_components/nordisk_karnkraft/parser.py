"""Parser for the server-rendered pages and live API of nordiskkarnkraft.se.

The site is a Next.js app that embeds its React Server Component (RSC) data in
``self.__next_f.push(...)`` calls.  There is no public API for reactor metadata,
outages or the revision calendar, so this module extracts those values from the
embedded RSC tree.  Only the live power values come from the small JSON endpoint
``/api/live/se``.
"""

from __future__ import annotations

import json
import re
from typing import Any

BASE_URL = "https://www.nordiskkarnkraft.se"
LIVE_URL = f"{BASE_URL}/api/live/se"
PAGE_URL = f"{BASE_URL}/en/se"

ONLINE_STATUSES = frozenset(
    {"operational", "rampingUp", "rampingDown", "reduced"}
)

STATUS_LABELS: dict[str, str] = {
    "operational": "Operational",
    "rampingUp": "Ramping up",
    "rampingDown": "Ramping down",
    "reduced": "Reduced output",
    "maintenance": "Maintenance",
    "failure": "Failure",
    "unknown": "Unknown",
}

PLANT_STATUS_LABELS: dict[str, str] = {
    "operational": "Operational",
    "partial": "Partly running",
    "offline": "Offline",
}

_PUSH_RE = re.compile(r'self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)')
_ROW_RE = re.compile(r"^([0-9a-f]+):(.*)$")
_DATE_KEY_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_YEAR_RE = re.compile(r"\b(20\d{2})\b")
_OWNER_RE = re.compile(r"([^,()]+?)\s+(\d+(?:\.\d+)?)%\s+\(([^)]+)\)")

_OWNER_COLORS = ("#3987e5", "#d95926", "#199e70", "#9085e9", "#e5a339", "#e5484d")


class ParseError(Exception):
    """Raised when the upstream page cannot be parsed."""


def _clean_text(value: str | None) -> str:
    """Normalise whitespace (including thin and non-breaking spaces)."""
    if not value:
        return ""
    return re.sub(r"\s+", " ", value).strip()


def _extract_flight(html: str) -> str:
    """Decode all Next.js RSC flight chunks embedded in an HTML document."""
    pushes = _PUSH_RE.findall(html)
    if not pushes:
        raise ParseError("No Next.js RSC data found in the page")
    chunks: list[str] = []
    for payload in pushes:
        try:
            chunks.append(json.loads(f'"{payload}"'))
        except json.JSONDecodeError:
            continue
    flight = "".join(chunks)
    if not flight:
        raise ParseError("Next.js RSC data was empty")
    return flight


def _parse_rows(flight: str) -> tuple[dict[str, str], dict[str, Any]]:
    """Split the flight stream into raw and JSON-decoded rows."""
    raw: dict[str, str] = {}
    for line in flight.split("\n"):
        match = _ROW_RE.match(line)
        if match:
            raw[match.group(1)] = match.group(2)
    parsed: dict[str, Any] = {}
    for key, value in raw.items():
        if value[:1] in "[{":
            try:
                parsed[key] = json.loads(value)
            except json.JSONDecodeError:
                continue
    return raw, parsed


def _resolve(value: Any, rows: dict[str, Any], depth: int = 0) -> Any:
    """Resolve ``$L<row>`` references to their decoded row values."""
    if isinstance(value, str) and value.startswith("$L"):
        ref = value[2:].split(":", 1)[0]
        if ref in rows and depth < 16:
            return _resolve(rows[ref], rows, depth + 1)
        return value
    if isinstance(value, list):
        return [_resolve(item, rows, depth) for item in value]
    if isinstance(value, dict):
        return {key: _resolve(item, rows, depth) for key, item in value.items()}
    return value


def _is_node(node: Any, tag: str | None = None) -> bool:
    """Return True when *node* is a React flight element node."""
    return (
        isinstance(node, list)
        and len(node) >= 4
        and node[0] == "$"
        and (tag is None or node[1] == tag)
    )


def _walk(node: Any):
    """Yield every value in a nested structure, depth first."""
    yield node
    if isinstance(node, list):
        for item in node:
            yield from _walk(item)
    elif isinstance(node, dict):
        for item in node.values():
            yield from _walk(item)


def _text(node: Any, *, skip_tooltip: bool = True) -> str:
    """Extract visible text from a flight node, skipping tooltip content."""
    if isinstance(node, str):
        if node.startswith("$"):
            return ""
        return node
    if isinstance(node, list):
        if _is_node(node):
            props = node[3]
            if skip_tooltip and isinstance(props, dict) and props.get("role") == "tooltip":
                return ""
            if isinstance(props, dict):
                return _text(props.get("children"), skip_tooltip=skip_tooltip)
            return ""
        return "".join(_text(item, skip_tooltip=skip_tooltip) for item in node)
    if isinstance(node, dict):
        if skip_tooltip and node.get("role") == "tooltip":
            return ""
        return _text(node.get("children"), skip_tooltip=skip_tooltip)
    return ""


def _find_dd_node(node: Any, label: str) -> Any | None:
    """Find the ``<dd>`` value belonging to a ``<dt>`` with *label*."""
    for item in _walk(node):
        if not _is_node(item):
            continue
        props = item[3]
        if not isinstance(props, dict):
            continue
        children = props.get("children")
        if not isinstance(children, list):
            continue
        for index, child in enumerate(children):
            if _is_node(child, "dt") and _clean_text(_text(child)) == label:
                for sibling in children[index + 1 :]:
                    if _is_node(sibling, "dd"):
                        return sibling
    return None


def _find_tooltip_text(node: Any) -> str | None:
    """Return the tooltip text inside a node, if one exists."""
    for item in _walk(node):
        if _is_node(item, "span") and isinstance(item[3], dict):
            if item[3].get("role") == "tooltip":
                text = _clean_text(_text(item, skip_tooltip=False))
                if text:
                    return text
    return None


def _find_key(node: Any, key: str) -> Any | None:
    """Return the first value stored under *key* in a nested structure."""
    for item in _walk(node):
        if isinstance(item, dict) and key in item:
            return item[key]
    return None


def _find_json_array(flight: str, key: str, predicate) -> list[Any] | None:
    """Decode the first JSON array stored under ``"<key>":`` matching predicate."""
    decoder = json.JSONDecoder()
    pattern = re.compile(rf'"{re.escape(key)}":\[')
    for match in pattern.finditer(flight):
        start = match.end() - 1
        try:
            value, _ = decoder.raw_decode(flight[start:])
        except json.JSONDecodeError:
            continue
        if isinstance(value, list) and value and predicate(value):
            return value
    return None


def _extract_reactor_list(flight: str) -> list[dict[str, Any]]:
    reactors = _find_json_array(
        flight,
        "reactors",
        lambda items: all(
            isinstance(item, dict)
            and {"id", "name", "maxPower", "status"}.issubset(item)
            for item in items
        ),
    )
    if not reactors:
        raise ParseError("Reactor list not found in page data")
    return reactors


def _extract_plants_list(flight: str) -> list[dict[str, Any]]:
    plants = _find_json_array(
        flight,
        "plants",
        lambda items: all(
            isinstance(item, dict) and {"id", "name", "reactorIds"}.issubset(item)
            for item in items
        ),
    )
    return plants or []


def _find_page_roots(rows: dict[str, Any]) -> list[Any]:
    """Resolve the top-level page trees (hero section and main content)."""
    roots: list[Any] = []
    for row in rows.values():
        if _is_node(row, "main"):
            roots.append(_resolve(row, rows))
        elif _is_node(row, "section") and isinstance(row[3], dict):
            if "relative overflow-hidden" in str(row[3].get("className", "")):
                roots.append(_resolve(row, rows))
    if not roots:
        raise ParseError("Page tree not found in RSC data")
    return roots


def _extract_reactor_card(card: Any) -> dict[str, Any]:
    location = None
    for item in _walk(card):
        if _is_node(item, "span") and isinstance(item[3], dict):
            classes = str(item[3].get("className", "")).split()
            if "text-xs" in classes:
                candidate = _clean_text(_text(item))
                if candidate and not candidate.startswith("/"):
                    location = candidate
                    break

    type_dd = _find_dd_node(card, "Reactor type")
    model_dd = _find_dd_node(card, "Reactor model")
    operation_dd = _find_dd_node(card, "Commercial operation")
    next_outage_dd = _find_dd_node(card, "Next long outage")

    operation_iso = None
    operation_label = _clean_text(_text(operation_dd)) if operation_dd is not None else ""
    if operation_dd is not None:
        for item in _walk(operation_dd):
            if (
                _is_node(item, "span")
                and isinstance(item[2], str)
                and _DATE_KEY_RE.match(item[2])
            ):
                operation_iso = item[2]
                break

    messages = _find_key(card, "ummMessages") or []
    clean_messages: list[dict[str, Any]] = []
    if isinstance(messages, list):
        for message in messages:
            if not isinstance(message, dict):
                continue
            times = message.get("times") if isinstance(message.get("times"), dict) else {}
            clean_messages.append(
                {
                    "id": message.get("id"),
                    "type": message.get("type"),
                    "status": message.get("status"),
                    "reason": _clean_text(message.get("reason")),
                    "remarks": _clean_text(message.get("remarks")),
                    "upcoming": bool(message.get("upcoming")),
                    "times": {
                        "publish": _clean_text(times.get("publish")),
                        "start": _clean_text(times.get("start")),
                        "restart": _clean_text(times.get("restart")),
                    },
                }
            )

    return {
        "location": location,
        "reactor_type": _clean_text(_text(type_dd)) if type_dd is not None else None,
        "reactor_type_description": _find_tooltip_text(type_dd) if type_dd is not None else None,
        "reactor_model": _clean_text(_text(model_dd)) if model_dd is not None else None,
        "reactor_model_description": _find_tooltip_text(model_dd) if model_dd is not None else None,
        "commercial_operation": operation_iso,
        "commercial_operation_label": operation_label or None,
        "next_long_outage": _clean_text(_text(next_outage_dd)) if next_outage_dd is not None else None,
        "umm_messages": clean_messages,
    }


def _extract_outages(main: Any, reactor_ids: set[str]) -> dict[str, dict[str, Any]]:
    outages: dict[str, dict[str, Any]] = {}
    for item in _walk(main):
        if not (_is_node(item, "li") and isinstance(item[2], str) and item[2] in reactor_ids):
            continue
        props = item[3]
        if not isinstance(props, dict):
            continue

        time_node = None
        for child in _walk(props):
            if (
                _is_node(child, "time")
                and isinstance(child[3], dict)
                and child[3].get("dateTime")
            ):
                time_node = child
                break
        if time_node is None:
            continue

        return_at = time_node[3]["dateTime"]
        return_label = _clean_text(_text(time_node))

        pill_label = None
        for child in _walk(props):
            if _is_node(child, "span") and isinstance(child[3], dict):
                classes = str(child[3].get("className", ""))
                if "rounded-full" in classes and "px-2.5" in classes:
                    pill_label = _clean_text(_text(child)) or None
                    if pill_label:
                        break

        progress = 0.0
        for child in _walk(props):
            if _is_node(child, "div") and isinstance(child[3], dict):
                style = child[3].get("style")
                if isinstance(style, dict) and isinstance(style.get("width"), str):
                    width = style["width"]
                    if width.endswith("%"):
                        try:
                            progress = float(width.rstrip("%"))
                            break
                        except ValueError:
                            pass

        outage_type = None
        reason = None
        for child in _walk(props):
            if (
                _is_node(child, "span")
                and isinstance(child[3], dict)
                and "line-clamp-2" in str(child[3].get("className", ""))
            ):
                parts = [
                    _clean_text(_text(part))
                    for part in (child[3].get("children") or [])
                ]
                parts = [part for part in parts if part and part != "·"]
                if parts:
                    outage_type = parts[0]
                if len(parts) > 1:
                    reason = parts[1]
                break

        time_left = None
        for child in _walk(props):
            if _is_node(child, "span") and isinstance(child[3], dict):
                classes = str(child[3].get("className", ""))
                if "font-mono" in classes and "shrink-0" in classes:
                    candidate = _clean_text(_text(child))
                    if candidate and candidate not in {return_label, pill_label}:
                        time_left = candidate
                        break

        label = None
        for child in _walk(props):
            if _is_node(child, "p") and isinstance(child[3], dict):
                candidate = _clean_text(_text(child))
                if candidate and candidate != time_left:
                    label = candidate
                    break

        outages[item[2]] = {
            "return_at": return_at,
            "return_label": return_label,
            "status_label": pill_label,
            "type": outage_type,
            "reason": reason,
            "time_left": time_left,
            "progress": max(0.0, min(progress, 100.0)),
            "label": label or "Expected back in operation",
        }
    return outages


def _extract_plant_card(article: Any) -> dict[str, Any]:
    description = None
    location_line = None
    owners_label = None
    stakes: list[dict[str, Any]] = []

    for item in _walk(article):
        if _is_node(item, "p") and isinstance(item[3], dict):
            candidate = _clean_text(_text(item))
            if candidate:
                if " · " in candidate and location_line is None:
                    location_line = candidate
                if len(candidate) > 80 and description is None:
                    description = candidate
        if _is_node(item, "div") and isinstance(item[3], dict):
            classes = str(item[3].get("className", ""))
            if "group/stake" in classes:
                style = item[3].get("style") if isinstance(item[3].get("style"), dict) else {}
                flex = str(style.get("flex", ""))
                share = None
                try:
                    share = float(flex.split()[0])
                except (ValueError, IndexError):
                    pass
                stakes.append(
                    {
                        "key": item[2] if isinstance(item[2], str) else None,
                        "color": style.get("backgroundColor"),
                        "share": share,
                    }
                )
        if isinstance(item, dict):
            aria = item.get("aria-label")
            if isinstance(aria, str) and aria.startswith("Owners:"):
                owners_label = aria

    owners: list[dict[str, Any]] = []
    if owners_label:
        owner_text = owners_label.removeprefix("Owners:").strip()
        for index, match in enumerate(_OWNER_RE.finditer(owner_text)):
            color = None
            if index < len(stakes):
                color = stakes[index].get("color")
            if not isinstance(color, str) or not re.match(r"^#[0-9a-fA-F]{6}$", color):
                color = _OWNER_COLORS[index % len(_OWNER_COLORS)]
            owners.append(
                {
                    "name": _clean_text(match.group(1)),
                    "share": float(match.group(2)),
                    "company": _clean_text(match.group(3)),
                    "color": color,
                }
            )

    location = None
    reactor_type_summary = None
    if location_line:
        parts = [part.strip() for part in location_line.split(" · ", 1)]
        location = parts[0] if parts else None
        reactor_type_summary = parts[1] if len(parts) > 1 else None

    return {
        "description": description,
        "location": location,
        "reactor_type_summary": reactor_type_summary,
        "owners": owners,
    }


def _extract_revisions(main: Any, reactors: list[dict[str, Any]]) -> list[dict[str, Any]]:
    reactor_names = {reactor["id"]: reactor["name"] for reactor in reactors}
    pattern = re.compile(
        r"^(?P<rid>" + "|".join(re.escape(rid) for rid in reactor_names) + r")-[0-9a-f-]{36}$"
    )
    known_statuses = (
        "Ongoing",
        "Reduced output",
        "Annual outage",
        "Planned outage",
        "Unplanned outage",
        "Maintenance",
    )
    revisions: list[dict[str, Any]] = []
    for item in _walk(main):
        if not (_is_node(item, "li") and isinstance(item[2], str)):
            continue
        match = pattern.match(item[2])
        if not match or not isinstance(item[3], dict):
            continue
        children = item[3].get("children")
        if not isinstance(children, list) or len(children) < 3:
            continue
        parts = [_clean_text(_text(child)) for child in children]
        date_range, middle, duration = parts[0], parts[1], parts[2]
        rid = match.group("rid")
        reactor_name = reactor_names[rid]
        rest = middle
        if rest.startswith(reactor_name):
            rest = rest[len(reactor_name) :].strip()
        status = ""
        for known in known_statuses:
            if rest.startswith(known):
                status = known
                rest = rest[len(known) :].strip()
                break
        year_match = _YEAR_RE.search(date_range)
        revisions.append(
            {
                "id": item[2],
                "reactor_id": rid,
                "reactor_name": reactor_name,
                "date_range": date_range,
                "status": status,
                "reason": rest,
                "duration": duration,
                "year": int(year_match.group(1)) if year_match else None,
            }
        )
    return revisions


def parse_page(html: str) -> dict[str, Any]:
    """Parse the English Sweden page and return structured metadata."""
    flight = _extract_flight(html)
    _raw, rows = _parse_rows(flight)
    roots = _find_page_roots(rows)

    raw_reactors = _extract_reactor_list(flight)
    reactor_ids = {reactor["id"] for reactor in raw_reactors}
    reactor_names = {reactor["id"]: reactor["name"] for reactor in raw_reactors}

    cards: dict[str, Any] = {}
    for root in roots:
        for item in _walk(root):
            if (
                _is_node(item, "div")
                and isinstance(item[2], str)
                and item[2] in reactor_ids
                and isinstance(item[3], dict)
                and item[3].get("id") == item[2]
            ):
                cards.setdefault(item[2], item)

    outages: dict[str, dict[str, Any]] = {}
    for root in roots:
        for rid, outage in _extract_outages(root, reactor_ids).items():
            outages.setdefault(rid, outage)

    reactors: list[dict[str, Any]] = []
    for raw in raw_reactors:
        rid = raw["id"]
        card = cards.get(rid)
        metadata = _extract_reactor_card(card) if card is not None else {}
        status = str(raw.get("status") or "unknown")
        outage = outages.get(rid)
        reactors.append(
            {
                "id": rid,
                "name": raw["name"],
                "plant": rid.rsplit("-", 1)[0],
                "max_power": float(raw["maxPower"]),
                "status": status,
                "status_label": STATUS_LABELS.get(status, status.replace("_", " ").title()),
                "online": status in ONLINE_STATUSES,
                "location": metadata.get("location"),
                "reactor_type": metadata.get("reactor_type"),
                "reactor_type_description": metadata.get("reactor_type_description"),
                "reactor_model": metadata.get("reactor_model"),
                "reactor_model_description": metadata.get("reactor_model_description"),
                "commercial_operation": metadata.get("commercial_operation"),
                "commercial_operation_label": metadata.get("commercial_operation_label"),
                "next_long_outage": metadata.get("next_long_outage"),
                "umm_messages": metadata.get("umm_messages") or [],
                "outage": outage,
            }
        )

    raw_plants = _extract_plants_list(flight)
    articles: dict[str, Any] = {}
    plant_ids = {plant["id"] for plant in raw_plants}
    for root in roots:
        for item in _walk(root):
            if _is_node(item, "article") and isinstance(item[2], str) and item[2] in plant_ids:
                articles.setdefault(item[2], item)

    plants: list[dict[str, Any]] = []
    for raw_plant in raw_plants:
        pid = raw_plant["id"]
        plant_reactors = [reactor for reactor in reactors if reactor["plant"] == pid]
        article = articles.get(pid)
        metadata = _extract_plant_card(article) if article is not None else {}
        capacity = sum(reactor["max_power"] for reactor in plant_reactors)
        output = sum(reactor.get("power", 0.0) for reactor in plant_reactors)
        online = sum(1 for reactor in plant_reactors if reactor.get("online"))
        if plant_reactors and online == len(plant_reactors):
            status = "operational"
        elif online == 0:
            status = "offline"
        else:
            status = "partial"
        plants.append(
            {
                "id": pid,
                "name": raw_plant["name"],
                "status": status,
                "status_label": PLANT_STATUS_LABELS.get(status, status.title()),
                "reactor_ids": list(raw_plant.get("reactorIds") or []),
                "latitude": raw_plant.get("latitude"),
                "longitude": raw_plant.get("longitude"),
                "max_power": capacity,
                "power": output,
                "online_reactors": online,
                "total_reactors": len(plant_reactors),
                "location": metadata.get("location"),
                "reactor_type_summary": metadata.get("reactor_type_summary"),
                "description": metadata.get("description"),
                "owners": metadata.get("owners") or [],
            }
        )

    revisions: list[dict[str, Any]] = []
    for root in roots:
        revisions.extend(_extract_revisions(root, reactors))
    # The same list can appear in more than one resolved subtree; keep order.
    deduped: list[dict[str, Any]] = []
    seen: set[str] = set()
    for revision in revisions:
        if revision["id"] in seen:
            continue
        seen.add(revision["id"])
        deduped.append(revision)

    return {
        "reactors": reactors,
        "plants": plants,
        "outages": [outage for outage in outages.values()],
        "revisions": deduped,
        "reactor_names": reactor_names,
    }


def _parse_datetime(value: Any):
    from datetime import datetime

    if not isinstance(value, str) or not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def build_snapshot(page: dict[str, Any], live: dict[str, Any]) -> dict[str, Any]:
    """Merge parsed page metadata with live power values into a snapshot."""
    power_map = live.get("power")
    if not isinstance(power_map, dict):
        raise ParseError("Live API response did not contain power values")

    reactors: list[dict[str, Any]] = []
    for page_reactor in page.get("reactors", []):
        reactor = dict(page_reactor)
        rid = reactor["id"]
        raw_power = power_map.get(rid, 0)
        try:
            power = float(raw_power)
        except (TypeError, ValueError):
            power = 0.0
        max_power = float(reactor.get("max_power") or 0)
        utilization = 0
        if max_power > 0:
            utilization = max(0, min(round(power / max_power * 100), 100))
        reactor["power"] = power
        reactor["utilization"] = utilization
        outage = reactor.get("outage")
        if isinstance(outage, dict):
            return_dt = _parse_datetime(outage.get("return_at"))
            reactor["expected_return"] = return_dt.isoformat() if return_dt else None
        else:
            reactor["expected_return"] = None
        reactors.append(reactor)

    total_power = sum(reactor["power"] for reactor in reactors)
    total_capacity = sum(reactor["max_power"] for reactor in reactors)
    utilization = (
        max(0, min(round(total_power / total_capacity * 100), 100))
        if total_capacity > 0
        else 0
    )
    reactors_online = sum(1 for reactor in reactors if reactor.get("online"))
    offline_capacity = sum(
        reactor["max_power"] for reactor in reactors if not reactor.get("online")
    )

    plants: list[dict[str, Any]] = []
    for page_plant in page.get("plants", []):
        plant = dict(page_plant)
        plant_reactors = [reactor for reactor in reactors if reactor["plant"] == plant["id"]]
        capacity = sum(reactor["max_power"] for reactor in plant_reactors)
        output = sum(reactor["power"] for reactor in plant_reactors)
        online = sum(1 for reactor in plant_reactors if reactor.get("online"))
        if plant_reactors and online == len(plant_reactors):
            status = "operational"
        elif online == 0:
            status = "offline"
        else:
            status = "partial"
        plant.update(
            {
                "status": status,
                "status_label": PLANT_STATUS_LABELS.get(status, status.title()),
                "max_power": capacity,
                "power": output,
                "utilization": (
                    max(0, min(round(output / capacity * 100), 100))
                    if capacity > 0
                    else 0
                ),
                "online_reactors": online,
                "total_reactors": len(plant_reactors),
            }
        )
        plants.append(plant)

    outages: list[dict[str, Any]] = []
    for reactor in reactors:
        outage = reactor.get("outage")
        if not isinstance(outage, dict):
            continue
        entry = dict(outage)
        entry.update(
            {
                "reactor_id": reactor["id"],
                "reactor_name": reactor["name"],
                "plant": reactor["plant"],
                "max_power": reactor["max_power"],
                "power": reactor["power"],
                "utilization": reactor["utilization"],
                "status": reactor["status"],
            }
        )
        outages.append(entry)
    outages.sort(key=lambda item: str(item.get("return_at") or ""))

    next_expected_return = None
    dated_returns = [
        (dt, outage)
        for outage in outages
        if (dt := _parse_datetime(outage.get("return_at"))) is not None
    ]
    if dated_returns:
        dated_returns.sort(key=lambda pair: pair[0])
        next_expected_return = dated_returns[0][0].isoformat()

    updated_at = live.get("dataUpdateDate")
    page_updated_at = live.get("pageDataUpdateDate")

    snapshot: dict[str, Any] = {
        "country": "se",
        "country_label": "Sweden",
        "language": "en",
        "source_url": PAGE_URL,
        "updated_at": updated_at,
        "page_updated_at": page_updated_at,
        "total_power": total_power,
        "total_capacity": total_capacity,
        "utilization": utilization,
        "reactors_online": reactors_online,
        "reactors_total": len(reactors),
        "offline_capacity": offline_capacity,
        "next_expected_return": next_expected_return,
        "reactors": reactors,
        "plants": plants,
        "outages": outages,
        "revisions": page.get("revisions", []),
    }
    return snapshot
