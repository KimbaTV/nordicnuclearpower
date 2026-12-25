"""Sensor entities for Swedish wind power."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import PERCENTAGE, EntityCategory, UnitOfPower
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from .const import (
    ATTR_NK_ROLE,
    DOMAIN,
    HYDRO_ZONES,
    ROLE_WIND_OVERVIEW,
    WIND_COUNTRY_URL,
    WIND_ZONE_URL,
)
from .runtime import SwedishPowerRuntimeData
from .wind_coordinator import SwedishWindCoordinator

type SwedishPowerConfigEntry = ConfigEntry[SwedishPowerRuntimeData]


@dataclass(frozen=True, kw_only=True)
class _ValueDescription:
    description: SensorEntityDescription
    value_fn: Callable[[dict[str, Any]], Any]
    attrs_fn: Callable[[dict[str, Any]], dict[str, Any]] | None = None


def _power(value: Any) -> int | float | None:
    if value is None:
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return int(round(number)) if number.is_integer() else round(number, 1)


def _parse_dt(value: Any) -> datetime | None:
    if not isinstance(value, str) or not value:
        return None
    return dt_util.parse_datetime(value)


def _wind_hub_attrs(data: dict[str, Any]) -> dict[str, Any]:
    conditions = data.get("conditions") or {}
    return {
        "country": data.get("country"),
        "country_label": data.get("country_label"),
        "updated_at": data.get("updated_at"),
        "fetched_at": data.get("fetched_at"),
        "total_power_mw": _power(data.get("total_power")),
        "total_capacity_mw": _power(data.get("total_capacity")),
        "utilization": data.get("utilization"),
        "plant_count": data.get("plant_count"),
        "average_wind_speed_ms": conditions.get("average_wind_speed_ms"),
        "average_capacity_factor": conditions.get("average_capacity_factor"),
        "source": data.get("source"),
        "source_url": data.get("source_url"),
    }


def _wind_overview_attrs(data: dict[str, Any]) -> dict[str, Any]:
    return {
        ATTR_NK_ROLE: ROLE_WIND_OVERVIEW,
        "updated_at": data.get("updated_at"),
        "fetched_at": data.get("fetched_at"),
        "source": data.get("source"),
        "source_url": data.get("source_url"),
        "snapshot": data,
    }


WIND_GLOBAL_SENSORS: tuple[_ValueDescription, ...] = (
    _ValueDescription(
        description=SensorEntityDescription(
            key="wind_total_output",
            translation_key="wind_total_output",
            native_unit_of_measurement=UnitOfPower.MEGA_WATT,
            device_class=SensorDeviceClass.POWER,
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:wind-power",
        ),
        value_fn=lambda data: _power(data.get("total_power")),
        attrs_fn=_wind_hub_attrs,
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="wind_total_capacity",
            translation_key="wind_total_capacity",
            native_unit_of_measurement=UnitOfPower.MEGA_WATT,
            device_class=SensorDeviceClass.POWER,
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:wind-turbine",
        ),
        value_fn=lambda data: _power(data.get("total_capacity")),
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="wind_utilization",
            translation_key="wind_utilization",
            native_unit_of_measurement=PERCENTAGE,
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:gauge",
        ),
        value_fn=lambda data: data.get("utilization"),
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="wind_plant_count",
            translation_key="wind_plant_count",
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:counter",
        ),
        value_fn=lambda data: data.get("plant_count"),
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="wind_last_updated",
            translation_key="wind_last_updated",
            device_class=SensorDeviceClass.TIMESTAMP,
            icon="mdi:clock-outline",
        ),
        value_fn=lambda data: _parse_dt(data.get("updated_at")),
    ),
)

WIND_OVERVIEW_DESCRIPTION = SensorEntityDescription(
    key="wind_overview",
    translation_key="wind_overview",
    native_unit_of_measurement=UnitOfPower.MEGA_WATT,
    device_class=SensorDeviceClass.POWER,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    entity_category=EntityCategory.DIAGNOSTIC,
    icon="mdi:database",
)

WIND_ZONE_OUTPUT_DESCRIPTION = SensorEntityDescription(
    key="wind_zone_output",
    translation_key="wind_zone_output",
    native_unit_of_measurement=UnitOfPower.MEGA_WATT,
    device_class=SensorDeviceClass.POWER,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:wind-power",
)
WIND_ZONE_CAPACITY_DESCRIPTION = SensorEntityDescription(
    key="wind_zone_capacity",
    translation_key="wind_zone_capacity",
    native_unit_of_measurement=UnitOfPower.MEGA_WATT,
    device_class=SensorDeviceClass.POWER,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:wind-turbine",
)
WIND_ZONE_UTILIZATION_DESCRIPTION = SensorEntityDescription(
    key="wind_zone_utilization",
    translation_key="wind_zone_utilization",
    native_unit_of_measurement=PERCENTAGE,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:gauge",
)
WIND_ZONE_PLANT_COUNT_DESCRIPTION = SensorEntityDescription(
    key="wind_zone_plant_count",
    translation_key="wind_zone_plant_count",
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:counter",
)


def _find_zone(data: dict[str, Any], zone_id: str) -> dict[str, Any] | None:
    for zone in data.get("zones", []):
        if zone.get("id") == zone_id:
            return zone
    return None


def _zone_attrs(zone_id: str) -> Callable[[dict[str, Any]], dict[str, Any]]:
    def _attrs(data: dict[str, Any]) -> dict[str, Any]:
        zone = _find_zone(data, zone_id)
        if zone is None:
            return {}
        return {
            "zone_id": zone.get("id"),
            "zone_code": zone.get("code"),
            "zone_label": zone.get("label"),
            "power_mw": _power(zone.get("power")),
            "capacity_mw": _power(zone.get("capacity")),
            "utilization": zone.get("utilization"),
            "plant_count": zone.get("plant_count"),
            "updated_at": data.get("updated_at"),
            "source_url": zone.get("url"),
        }

    return _attrs


class SwedishWindSensor(
    CoordinatorEntity[SwedishWindCoordinator], SensorEntity
):
    """A sensor backed by the wind power coordinator."""

    _attr_has_entity_name = True
    _unrecorded_attributes = frozenset({"snapshot"})

    def __init__(
        self,
        coordinator: SwedishWindCoordinator,
        description: SensorEntityDescription,
        unique_id: str,
        device_info: DeviceInfo,
        value_fn: Callable[[dict[str, Any]], Any],
        attrs_fn: Callable[[dict[str, Any]], dict[str, Any]] | None = None,
    ) -> None:
        super().__init__(coordinator)
        self.entity_description = description
        self._attr_unique_id = unique_id
        self._attr_device_info = device_info
        self._value_fn = value_fn
        self._attrs_fn = attrs_fn

    @property
    def native_value(self) -> Any:
        """Return the current value."""
        if self.coordinator.data is None:
            return None
        return self._value_fn(self.coordinator.data)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        """Return extra attributes."""
        if self._attrs_fn is None or self.coordinator.data is None:
            return None
        attrs = self._attrs_fn(self.coordinator.data)
        return attrs or None


def _wind_hub_device(
    hass: HomeAssistant, entry: SwedishPowerConfigEntry
) -> dr.DeviceEntry:
    """Return the wind power hub device, creating it if needed."""
    return dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={(DOMAIN, "se_wind")},
        name="Swedish Wind Power",
        manufacturer="Kilowattlas / ENTSO-E",
        model="Swedish wind power – live",
        entry_type=DeviceEntryType.SERVICE,
        configuration_url=WIND_COUNTRY_URL,
    )


async def async_setup_wind_entry(
    hass: HomeAssistant,
    entry: SwedishPowerConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up wind power sensors from a config entry."""
    coordinator = entry.runtime_data.wind
    hub_device = _wind_hub_device(hass, entry)
    hub_info = DeviceInfo(
        identifiers={(DOMAIN, "se_wind")},
        name="Swedish Wind Power",
        manufacturer="Kilowattlas / ENTSO-E",
        model="Swedish wind power – live",
        entry_type=DeviceEntryType.SERVICE,
        configuration_url=WIND_COUNTRY_URL,
    )
    entities: list[SwedishWindSensor] = [
        SwedishWindSensor(
            coordinator,
            WIND_OVERVIEW_DESCRIPTION,
            f"{DOMAIN}_wind_se_overview",
            hub_info,
            lambda snapshot: _power(snapshot.get("total_power")),
            _wind_overview_attrs,
        )
    ]
    for item in WIND_GLOBAL_SENSORS:
        entities.append(
            SwedishWindSensor(
                coordinator,
                item.description,
                f"{DOMAIN}_wind_se_{item.description.key}",
                hub_info,
                item.value_fn,
                item.attrs_fn,
            )
        )

    for zone in HYDRO_ZONES:
        zone_id = zone["id"]
        zone_info = DeviceInfo(
            identifiers={(DOMAIN, f"wind_zone_{zone_id}")},
            name=f"Wind power {zone['code']}",
            manufacturer="Kilowattlas / ENTSO-E",
            model=f"{zone['code']} · {zone['label']}",
            via_device_id=hub_device.id,
            configuration_url=WIND_ZONE_URL.format(zone=zone_id),
        )
        zone_attrs = _zone_attrs(zone_id)
        entities.extend(
            [
                SwedishWindSensor(
                    coordinator,
                    WIND_ZONE_OUTPUT_DESCRIPTION,
                    f"{DOMAIN}_wind_{zone_id}_output",
                    zone_info,
                    lambda snapshot, zone_id=zone_id: _power(
                        (_find_zone(snapshot, zone_id) or {}).get("power")
                    ),
                    zone_attrs,
                ),
                SwedishWindSensor(
                    coordinator,
                    WIND_ZONE_CAPACITY_DESCRIPTION,
                    f"{DOMAIN}_wind_{zone_id}_capacity",
                    zone_info,
                    lambda snapshot, zone_id=zone_id: _power(
                        (_find_zone(snapshot, zone_id) or {}).get("capacity")
                    ),
                    zone_attrs,
                ),
                SwedishWindSensor(
                    coordinator,
                    WIND_ZONE_UTILIZATION_DESCRIPTION,
                    f"{DOMAIN}_wind_{zone_id}_utilization",
                    zone_info,
                    lambda snapshot, zone_id=zone_id: (
                        _find_zone(snapshot, zone_id) or {}
                    ).get("utilization"),
                    zone_attrs,
                ),
                SwedishWindSensor(
                    coordinator,
                    WIND_ZONE_PLANT_COUNT_DESCRIPTION,
                    f"{DOMAIN}_wind_{zone_id}_plant_count",
                    zone_info,
                    lambda snapshot, zone_id=zone_id: (
                        _find_zone(snapshot, zone_id) or {}
                    ).get("plant_count"),
                    zone_attrs,
                ),
            ]
        )

    async_add_entities(entities)
