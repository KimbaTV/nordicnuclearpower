"""Binary sensors for Swedish Power."""

from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
    BinarySensorEntityDescription,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN
from .coordinator import NordicNuclearPowerCoordinator
from .parser import BASE_URL
from .runtime import SwedishPowerRuntimeData
from .sensor import _find_reactor, _power, async_get_hub_device

type NordicNuclearPowerConfigEntry = ConfigEntry[SwedishPowerRuntimeData]

ONLINE_DESCRIPTION = BinarySensorEntityDescription(
    key="reactor_online",
    translation_key="reactor_online",
    device_class=BinarySensorDeviceClass.RUNNING,
    icon="mdi:power-plug",
)


class NordicReactorOnlineBinarySensor(
    CoordinatorEntity[NordicNuclearPowerCoordinator], BinarySensorEntity
):
    """Whether a reactor is currently in operation."""

    _attr_has_entity_name = True

    def __init__(
        self,
        coordinator: NordicNuclearPowerCoordinator,
        reactor_id: str,
        device_info: DeviceInfo,
    ) -> None:
        super().__init__(coordinator)
        self.entity_description = ONLINE_DESCRIPTION
        self._reactor_id = reactor_id
        self._attr_unique_id = f"{DOMAIN}_{reactor_id}_online"
        self._attr_device_info = device_info

    @property
    def is_on(self) -> bool | None:
        """Return True when the reactor is in operation."""
        if self.coordinator.data is None:
            return None
        reactor = _find_reactor(self.coordinator.data, self._reactor_id)
        if reactor is None:
            return None
        return bool(reactor.get("online"))

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        """Return reactor status details."""
        if self.coordinator.data is None:
            return None
        reactor = _find_reactor(self.coordinator.data, self._reactor_id)
        if reactor is None:
            return None
        return {
            "reactor_id": reactor.get("id"),
            "plant": reactor.get("plant"),
            "status": reactor.get("status"),
            "status_label": reactor.get("status_label"),
            "power_mw": _power(reactor.get("power")),
            "max_power_mw": _power(reactor.get("max_power")),
            "utilization": reactor.get("utilization"),
            "updated_at": self.coordinator.data.get("updated_at"),
        }


async def async_setup_entry(
    hass: HomeAssistant,
    entry: NordicNuclearPowerConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up binary sensors from a config entry."""
    coordinator = entry.runtime_data.nuclear
    data = coordinator.data
    hub_device = async_get_hub_device(hass, entry)
    entities: list[NordicReactorOnlineBinarySensor] = []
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
        entities.append(
            NordicReactorOnlineBinarySensor(coordinator, rid, reactor_info)
        )
    async_add_entities(entities)
