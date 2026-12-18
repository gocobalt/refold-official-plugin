"""refoldlib — the shared, stdlib-only core of every Refold Claude Code plugin.

One copy lives at ``plugins/lib/refoldlib``; each plugin symlinks it as
``scripts/refoldlib`` (Claude Code dereferences in-marketplace symlinks into the
installed plugin, so nothing is vendored by hand). A plugin writes only its
handlers; everything below is shared:

* ``PluginConfig``  — connection settings from userConfig (``CLAUDE_PLUGIN_OPTION_*``).
* ``ClientSession`` — the per-install ``X-Refold-Session`` id (MCP ``headersHelper``).
* ``Credentials``   — a configured plugin token → a fresh access token, kept rolling in
                      ``~/.refold/credentials.json`` (hooks write, headersHelper reads). With no
                      token the plugin signs in through Claude and no token is kept.
* ``HookRouter`` / ``HookEvent`` / ``Outcome`` — Claude Code's hook protocol.
* ``risky_reason`` / ``on_pre_tool_use`` — which tool calls the user must confirm (PreToolUse).
* ``learning`` — auto learning decided locally: stage triggers, the auto-learning agent's gate and write guard.
* ``debug``         — opt-in log (``REFOLD_DEBUG`` → ``~/.refold/plugin.log``).
"""

from __future__ import annotations

from .config import DEFAULT_MCP_URL, PluginConfig
from .credentials import Credentials, base_url
from .hooks import HookEvent, HookRouter, Outcome
from .log import debug
from . import learning
from .risky import on_pre_tool_use, risky_reason
from .session import ClientSession, record_window

__all__ = ["PluginConfig", "DEFAULT_MCP_URL", "ClientSession", "record_window", "Credentials", "base_url", "HookRouter", "HookEvent", "Outcome", "on_pre_tool_use", "risky_reason", "learning", "debug"]
