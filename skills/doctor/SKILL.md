---
name: doctor
description: Diagnose the Refold plugin — sign-in, settings, MCP connection — one line per check with the fix.
disable-model-invocation: true
---

# Refold — doctor

## Plugin connection

```!
python3 "${CLAUDE_PLUGIN_ROOT}/scripts/refold" doctor || true
```

Then call `MANAGE_CONTEXT action=get` to prove the MCP connection works. The plugin signs in through
Claude, so `token: none: signs in through Claude` is the normal state, not a failure. For each failure:

- the Refold tools are not listed at all, or the MCP call gets a 401 → the plugin isn't signed in, or the
  sign-in ended: `/mcp` → `refold` → **Authenticate**. Refold opens in the browser: pick the workspace and approve.
- a 403 saying the plugin is not enabled for the organisation → a Refold admin turns it on for the org.
- `token: missing` and `set_up: no` → the `mcp_server_id` setting was cleared: set it back to `claude` with
  `/plugin configure refold@<marketplace>`.
- `token: set` or `recorded at session start` (an older setup's plugin token) with a 401/403, or
  `access_token: expired` → clear the `token` setting with `/plugin configure refold@<marketplace>`, start a new
  session and Authenticate; or paste a new token from Refold.
- `/mcp` shows another error for the server → share it with the user.

Answer with one line per check: ok, or the fix. Any words after the command are ignored.
