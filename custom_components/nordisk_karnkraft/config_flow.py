"""Config flow for Swedish Power."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import callback

from .const import (
    CONF_COUNTRY,
    CONF_HYDRO_SCAN_INTERVAL,
    CONF_SCAN_INTERVAL,
    CONF_WIND_SCAN_INTERVAL,
    COUNTRY_SE,
    DEFAULT_HYDRO_SCAN_INTERVAL,
    DEFAULT_SCAN_INTERVAL,
    DEFAULT_WIND_SCAN_INTERVAL,
    DOMAIN,
    MAX_HYDRO_SCAN_INTERVAL,
    MAX_SCAN_INTERVAL,
    MAX_WIND_SCAN_INTERVAL,
    MIN_HYDRO_SCAN_INTERVAL,
    MIN_SCAN_INTERVAL,
    MIN_WIND_SCAN_INTERVAL,
    NAME,
)


class SwedishPowerConfigFlow(ConfigFlow, domain=DOMAIN):
    """Handle the initial configuration."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Confirm the country to follow."""
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")

        if user_input is not None:
            return self.async_create_entry(
                title=NAME,
                data={CONF_COUNTRY: user_input.get(CONF_COUNTRY, COUNTRY_SE)},
            )

        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_COUNTRY, default=COUNTRY_SE): vol.In(
                        {COUNTRY_SE: "Sweden"}
                    )
                }
            ),
        )

    @staticmethod
    @callback
    def async_get_options_flow(
        config_entry: ConfigEntry,
    ) -> "SwedishPowerOptionsFlow":
        """Create the options flow."""
        return SwedishPowerOptionsFlow(config_entry)


class SwedishPowerOptionsFlow(OptionsFlow):
    """Allow the user to tune the polling intervals."""

    def __init__(self, config_entry: ConfigEntry) -> None:
        self._config_entry = config_entry

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Manage integration options."""
        if user_input is not None:
            return self.async_create_entry(
                title="",
                data={
                    CONF_SCAN_INTERVAL: int(
                        user_input.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL)
                    ),
                    CONF_HYDRO_SCAN_INTERVAL: int(
                        user_input.get(
                            CONF_HYDRO_SCAN_INTERVAL,
                            DEFAULT_HYDRO_SCAN_INTERVAL,
                        )
                    ),
                    CONF_WIND_SCAN_INTERVAL: int(
                        user_input.get(
                            CONF_WIND_SCAN_INTERVAL,
                            DEFAULT_WIND_SCAN_INTERVAL,
                        )
                    ),
                },
            )

        current_nuclear = int(
            self._config_entry.options.get(
                CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL
            )
        )
        current_hydro = int(
            self._config_entry.options.get(
                CONF_HYDRO_SCAN_INTERVAL, DEFAULT_HYDRO_SCAN_INTERVAL
            )
        )
        current_wind = int(
            self._config_entry.options.get(
                CONF_WIND_SCAN_INTERVAL, DEFAULT_WIND_SCAN_INTERVAL
            )
        )
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_SCAN_INTERVAL, default=current_nuclear): vol.All(
                        vol.Coerce(int),
                        vol.Range(min=MIN_SCAN_INTERVAL, max=MAX_SCAN_INTERVAL),
                    ),
                    vol.Required(
                        CONF_HYDRO_SCAN_INTERVAL, default=current_hydro
                    ): vol.All(
                        vol.Coerce(int),
                        vol.Range(
                            min=MIN_HYDRO_SCAN_INTERVAL,
                            max=MAX_HYDRO_SCAN_INTERVAL,
                        ),
                    ),
                    vol.Required(
                        CONF_WIND_SCAN_INTERVAL, default=current_wind
                    ): vol.All(
                        vol.Coerce(int),
                        vol.Range(
                            min=MIN_WIND_SCAN_INTERVAL,
                            max=MAX_WIND_SCAN_INTERVAL,
                        ),
                    ),
                }
            ),
        )
