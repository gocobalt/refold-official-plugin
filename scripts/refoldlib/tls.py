"""TLS trust for plugin → Refold HTTPS calls, matching what the OS trusts.

Claude Code (Node) trusts the operating system's certificate store; the
plugin's Python hooks do not by default — python.org / Homebrew Python use
OpenSSL's own CA bundle and ignore the macOS Keychain. So a Refold deployment
whose certificate chains to a locally trusted CA (OrbStack's ``*.orb.local`` in
local dev, a corporate TLS-inspecting proxy, an on-prem internal CA) worked in
Claude Code but failed in the plugin's token refresh with
``CERTIFICATE_VERIFY_FAILED`` (observed 2026-09-28).

:func:`ssl_context` returns the default context plus, in order:

1. ``REFOLD_CA_BUNDLE`` or ``SSL_CERT_FILE`` — an explicit CA bundle, if set;
2. on macOS, the certificates in the user's and system keychains (where a
   local CA like OrbStack's lands) that the OS actually trusts for TLS: each
   one is checked with ``security verify-cert`` — ``find-certificate`` alone
   dumps everything in a keychain, including "Never Trust" and expired
   entries. Apple's own system roots are left to Python's bundle. Cached in
   ``~/.refold/ca-keychain.pem`` for a day.

Verification is never disabled — this only ADDS anchors the OS already
trusts. Stdlib only.
"""

from __future__ import annotations

import contextlib
import os
import ssl
import subprocess
import sys
import tempfile
import time
from functools import lru_cache
from pathlib import Path

from .log import debug

_KEYCHAIN_CACHE = Path.home() / ".refold" / "ca-keychain.pem"
_KEYCHAIN_TTL_S = 24 * 3600
#: Short: this runs inside a hook's time budget (hooks.json timeout).
_SECURITY_TIMEOUT_S = 5
_BEGIN, _END = b"-----BEGIN CERTIFICATE-----", b"-----END CERTIFICATE-----"


def _pem_blocks(pem: bytes) -> list[bytes]:
    blocks = []
    rest = pem
    while (start := rest.find(_BEGIN)) != -1 and (end := rest.find(_END, start)) != -1:
        blocks.append(rest[start : end + len(_END)] + b"\n")
        rest = rest[end + len(_END) :]
    return blocks


def _trusted_for_tls(block: bytes) -> bool:
    """Whether macOS trusts this certificate as a TLS anchor (its trust
    settings, validity) — ``verify-cert`` evaluates the same policy TLS does."""
    fd, path = tempfile.mkstemp(prefix="refold-ca-", suffix=".pem")
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(block)
        return subprocess.run(["security", "verify-cert", "-c", path, "-p", "ssl", "-L"], capture_output=True, timeout=_SECURITY_TIMEOUT_S, check=False).returncode == 0
    finally:
        with contextlib.suppress(OSError):
            os.unlink(path)


def _macos_keychain_bundle() -> str | None:
    """PEM of the user/system-keychain certificates macOS trusts for TLS, cached a day."""
    if sys.platform != "darwin":
        return None
    try:
        if _KEYCHAIN_CACHE.exists() and time.time() - _KEYCHAIN_CACHE.stat().st_mtime < _KEYCHAIN_TTL_S:
            return str(_KEYCHAIN_CACHE) if _KEYCHAIN_CACHE.stat().st_size else None
        out = subprocess.run(["security", "find-certificate", "-a", "-p"], capture_output=True, timeout=_SECURITY_TIMEOUT_S, check=False)
        trusted = b"".join(block for block in _pem_blocks(out.stdout) if _trusted_for_tls(block))
        _KEYCHAIN_CACHE.parent.mkdir(parents=True, exist_ok=True)
        # Own temp file per writer: the headersHelper and a hook can export at
        # the same time, and a shared temp name spliced their writes.
        fd, tmp = tempfile.mkstemp(prefix=f".{_KEYCHAIN_CACHE.name}.", suffix=".tmp", dir=_KEYCHAIN_CACHE.parent)
        try:
            with os.fdopen(fd, "wb") as fh:
                fh.write(trusted)
            os.replace(tmp, _KEYCHAIN_CACHE)
        except OSError:
            with contextlib.suppress(OSError):
                os.unlink(tmp)
            raise
        return str(_KEYCHAIN_CACHE) if trusted else None
    except (OSError, subprocess.SubprocessError) as exc:
        debug(f"tls: keychain export failed: {exc!r}")
        return None


@lru_cache(maxsize=1)
def ssl_context() -> ssl.SSLContext:
    """A verifying SSL context that trusts what the OS trusts."""
    ctx = ssl.create_default_context()
    for bundle in (os.environ.get("REFOLD_CA_BUNDLE"), os.environ.get("SSL_CERT_FILE"), _macos_keychain_bundle()):
        if not bundle:
            continue
        try:
            ctx.load_verify_locations(cafile=bundle)
        except (OSError, ssl.SSLError) as exc:
            debug(f"tls: could not load CA bundle {bundle}: {exc!r}")
    return ctx


__all__ = ["ssl_context"]
