"""Fetch a URL that came from outside the plugin (a prospect's site, a logo link, a configured server) safely.

``urllib.request.urlopen`` on its own opens ``file://`` and ``ftp://`` URLs and follows a redirect to any host,
so a link someone else wrote could make the plugin read a local file or call an address on the user's own
network (a router page, a cloud metadata endpoint). :func:`open_url` builds an opener with only the HTTP(S)
handlers and checks **every hop**, the first URL and each redirect, before it is requested:

- the scheme is ``https`` (or ``http`` too when ``allow_http``);
- unless ``allow_private``, every address the host resolves to is public: not loopback, private, link-local,
  shared, reserved or multicast.

The server is still trusted to answer for its own name between the check and the request; this guards a CLI on a
person's laptop, not a multi-tenant service. Stdlib only.
"""

from __future__ import annotations

import ipaddress
import socket
import urllib.request
from urllib.parse import urlsplit

from .tls import ssl_context

DEFAULT_HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; refold plugin)", "Accept": "*/*"}


class UnsafeURL(ValueError):
    """The URL (or a redirect it led to) is not one the plugin may fetch."""


def _public(host: str) -> bool:
    try:
        infos = socket.getaddrinfo(host, None, proto=socket.IPPROTO_TCP)
    except (socket.gaierror, UnicodeError):
        return True  # unresolvable: the request itself fails, nothing is reached
    for info in infos:
        ip = ipaddress.ip_address(str(info[4][0]).split("%")[0])
        if getattr(ip, "ipv4_mapped", None):
            ip = ip.ipv4_mapped
        if not ip.is_global or ip.is_multicast:
            return False
    return True


def check_url(url: str, *, allow_http: bool = False, allow_private: bool = False) -> None:
    """Raise :class:`UnsafeURL` unless ``url`` may be fetched under these rules."""
    parts = urlsplit(url)
    schemes = ("https", "http") if allow_http else ("https",)
    if parts.scheme not in schemes:
        raise UnsafeURL(f"only {' or '.join(schemes)} URLs are fetched")
    if not parts.hostname:
        raise UnsafeURL("the URL has no host")
    if not allow_private and not _public(parts.hostname):
        raise UnsafeURL("the URL points at a private, local or reserved address")


class _CheckedRedirects(urllib.request.HTTPRedirectHandler):
    def __init__(self, allow_http: bool, allow_private: bool) -> None:
        super().__init__()
        self.allow_http, self.allow_private = allow_http, allow_private

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check_url(newurl, allow_http=self.allow_http, allow_private=self.allow_private)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def open_url(
    url: str,
    *,
    method: str = "GET",
    data: bytes | None = None,
    headers: dict | None = None,
    timeout: float = 10,
    allow_http: bool = False,
    allow_private: bool = False,
):
    """An open response for ``url`` (use it as a context manager). Raises :class:`UnsafeURL`, or urllib's errors."""
    check_url(url, allow_http=allow_http, allow_private=allow_private)
    handlers = [
        urllib.request.HTTPSHandler(context=ssl_context()),
        _CheckedRedirects(allow_http, allow_private),
        urllib.request.HTTPDefaultErrorHandler(),
        urllib.request.HTTPErrorProcessor(),
    ]
    if allow_http:
        handlers.append(urllib.request.HTTPHandler())
    opener = urllib.request.OpenerDirector()
    for handler in handlers:
        opener.add_handler(handler)
    request = urllib.request.Request(url, data=data, method=method, headers={**DEFAULT_HEADERS, **(headers or {})})
    return opener.open(request, timeout=timeout)
