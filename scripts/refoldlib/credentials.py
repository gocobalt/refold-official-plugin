"""Credentials — the plugin's Refold token, kept fresh on disk.

The plugin is configured with a user's **refresh token** (14-day, rotating;
minted by "Build with Claude Code"). Requests need a short-lived **access
token** (1 day). This module turns one into the other and keeps the pair
rolling, in ``~/.refold/credentials.json`` (mode 600), one entry per
deployment:

    {"https://uat.refold.ai": {"seed": <sha of the configured token>,
                               "refresh_token": ..., "access_token": ..., "access_exp": 1790...,
                               "environment": "test"}}

Two writers, one reader contract:

* **Hooks** (SessionStart, Stop) receive the configured token as
  ``CLAUDE_PLUGIN_OPTION_TOKEN`` → :meth:`Credentials.seed` records it (a newly
  configured token restarts the chain) and refreshes if needed.
* The MCP **headersHelper** does NOT receive userConfig (verified), so it only
  ever reads this file → :meth:`Credentials.access_token` (refreshing and
  rotating when the access token is close to expiry).

Refresh: ``GET {mcp_url}/api/v1/auth/access-token`` with ``Bearer <refresh>``
→ ``{"token", "refresh_token"}`` (the endpoint the dashboard uses). The old
refresh token is not revoked by a refresh, so a lost write never locks the
user out; saving the new one keeps the 14-day window rolling.

A token that is not a refresh token (an earlier linked-account token) is used
as-is. With no token configured the plugin signs in through Claude and the entry
holds no token (:meth:`Credentials.forget_token`). Everything fails open: no file,
no network → ``None``. Stdlib only.
"""

from __future__ import annotations

import base64
import contextlib
import hashlib
import json
import os
import tempfile
import time
import urllib.error
import urllib.request
from collections.abc import Callable
from pathlib import Path
from typing import Any

from .log import debug
from .tls import ssl_context

CREDENTIALS_PATH = Path.home() / ".refold" / "credentials.json"
#: Refresh when the access token has less than this left, so a connection
#: opened now survives a long working session.
REFRESH_MARGIN_S = 2 * 3600
REFRESH_PATH = "/api/v1/auth/access-token"
_TIMEOUT_S = 10.0

Refresher = Callable[[str, str], "dict[str, Any] | None"]


def claims(token: str) -> dict[str, Any]:
    """A JWT's payload, unverified (to read ``exp`` / ``is_refresh``). ``{}`` if not a JWT."""
    try:
        part = token.split(".")[1]
        data = json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4)))
        return data if isinstance(data, dict) else {}
    except Exception:  # noqa: BLE001
        return {}


def is_refresh_token(token: str) -> bool:
    return bool(claims(token).get("is_refresh"))


def http_refresh(mcp_url: str, refresh_token: str) -> dict[str, Any] | None:
    """Exchange a refresh token for a new pair. ``None`` on any failure."""
    request = urllib.request.Request(f"{mcp_url.rstrip('/')}{REFRESH_PATH}", headers={"Authorization": f"Bearer {refresh_token}"}, method="GET")
    try:
        with urllib.request.urlopen(request, timeout=_TIMEOUT_S, context=ssl_context() if mcp_url.startswith("https") else None) as resp:  # noqa: S310 — URL from userConfig
            body = json.loads(resp.read().decode() or "{}")
    except (urllib.error.URLError, TimeoutError, ValueError, OSError) as exc:
        debug(f"credentials: refresh failed: {exc!r}")
        return None
    return body if isinstance(body, dict) and body.get("token") else None


def _sha(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()[:24]


class Credentials:
    def __init__(self, path: Path | None = None, refresher: Refresher = http_refresh, now: Callable[[], float] = time.time) -> None:
        self._path = path or CREDENTIALS_PATH
        self._refresher = refresher
        self._now = now

    # ---- file ---------------------------------------------------------------------

    def _load_all(self) -> dict[str, Any]:
        try:
            data = json.loads(self._path.read_text(encoding="utf-8"))
            return data if isinstance(data, dict) else {}
        except (OSError, ValueError):
            return {}

    def _save(self, mcp_url: str, entry: dict[str, Any]) -> None:
        """Write atomically. Each writer gets its OWN temp file: the MCP
        headersHelper and the hooks can refresh at the same time, and a shared
        temp name let their writes interleave into corrupt JSON that then
        replaced the real file (losing the refresh token). The last complete
        write wins; the old refresh token stays valid, so nothing is locked out."""
        data = self._load_all()
        data[mcp_url] = entry
        tmp = ""
        try:
            self._path.parent.mkdir(parents=True, exist_ok=True)
            fd, tmp = tempfile.mkstemp(prefix=f".{self._path.name}.", suffix=".tmp", dir=self._path.parent)  # mode 600
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                json.dump(data, fh)
                fh.flush()
                os.fsync(fh.fileno())
            os.replace(tmp, self._path)
            tmp = ""
        except OSError as exc:
            debug(f"credentials: could not save: {exc!r}")
        finally:
            if tmp:
                with contextlib.suppress(OSError):
                    os.unlink(tmp)

    def entry(self, mcp_url: str) -> dict[str, Any]:
        value = self._load_all().get(mcp_url.rstrip("/"))
        return value if isinstance(value, dict) else {}

    # ---- writers (hooks) ------------------------------------------------------------

    def entries(self) -> dict[str, dict[str, Any]]:
        """Every deployment this machine has credentials for, by MCP url."""
        return {k: v for k, v in self._load_all().items() if isinstance(v, dict)}

    def seed(self, mcp_url: str, token: str, environment: str = "", server_id: str = "") -> str | None:
        """Record the configured token. A token we haven't seen before restarts
        the chain (the user just ran /plugin configure); the same one keeps the
        rotated pair. Refreshes right away when the pair needs it, and returns
        the usable access token (``None`` if none) — one attempt, which the
        caller reuses rather than refreshing again."""
        url, token = mcp_url.rstrip("/"), token.strip()
        if not token:
            return None
        entry = self.entry(url)
        if entry.get("seed") != _sha(token):
            entry = {"seed": _sha(token)}
            if is_refresh_token(token):
                entry["refresh_token"] = token
            else:
                entry["access_token"] = token  # a plain access / linked-account token: used as-is
                entry["static"] = True
        if environment:
            entry["environment"] = environment
        if server_id:
            # A shell without userConfig (``refold doctor``) finds the server here.
            entry["server_id"] = server_id
        self._save(url, entry)
        return self.access_token(url)

    def forget_token(self, mcp_url: str, server_id: str) -> None:
        """The token setting is empty: the plugin signs in through Claude. Drop a pasted token's entry, so
        the headersHelper stops sending it (it would win over Claude's sign-in), and keep only where the
        server is, for a shell without userConfig (``refold doctor``). The environment is the sign-in's:
        the user picks the workspace on Refold's approval page, so none is recorded or sent."""
        url = mcp_url.rstrip("/")
        entry = {"server_id": server_id}
        if entry != self.entry(url):
            self._save(url, entry)

    # ---- reader (headersHelper, hooks) ---------------------------------------------

    def access_token(self, mcp_url: str) -> str | None:
        """A usable access token for this deployment, refreshing and rotating
        when the current one has less than ``REFRESH_MARGIN_S`` left."""
        url = mcp_url.rstrip("/")
        entry = self.entry(url)
        access = str(entry.get("access_token") or "")
        if entry.get("static"):
            return access or None
        expires = float(entry.get("access_exp") or 0)
        if access and expires - self._now() > REFRESH_MARGIN_S:
            return access
        refresh = str(entry.get("refresh_token") or "")
        if not refresh:
            return access if access and expires > self._now() else None
        pair = self._refresher(url, refresh)
        if not pair:
            return access if access and expires > self._now() else None
        new_access = str(pair["token"])
        entry.update(
            access_token=new_access,
            access_exp=float(claims(new_access).get("exp") or self._now() + 3600),
            refresh_token=str(pair.get("refresh_token") or refresh),
        )
        self._save(url, entry)
        debug("credentials: refreshed access token")
        return new_access

    def usable(self, mcp_url: str) -> bool:
        """Whether ``access_token`` could return a token, without refreshing: a static token,
        an unexpired access token, or a refresh token to get one."""
        entry = self.entry(mcp_url)
        if entry.get("static"):
            return bool(entry.get("access_token"))
        return bool(entry.get("refresh_token")) or (bool(entry.get("access_token")) and float(entry.get("access_exp") or 0) > self._now())

    def status(self, mcp_url: str) -> dict[str, str]:
        """A log-safe summary for ``refold doctor``."""
        entry = self.entry(mcp_url)
        if not entry:
            return {"credentials": "none (start Claude Code once so the plugin can set them up)"}
        if entry.get("static"):
            return {"credentials": "static token (no refresh)"}
        left = float(entry.get("access_exp") or 0) - self._now()
        return {
            "credentials": "refresh token set" if entry.get("refresh_token") else "no refresh token",
            "access_token": f"valid for {int(left // 60)} min" if left > 0 else "expired (refreshes on next connect)",
        }


def base_url(mcp_server_url: str) -> str:
    """The deployment base from the MCP URL the headersHelper is given
    (``https://uat.refold.ai/mcp/plugin/<id>`` → ``https://uat.refold.ai``)."""
    marker = "/mcp/plugin/"
    return mcp_server_url.split(marker, 1)[0].rstrip("/") if marker in mcp_server_url else mcp_server_url.rstrip("/")


__all__ = ["Credentials", "CREDENTIALS_PATH", "claims", "is_refresh_token", "http_refresh", "base_url", "REFRESH_MARGIN_S"]
