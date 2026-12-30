---
name: connect
description: Check the Refold plugin's connection (org, environment, sign-in) and how to sign in again.
argument-hint: "[test | production]"
disable-model-invocation: true
---

# Refold — connection

1. `MANAGE_CONTEXT action=get` — the server answers only with a valid sign-in for an enabled
   org. No Refold tools, or a 401, means the plugin isn't signed in: `/mcp` → `refold` → **Authenticate** (in Codex:
   `codex mcp login refold`; in another agent, sign in to its `refold` MCP server), then pick the workspace and approve in Refold.
2. If `$ARGUMENTS` names an environment (test / production) that differs from the one the session is in,
   tell the user to sign in again (`/mcp` → `refold` → **Re-authenticate**; in Codex, `codex mcp logout refold` then `codex mcp login refold`) and pick that workspace on
   Refold's approval page — it cannot be switched from here.

Report: org, environment, and the fix for anything failing.
