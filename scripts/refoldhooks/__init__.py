"""refoldhooks — what the refold plugin's hooks and headersHelper run, as regular files. Stdlib only.

refold-admin links ``hooks``, ``log`` and ``risky`` from its ``scripts/refoldlib``: keep them stdlib-only.
``session`` is imported where it is used: it costs every other hook ~10 ms.
"""

from __future__ import annotations

from . import learning
from .hooks import HookEvent, HookRouter, Outcome
from .risky import on_pre_tool_use, risky_reason

__all__ = ["HookEvent", "HookRouter", "Outcome", "on_pre_tool_use", "risky_reason", "learning"]
