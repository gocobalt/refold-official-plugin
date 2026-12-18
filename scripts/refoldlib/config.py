"""PluginConfig — the connection settings every Refold plugin shares.

A Refold plugin reaches the platform through ONE endpoint, the shared plugin
MCP server: ``{mcp_url}/mcp/plugin/{server_id}``. The values come from the plugin's
``userConfig``, which Claude Code exports to hook commands (exec form) as
``CLAUDE_PLUGIN_OPTION_<KEY>``. ``REFOLD_*`` names are a fallback for running
the CLI from a plain shell during development.

``environment`` is sent as ``X-Refold-Environment`` and used by the server only
when the token itself carries no environment (a user's org token may not);
a token's own environment always wins. Stdlib only.
"""

from __future__ import annotations

import os
from collections.abc import Mapping
from dataclasses import dataclass

DEFAULT_MCP_URL = "https://api.refold.ai"
PLUGIN_MOUNT = "/mcp/plugin"


@dataclass(frozen=True)
class PluginConfig:
    mcp_url: str
    server_id: str
    token: str
    environment: str = ""

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> PluginConfig:
        e = env if env is not None else os.environ

        def opt(key: str, fallback: str, default: str = "") -> str:
            return (e.get(f"CLAUDE_PLUGIN_OPTION_{key.upper()}") or e.get(fallback) or default).strip()

        return cls(
            mcp_url=opt("mcp_url", "REFOLD_MCP_URL", DEFAULT_MCP_URL).rstrip("/"),
            server_id=opt("mcp_server_id", "REFOLD_MCP_SERVER_ID"),
            token=opt("token", "REFOLD_MCP_TOKEN"),
            environment=opt("environment", "REFOLD_ENVIRONMENT").lower(),
        )

    @property
    def is_set_up(self) -> bool:
        """Configured with a plugin token (without one, the plugin signs in through Claude)."""
        return bool(self.server_id and self.token)

    @property
    def endpoint(self) -> str:
        """The MCP endpoint (safe to log: no token)."""
        return f"{self.mcp_url}{PLUGIN_MOUNT}/{self.server_id}"

    def redacted(self) -> dict[str, str]:
        return {"endpoint": self.endpoint, "environment": self.environment or "(from token)", "token": "set" if self.token else "missing", "set_up": "yes" if self.is_set_up else "no"}


__all__ = ["PluginConfig", "DEFAULT_MCP_URL", "PLUGIN_MOUNT"]
