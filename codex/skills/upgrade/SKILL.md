---
name: upgrade
description: Update the Refold plugin to the version your Refold deployment serves, in Claude Code or Codex.
disable-model-invocation: true
---

# Refold — upgrade the plugin

Update this plugin from the Refold deployment it is connected to. Work out which agent you are running in,
show the user the commands, then run them.

1. **The deployment and versions.** Read the plugin's MCP manifest at the plugin root: in Claude Code
   `${CLAUDE_PLUGIN_ROOT}/.mcp.json` (in another agent, such as Codex, `mcp.json`: `../../mcp.json` from this skill). Its
   one server's `url` is `<deployment>/mcp/plugin/<id>`, so `<deployment>` is everything before `/mcp/plugin/`. The installed
   version is in `.claude-plugin/plugin.json` (Claude Code) or `.codex-plugin/plugin.json` (Codex), beside
   that manifest. The latest is the `refold` plugin's `version` in
   `curl -fsSL <deployment>/mcp/plugin/_catalog/marketplace.json`. Same version → say it is up to date and stop.

2. **Claude Code.** `claude plugin list` names the install as `refold@<marketplace>`. Run:

   ```
   claude plugin marketplace update <marketplace>
   claude plugin update refold@<marketplace>
   ```

   Then tell the user to restart Claude Code to load the new version.

3. **Codex.** When `codex plugin list` names the install `refold@refold-official` (installed from GitHub), run:

   ```
   codex plugin marketplace upgrade refold-official
   codex plugin add refold@refold-official
   ```

   Otherwise run:

   ```
   curl -fsSL <deployment>/mcp/plugin/_catalog/codex-install.sh | sh -s -- upgrade
   ```

   Either keeps the sign-in. Then tell the user to start a new Codex session.

4. **Another agent.** Say that updates there come from wherever the plugin was installed, and stop.

Report the version before and after. Any words after the command are ignored.
