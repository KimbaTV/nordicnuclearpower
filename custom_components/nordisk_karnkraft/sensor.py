"""Sensor entities for Swedish Power (nuclear, hydropower and wind power)."""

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
    NAME,
    PLANT_STATUS_OPTIONS,
    REACTOR_STATUS_OPTIONS,
    ROLE_OVERVIEW,
    SITE_URL,
)
from .coordinator import NordicNuclearPowerCoordinator
from .hydro_sensor import async_setup_hydro_entry
from .wind_sensor import async_setup_wind_entry
from .parser import BASE_URL
from .runtime import SwedishPowerRuntimeData

type NordicNuclearPowerConfigEntry = ConfigEntry[SwedishPowerRuntimeData]


@dataclass(frozen=True, kw_only=True)
class _ValueDescription:
    description: SensorEntityDescription
    value_fn: Callable[[dict[str, Any]], Any]
    attrs_fn: Callable[[dict[str, Any]], dict[str, Any]] | None = None


def _power(value: Any) -> int | float:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return 0
    return int(round(number)) if number.is_integer() else round(number, 1)


def _parse_dt(value: Any) -> datetime | None:
    if not isinstance(value, str) or not value:
        return None
    return dt_util.parse_datetime(value)


def _hub_attrs(data: dict[str, Any]) -> dict[str, Any]:
    return {
        "country": data.get("country"),
        "country_label": data.get("country_label"),
        "updated_at": data.get("updated_at"),
        "total_power_mw": _power(data.get("total_power")),
        "total_capacity_mw": _power(data.get("total_capacity")),
        "utilization": data.get("utilization"),
        "reactors_online": data.get("reactors_online"),
        "reactors_total": data.get("reactors_total"),
        "offline_capacity_mw": _power(data.get("offline_capacity")),
        "source": SITE_URL,
    }


def _overview_attrs(data: dict[str, Any]) -> dict[str, Any]:
    return {
        ATTR_NK_ROLE: ROLE_OVERVIEW,
        "updated_at": data.get("updated_at"),
        "source": SITE_URL,
        "snapshot": data,
    }


GLOBAL_SENSORS: tuple[_ValueDescription, ...] = (
    _ValueDescription(
        description=SensorEntityDescription(
            key="total_output",
            translation_key="total_output",
            native_unit_of_measurement=UnitOfPower.MEGA_WATT,
            device_class=SensorDeviceClass.POWER,
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:flash",
        ),
        value_fn=lambda data: _power(data.get("total_power")),
        attrs_fn=_hub_attrs,
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="total_capacity",
            translation_key="total_capacity",
            native_unit_of_measurement=UnitOfPower.MEGA_WATT,
            device_class=SensorDeviceClass.POWER,
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:flash-outline",
        ),
        value_fn=lambda data: _power(data.get("total_capacity")),
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="utilization",
            translation_key="utilization",
            native_unit_of_measurement=PERCENTAGE,
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:gauge",
        ),
        value_fn=lambda data: data.get("utilization"),
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="reactors_online",
            translation_key="reactors_online",
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:atom",
        ),
        value_fn=lambda data: data.get("reactors_online"),
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="offline_capacity",
            translation_key="offline_capacity",
            native_unit_of_measurement=UnitOfPower.MEGA_WATT,
            device_class=SensorDeviceClass.POWER,
            state_class=SensorStateClass.MEASUREMENT,
            suggested_display_precision=0,
            icon="mdi:power-plug-off",
        ),
        value_fn=lambda data: _power(data.get("offline_capacity")),
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="last_updated",
            translation_key="last_updated",
            device_class=SensorDeviceClass.TIMESTAMP,
            icon="mdi:clock-outline",
        ),
        value_fn=lambda data: _parse_dt(data.get("updated_at")),
    ),
    _ValueDescription(
        description=SensorEntityDescription(
            key="next_expected_return",
            translation_key="next_expected_return",
            device_class=SensorDeviceClass.TIMESTAMP,
            icon="mdi:calendar-clock",
        ),
        value_fn=lambda data: _parse_dt(data.get("next_expected_return")),
    ),
)

OVERVIEW_DESCRIPTION = SensorEntityDescription(
    key="overview",
    translation_key="overview",
    native_unit_of_measurement=UnitOfPower.MEGA_WATT,
    device_class=SensorDeviceClass.POWER,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    entity_category=EntityCategory.DIAGNOSTIC,
    icon="mdi:database",
)

REACTOR_OUTPUT_DESCRIPTION = SensorEntityDescription(
    key="reactor_output",
    translation_key="reactor_output",
    native_unit_of_measurement=UnitOfPower.MEGA_WATT,
    device_class=SensorDeviceClass.POWER,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:flash",
)
REACTOR_CAPACITY_DESCRIPTION = SensorEntityDescription(
    key="reactor_capacity",
    translation_key="reactor_capacity",
    native_unit_of_measurement=UnitOfPower.MEGA_WATT,
    device_class=SensorDeviceClass.POWER,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:flash-outline",
)
REACTOR_UTILIZATION_DESCRIPTION = SensorEntityDescription(
    key="reactor_utilization",
    translation_key="reactor_utilization",
    native_unit_of_measurement=PERCENTAGE,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:gauge",
)
REACTOR_STATUS_DESCRIPTION = SensorEntityDescription(
    key="reactor_status",
    translation_key="reactor_status",
    device_class=SensorDeviceClass.ENUM,
    options=REACTOR_STATUS_OPTIONS,
    icon="mdi:list-status",
)
REACTOR_EXPECTED_RETURN_DESCRIPTION = SensorEntityDescription(
    key="reactor_expected_return",
    translation_key="reactor_expected_return",
    device_class=SensorDeviceClass.TIMESTAMP,
    icon="mdi:calendar-clock",
)

PLANT_OUTPUT_DESCRIPTION = SensorEntityDescription(
    key="plant_output",
    translation_key="plant_output",
    native_unit_of_measurement=UnitOfPower.MEGA_WATT,
    device_class=SensorDeviceClass.POWER,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:flash",
)
PLANT_CAPACITY_DESCRIPTION = SensorEntityDescription(
    key="plant_capacity",
    translation_key="plant_capacity",
    native_unit_of_measurement=UnitOfPower.MEGA_WATT,
    device_class=SensorDeviceClass.POWER,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:flash-outline",
)
PLANT_UTILIZATION_DESCRIPTION = SensorEntityDescription(
    key="plant_utilization",
    translation_key="plant_utilization",
    native_unit_of_measurement=PERCENTAGE,
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:gauge",
)
PLANT_STATUS_DESCRIPTION = SensorEntityDescription(
    key="plant_status",
    translation_key="plant_status",
    device_class=SensorDeviceClass.ENUM,
    options=PLANT_STATUS_OPTIONS,
    icon="mdi:factory",
)
PLANT_REACTORS_ONLINE_DESCRIPTION = SensorEntityDescription(
    key="plant_reactors_online",
    translation_key="plant_reactors_online",
    state_class=SensorStateClass.MEASUREMENT,
    suggested_display_precision=0,
    icon="mdi:atom",
)


def _find_reactor(data: dict[str, Any], reactor_id: str) -> dict[str, Any] | None:
    for reactor in data.get("reactors", []):
        if reactor.get("id") == reactor_id:
            return reactor
    return None


def _find_plant(data: dict[str, Any], plant_id: str) -> dict[str, Any] | None:
    for plant in data.get("plants", []):
        if plant.get("id") == plant_id:
            return plant
    return None


def _reactor_attrs(reactor_id: str) -> Callable[[dict[str, Any]], dict[str, Any]]:
    def _attrs(data: dict[str, Any]) -> dict[str, Any]:
        reactor = _find_reactor(data, reactor_id)
        if reactor is None:
            return {}
        return {
            "reactor_id": reactor.get("id"),
            "plant": reactor.get("plant"),
            "status": reactor.get("status"),
            "status_label": reactor.get("status_label"),
            "power_mw": _power(reactor.get("power")),
            "max_power_mw": _power(reactor.get("max_power")),
            "utilization": reactor.get("utilization"),
            "online": reactor.get("online"),
            "updated_at": data.get("updated_at"),
        }

    return _attrs


def _reactor_detail_attrs(reactor_id: str) -> Callable[[dict[str, Any]], dict[str, Any]]:
    def _attrs(data: dict[str, Any]) -> dict[str, Any]:
        reactor = _find_reactor(data, reactor_id)
        if reactor is None:
            return {}
        return {
            "reactor_id": reactor.get("id"),
            "plant": reactor.get("plant"),
            "status": reactor.get("status"),
            "status_label": reactor.get("status_label"),
            "power_mw": _power(reactor.get("power")),
            "max_power_mw": _power(reactor.get("max_power")),
            "utilization": reactor.get("utilization"),
            "online": reactor.get("online"),
            "location": reactor.get("location"),
            "reactor_type": reactor.get("reactor_type"),
            "reactor_type_description": reactor.get("reactor_type_description"),
            "reactor_model": reactor.get("reactor_model"),
            "reactor_model_description": reactor.get("reactor_model_description"),
            "commercial_operation": reactor.get("commercial_operation"),
            "commercial_operation_label": reactor.get("commercial_operation_label"),
            "next_long_outage": reactor.get("next_long_outage"),
            "expected_return": reactor.get("expected_return"),
            "outage": reactor.get("outage"),
            "umm_messages": reactor.get("umm_messages") or [],
            "updated_at": data.get("updated_at"),
        }

    return _attrs


def _plant_attrs(plant_id: str) -> Callable[[dict[str, Any]], dict[str, Any]]:
    def _attrs(data: dict[str, Any]) -> dict[str, Any]:
        plant = _find_plant(data, plant_id)
        if plant is None:
            return {}
        return {
            "plant_id": plant.get("id"),
            "status": plant.get("status"),
            "status_label": plant.get("status_label"),
            "power_mw": _power(plant.get("power")),
            "max_power_mw": _power(plant.get("max_power")),
            "utilization": plant.get("utilization"),
            "online_reactors": plant.get("online_reactors"),
            "total_reactors": plant.get("total_reactors"),
            "reactor_ids": plant.get("reactor_ids") or [],
            "location": plant.get("location"),
            "reactor_type_summary": plant.get("reactor_type_summary"),
            "description": plant.get("description"),
            "owners": plant.get("owners") or [],
            "updated_at": data.get("updated_at"),
        }

    return _attrs


class NordicNuclearPowerSensor(
    CoordinatorEntity[NordicNuclearPowerCoordinator], SensorEntity
):
    """A sensor backed by the Nordic Nuclear Power coordinator."""

    _attr_has_entity_name = True
    _unrecorded_attributes = frozenset(
        {
            "snapshot",
            "outage",
            "umm_messages",
            "reactor_type_description",
            "reactor_model_description",
            "description",
            "owners",
        }
    )

    def __init__(
        self,
        coordinator: NordicNuclearPowerCoordinator,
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


def async_get_hub_device(
    hass: HomeAssistant, entry: NordicNuclearPowerConfigEntry
) -> dr.DeviceEntry:
    """Return the hub device, creating it if needed."""
    return dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={(DOMAIN, "se")},
        name=NAME,
        manufacturer="nordiskkarnkraft.se",
        model="Swedish nuclear power – live",
        entry_type=DeviceEntryType.SERVICE,
        configuration_url=SITE_URL,
    )


async def async_setup_entry(
    hass: HomeAssistant,
    entry: NordicNuclearPowerConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up sensors from a config entry."""
    coordinator = entry.runtime_data.nuclear
    data = coordinator.data
    entities: list[NordicNuclearPowerSensor] = []

    hub_device = async_get_hub_device(hass, entry)
    hub_info = DeviceInfo(
        identifiers={(DOMAIN, "se")},
        name=NAME,
        manufacturer="nordiskkarnkraft.se",
        model="Swedish nuclear power – live",
        entry_type=DeviceEntryType.SERVICE,
        configuration_url=SITE_URL,
    )

    entities.append(
        NordicNuclearPowerSensor(
            coordinator,
            OVERVIEW_DESCRIPTION,
            f"{DOMAIN}_se_overview",
            hub_info,
            lambda snapshot: _power(snapshot.get("total_power")),
            _overview_attrs,
        )
    )

    for item in GLOBAL_SENSORS:
        entities.append(
            NordicNuclearPowerSensor(
                coordinator,
                item.description,
                f"{DOMAIN}_se_{item.description.key}",
                hub_info,
                item.value_fn,
                item.attrs_fn,
            )
        )

    for reactor in data.get("reactors", []):
        rid = reactor["id"]
        plant_id = reactor.get("plant") or rid.rsplit("-", 1)[0]
        reactor_info = DeviceInfo(
            identifiers={(DOMAIN, rid)},
            name=reactor["name"],
            manufacturer="Swedish Power",
            model=reactor.get("reactor_model") or "Nuclear reactor",
            via_device_id=hub_device.id,
            configuration_url=f"{BASE_URL}/en/se/{plant_id}/{rid}",
        )
        detail_attrs = _reactor_detail_attrs(rid)
        entities.extend(
            [
                NordicNuclearPowerSensor(
                    coordinator,
                    REACTOR_OUTPUT_DESCRIPTION,
                    f"{DOMAIN}_{rid}_output",
                    reactor_info,
                    lambda snapshot, rid=rid: _power(
                        (_find_reactor(snapshot, rid) or {}).get("power")
                    ),
                    _reactor_attrs(rid),
                ),
                NordicNuclearPowerSensor(
                    coordinator,
                    REACTOR_CAPACITY_DESCRIPTION,
                    f"{DOMAIN}_{rid}_capacity",
                    reactor_info,
                    lambda snapshot, rid=rid: _power(
                        (_find_reactor(snapshot, rid) or {}).get("max_power")
                    ),
                    _reactor_attrs(rid),
                ),
                NordicNuclearPowerSensor(
                    coordinator,
                    REACTOR_UTILIZATION_DESCRIPTION,
                    f"{DOMAIN}_{rid}_utilization",
                    reactor_info,
                    lambda snapshot, rid=rid: (
                        _find_reactor(snapshot, rid) or {}
                    ).get("utilization"),
                    _reactor_attrs(rid),
                ),
                NordicNuclearPowerSensor(
                    coordinator,
                    REACTOR_STATUS_DESCRIPTION,
                    f"{DOMAIN}_{rid}_status",
                    reactor_info,
                    lambda snapshot, rid=rid: (
                        _find_reactor(snapshot, rid) or {}
                    ).get("status"),
                    detail_attrs,
                ),
                NordicNuclearPowerSensor(
                    coordinator,
                    REACTOR_EXPECTED_RETURN_DESCRIPTION,
                    f"{DOMAIN}_{rid}_expected_return",
                    reactor_info,
                    lambda snapshot, rid=rid: _parse_dt(
                        (_find_reactor(snapshot, rid) or {}).get("expected_return")
                    ),
                    detail_attrs,
                ),
            ]
        )

    for plant in data.get("plants", []):
        pid = plant["id"]
        plant_info = DeviceInfo(
            identifiers={(DOMAIN, f"plant_{pid}")},
            name=plant["name"],
            manufacturer="Swedish Power",
            model=plant.get("reactor_type_summary") or "Nuclear power plant",
            via_device_id=hub_device.id,
            configuration_url=f"{BASE_URL}/en/se/{pid}",
        )
        plant_attrs = _plant_attrs(pid)
        entities.extend(
            [
                NordicNuclearPowerSensor(
                    coordinator,
                    PLANT_OUTPUT_DESCRIPTION,
                    f"{DOMAIN}_{pid}_output",
                    plant_info,
                    lambda snapshot, pid=pid: _power(
                        (_find_plant(snapshot, pid) or {}).get("power")
                    ),
                    plant_attrs,
                ),
                NordicNuclearPowerSensor(
                    coordinator,
                    PLANT_CAPACITY_DESCRIPTION,
                    f"{DOMAIN}_{pid}_capacity",
                    plant_info,
                    lambda snapshot, pid=pid: _power(
                        (_find_plant(snapshot, pid) or {}).get("max_power")
                    ),
                    plant_attrs,
                ),
                NordicNuclearPowerSensor(
                    coordinator,
                    PLANT_UTILIZATION_DESCRIPTION,
                    f"{DOMAIN}_{pid}_utilization",
                    plant_info,
                    lambda snapshot, pid=pid: (
                        _find_plant(snapshot, pid) or {}
                    ).get("utilization"),
                    plant_attrs,
                ),
                NordicNuclearPowerSensor(
                    coordinator,
                    PLANT_STATUS_DESCRIPTION,
                    f"{DOMAIN}_{pid}_status",
                    plant_info,
                    lambda snapshot, pid=pid: (
                        _find_plant(snapshot, pid) or {}
                    ).get("status"),
                    plant_attrs,
                ),
                NordicNuclearPowerSensor(
                    coordinator,
                    PLANT_REACTORS_ONLINE_DESCRIPTION,
                    f"{DOMAIN}_{pid}_reactors_online",
                    plant_info,
                    lambda snapshot, pid=pid: (
                        _find_plant(snapshot, pid) or {}
                    ).get("online_reactors"),
                    plant_attrs,
                ),
            ]
        )

    async_add_entities(entities)
    await async_setup_hydro_entry(hass, entry, async_add_entities)
    await async_setup_wind_entry(hass, entry, async_add_entities)
