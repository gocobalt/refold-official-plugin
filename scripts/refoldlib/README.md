# refoldlib

The shared, stdlib-only core of every Refold Claude Code plugin. **One copy**
lives here. Each plugin links it as `scripts/refoldlib`, pointing to `../../lib/refoldlib`.
Claude Code copies symlinks that point elsewhere in the same marketplace into the installed plugin, so no plugin vendors it
by hand, and a fix here reaches every plugin.

| Module | Owns |
|---|---|
| `config.py` | `PluginConfig`: `mcp_url` / `mcp_server_id` / `token` from `userConfig` (`CLAUDE_PLUGIN_OPTION_*`, with `REFOLD_*` fallback for shell use). The environment is not configurable: it comes from the token. |
| `session.py` | `ClientSession`: the per-install `X-Refold-Session` id (`REFOLD_SESSION` env override, else `~/.refold/session-id`). |
| `credentials.py` | `Credentials`: a configured plugin token kept fresh in `~/.refold/credentials.json` for the `headersHelper`. With no token configured the plugin signs in through Claude and none is kept. |
| `hooks.py` | `HookEvent` (stdin), `Outcome` (`none` / `context` / `continue_turn`, rendered as exit code + stdout/stderr), and `HookRouter`, which fails open. |
| `log.py` | `debug()`, opt-in via `REFOLD_DEBUG` and written to `~/.refold/plugin.log`. Hooks never print diagnostics to stdout or stderr. |

## A new plugin

```
plugins/<name>/
  .claude-plugin/plugin.json     # name, version, userConfig (mcp_url, mcp_server_id, token)
  .mcp.json                      # url ${user_config.mcp_url}/mcp/plugin/${user_config.mcp_server_id},
                                 # headersHelper → scripts/<cli> session-header (no static Authorization:
                                 # it would switch off Claude's own sign-in)
  skills/<command>/SKILL.md      # the plugin's commands
  hooks/hooks.json               # exec form: python3 ${CLAUDE_PLUGIN_ROOT}/scripts/<cli> hook <name>
  scripts/<cli>                  # handlers only: build a HookRouter, register on_* functions
  scripts/refoldlib -> ../../lib/refoldlib
```

Then add one entry to `plugins/.claude-plugin/marketplace.json`. Tests live in `plugins/tests/`.
