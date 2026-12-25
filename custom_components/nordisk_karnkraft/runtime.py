"""Runtime data for the Swedish Power integration."""

from __future__ import annotations

from dataclasses import dataclass

from .coordinator import NordicNuclearPowerCoordinator
from .hydro_coordinator import SwedishHydroCoordinator
from .wind_coordinator import SwedishWindCoordinator


@dataclass
class SwedishPowerRuntimeData:
    """Coordinators owned by one Swedish Power config entry."""

    nuclear: NordicNuclearPowerCoordinator
    hydro: SwedishHydroCoordinator
    wind: SwedishWindCoordinator
