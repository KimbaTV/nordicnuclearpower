"""Sensor entities for Swedish hydropower."""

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
    HYDRO_COUNTRY_URL,
    HYDRO_ZONE_URL,
    HYDRO_ZONES,
    ROLE_HYDRO_OVERVIEW,
)
from .hydro_coordinator import SwedishHydroCoordinator
from .runtime import SwedishPowerRuntimeData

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


def _hydro_hub_attrs(data: dict[str, Any]) -> dict[str, Any]:
    return {
        "country": data.get("country"),
        "country_label": data.get("country_label"),
        "updated_at": data.get("updated_at"),
        "fetched_at": data.get("fetched_at"),
        "total_power_mw": _power(data.get("total_power")),
        "total_capacity_mw": _power(data.get("total_capacity")),
        "utilization": data.get("utilization"),
        "plant_count": data.get("plant_count"),
        "source": data.get("source"),
        "source_url": data.get("source_url"),
    }


def _hydro_overview_attrs(data: dict[str, Any]) -> dict[str, Any]:
    return {
        ATTR_NK_ROLE: ROLE_HYDRO_OVERVIEW,
        "updated_at": data.get("updated_at"),
        "fetched_at": data.get("fetched_at"),
        "source": data.get("source"),
        "source_url": data.get("source_url"),
        "snapshot": data,
    }


HYDRO_GLOBAL_SENSORS: tuple[_ValueDescription, ...] = (
    _ValueDescription(
        description=SensorEntityDescription(
            key="hydro_total_output",
            translation_key="hydro_total_output",
            native_unit_of_measurement=UnitOfPower.MEGA_WATT,
            device_class=SensorDeviceClass.POWER,
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:hydro-power",
        ),
        value_fn=lambda data: _power(data.get("total_power")),
        attrs_fn=_hydro_hub_attrs,
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="hydro_total_capacity",
            translation_key="hydro_total_capacity",
            native_unit_of_measurement=UnitOfPower.MEGA_WATT,
            device_class=SensorDeviceClass.POWER,
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:water-outline",
        ),
        value_fn=lambda data: _power(data.get("total_capacity")),
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="hydro_utilization",
            translation_key="hydro_utilization",
            native_unit_of_measurement=PERCENTAGE,
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:gauge",
        ),
        value_fn=lambda data: data.get("utilization"),
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="hydro_plant_count",
            translation_key="hydro_plant_count",
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:factory",
        ),
        value_fn=lambda data: data.get("plant_count"),
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="hydro_last_updated",
            translation_key="hydro_last_updated",
            device_class=SensorDeviceClass.TIMESTAMP,
            icon="mdi:clock-outline",
        ),
        value_fn=lambda data: _parse_dt(data.get("updated_at")),
    ),
)

HYDRO_OVERVIEW_DESCRIPTION = SensorEntityDescription(
    key="hydro_overview",
    translation_key="hydro_overview",
    native_unit_of_measurement=UnitOfPower.MEGA_WATT,
    device_class=SensorDeviceClass.POWER,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    entity_category=EntityCategory.DIAGNOSTIC,
    icon="mdi:database",
)

HYDRO_ZONE_OUTPUT_DESCRIPTION = SensorEntityDescription(
    key="hydro_zone_output",
    translation_key="hydro_zone_output",
    native_unit_of_measurement=UnitOfPower.MEGA_WATT,
    device_class=SensorDeviceClass.POWER,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:hydro-power",
)
HYDRO_ZONE_CAPACITY_DESCRIPTION = SensorEntityDescription(
    key="hydro_zone_capacity",
    translation_key="hydro_zone_capacity",
    native_unit_of_measurement=UnitOfPower.MEGA_WATT,
    device_class=SensorDeviceClass.POWER,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:water-outline",
)
HYDRO_ZONE_UTILIZATION_DESCRIPTION = SensorEntityDescription(
    key="hydro_zone_utilization",
    translation_key="hydro_zone_utilization",
    native_unit_of_measurement=PERCENTAGE,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:gauge",
)
HYDRO_ZONE_PLANT_COUNT_DESCRIPTION = SensorEntityDescription(
    key="hydro_zone_plant_count",
    translation_key="hydro_zone_plant_count",
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:factory",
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


class SwedishHydroSensor(
    CoordinatorEntity[SwedishHydroCoordinator], SensorEntity
):
    """A sensor backed by the hydropower coordinator."""

    _attr_has_entity_name = True
    _unrecorded_attributes = frozenset({"snapshot"})

    def __init__(
        self,
        coordinator: SwedishHydroCoordinator,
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


def _hydro_hub_device(
    hass: HomeAssistant, entry: SwedishPowerConfigEntry
) -> dr.DeviceEntry:
    """Return the hydropower hub device, creating it if needed."""
    return dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={(DOMAIN, "se_hydro")},
        name="Swedish Hydropower",
        manufacturer="Kilowattlas / ENTSO-E & SMHI",
        model="Swedish hydropower – live",
        entry_type=DeviceEntryType.SERVICE,
        configuration_url=HYDRO_COUNTRY_URL,
    )


async def async_setup_hydro_entry(
    hass: HomeAssistant,
    entry: SwedishPowerConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up hydropower sensors from a config entry."""
    coordinator = entry.runtime_data.hydro
    hub_device = _hydro_hub_device(hass, entry)
    hub_info = DeviceInfo(
        identifiers={(DOMAIN, "se_hydro")},
        name="Swedish Hydropower",
        manufacturer="Kilowattlas / ENTSO-E & SMHI",
        model="Swedish hydropower – live",
        entry_type=DeviceEntryType.SERVICE,
        configuration_url=HYDRO_COUNTRY_URL,
    )
    entities: list[SwedishHydroSensor] = [
        SwedishHydroSensor(
            coordinator,
            HYDRO_OVERVIEW_DESCRIPTION,
            f"{DOMAIN}_hydro_se_overview",
            hub_info,
            lambda snapshot: _power(snapshot.get("total_power")),
            _hydro_overview_attrs,
        )
    ]
    for item in HYDRO_GLOBAL_SENSORS:
        entities.append(
            SwedishHydroSensor(
                coordinator,
                item.description,
                f"{DOMAIN}_hydro_se_{item.description.key}",
                hub_info,
                item.value_fn,
                item.attrs_fn,
            )
        )

    for zone in HYDRO_ZONES:
        zone_id = zone["id"]
        zone_info = DeviceInfo(
            identifiers={(DOMAIN, f"hydro_zone_{zone_id}")},
            name=f"Hydropower {zone['code']}",
            manufacturer="Kilowattlas / ENTSO-E",
            model=f"{zone['code']} · {zone['label']}",
            via_device_id=hub_device.id,
            configuration_url=HYDRO_ZONE_URL.format(zone=zone_id),
        )
        zone_attrs = _zone_attrs(zone_id)
        entities.extend(
            [
                SwedishHydroSensor(
                    coordinator,
                    HYDRO_ZONE_OUTPUT_DESCRIPTION,
                    f"{DOMAIN}_hydro_{zone_id}_output",
                    zone_info,
                    lambda snapshot, zone_id=zone_id: _power(
                        (_find_zone(snapshot, zone_id) or {}).get("power")
                    ),
                    zone_attrs,
                ),
                SwedishHydroSensor(
                    coordinator,
                    HYDRO_ZONE_CAPACITY_DESCRIPTION,
                    f"{DOMAIN}_hydro_{zone_id}_capacity",
                    zone_info,
                    lambda snapshot, zone_id=zone_id: _power(
                        (_find_zone(snapshot, zone_id) or {}).get("capacity")
                    ),
                    zone_attrs,
                ),
                SwedishHydroSensor(
                    coordinator,
                    HYDRO_ZONE_UTILIZATION_DESCRIPTION,
                    f"{DOMAIN}_hydro_{zone_id}_utilization",
                    zone_info,
                    lambda snapshot, zone_id=zone_id: (
                        _find_zone(snapshot, zone_id) or {}
                    ).get("utilization"),
                    zone_attrs,
                ),
                SwedishHydroSensor(
                    coordinator,
                    HYDRO_ZONE_PLANT_COUNT_DESCRIPTION,
                    f"{DOMAIN}_hydro_{zone_id}_plant_count",
                    zone_info,
                    lambda snapshot, zone_id=zone_id: (
                        _find_zone(snapshot, zone_id) or {}
                    ).get("plant_count"),
                    zone_attrs,
                ),
            ]
        )

    async_add_entities(entities)
