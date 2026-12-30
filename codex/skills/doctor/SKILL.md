---
name: doctor
description: Diagnose the Refold plugin — sign-in and MCP connection — one line per check with the fix.
disable-model-invocation: true
---

# Refold — doctor

Call `MANAGE_CONTEXT action=get` to prove the MCP connection works. The plugin signs in through the agent
itself (`/mcp` → `refold` → **Authenticate**; in Codex, `codex mcp login refold`); it holds no token of its own. For each failure:

- the Refold tools are not listed at all, or the MCP call gets a 401 → the plugin isn't signed in, or the
  sign-in ended: `/mcp` → `refold` → **Authenticate** (in Codex: `codex mcp login refold`; in another agent, sign in to its
  `refold` MCP server). Refold opens in the browser: pick the workspace and approve.
- a 403 saying the plugin is not enabled for the organisation → a Refold admin turns it on for the org.
- `/mcp` shows another error for the server → share it with the user.

Answer with one line per check: ok, or the fix. Any words after the command are ignored.
