---
name: connect
description: Check the Refold plugin's connection (org, environment, sign-in) and how to sign in again.
argument-hint: "[test | production]"
disable-model-invocation: true
---

# Refold — connection

## Configured connection

```!
python3 "${CLAUDE_PLUGIN_ROOT}/scripts/refold" doctor || true
```

1. `MANAGE_CONTEXT action=get` — the server answers only with a valid sign-in for an enabled
   org. No Refold tools, or a 401, means the plugin isn't signed in: `/mcp` → `refold` → **Authenticate**,
   then pick the workspace and approve in Refold. (An older setup with a plugin token: clear the `token`
   setting with `/plugin configure refold@<marketplace>` and Authenticate, or paste a fresh token.)
2. If `$ARGUMENTS` names an environment (test / production) that differs from the one the session is in,
   tell the user to sign in again (`/mcp` → `refold` → **Re-authenticate**) and pick that workspace on
   Refold's approval page — it cannot be switched from here.

Report: org, environment, MCP server id, session id, and the fix for anything failing.
