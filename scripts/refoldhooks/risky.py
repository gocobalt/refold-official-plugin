"""Which Refold tool calls Claude Code must confirm with the user, even when the tool is allowlisted.

Covers the calls that cannot be undone or that change what runs live (a test keeps them listed), and a
test run, node test or app call sent with ``use_live``, which takes an app that is on sandbox to its live
connection. The server cannot see the user's request on a plugin call, so the confirmation happens here,
where the user is. Stdlib only.
"""

from __future__ import annotations

from typing import Any

from .hooks import HookEvent, Outcome

# Always confirm: irreversible, or they leave the platform.
_ALWAYS = frozenset(
    {
        "RETRY_DLQ_MESSAGES",
        "RETRY_NODE",
        "resolve_dlq_message",
        "update_dlq_message",
        "set_dlq_analyses",
        "RUN_DESTINATION_WORKFLOW",
    }
)
# Confirm only the actions that change what runs live.
_VERSIONED = frozenset({"MANAGE_WORKFLOW_VERSION", "MANAGE_MAPPING_VERSION"})
# The tools that run on an app's sandbox while it is on sandbox; ``use_live`` sends one call live instead.
_SANDBOX_TOOLS = frozenset({"MANAGE_EXECUTION", "RUN_NODE_IN_WORKFLOW", "EXECUTE_PHANTOM_NODE"})

# A write half runs its read half's catalog tool, whose actions the checks below read
# (``plugin_mcp/tools/splits.py``; a test keeps them in step).
_WRITE_HALVES = {
    "SET_CONTEXT": "MANAGE_CONTEXT",
    "EXECUTE_WORKFLOW": "MANAGE_EXECUTION",
    "EDIT_WORKFLOW_VERSION": "MANAGE_WORKFLOW_VERSION",
    "EDIT_MAPPING_VERSION": "MANAGE_MAPPING_VERSION",
    "EDIT_DLQ": "MANAGE_DLQ",
    "EDIT_PILOT": "MANAGE_PILOT",
    "SET_LINKED_ACCOUNT": "MANAGE_LINKED_ACCOUNT",
    "EDIT_PROJECT": "MANAGE_PROJECT",
    "EDIT_PORTAL_BRANDING": "MANAGE_PORTAL_BRANDING",
    "SAVE_TEST_REPORT": "MANAGE_TEST_REPORT",
    "COPY_WORKFLOW": "LIST_WORKFLOWS",
    "SET_APPLICATIONS": "SELECT_APPLICATIONS",
    "EditAction": "ManageAction",
    "EditConnector": "ManageConnector",
    "EditWebhookTrigger": "ManageWebhookTrigger",
    "EditApplicationConfig": "ManageApplicationConfig",
    "REVIEW_APP_STUDIO_CANDIDATES": "APP_STUDIO_CANDIDATES",
    "EDIT_APP_STUDIO_RUN": "APP_STUDIO_RUN",
}
# The action the server fills in when a call names none, where it decides a confirmation.
_DEFAULT_ACTION = {"EXECUTE_WORKFLOW": "EXECUTE", "EDIT_PORTAL_BRANDING": "SET", "MANAGE_DLQ": "LIST"}
_DLQ_READS = frozenset({"LIST", "GET"})

# An older server prefixed each tool with its surface (``builder_MANAGE_EXECUTION``); Brain still forwards
# such names from a namespace on an older release.
_LEGACY_SURFACES = ("analysis", "app_studio", "builder", "connector", "mapping", "project", "test_cases", "testing")


def _split_tool_name(tool_name: str) -> tuple[str, str]:
    """``mcp__plugin_refold_refold__EditAction`` → ``("", "EditAction")``; an older server's
    ``…__connector_ManageAction`` → ``("connector", "ManageAction")``."""
    name = tool_name.rsplit("__", 1)[-1]
    for surface in _LEGACY_SURFACES:
        if name.startswith(f"{surface}_") and len(name) > len(surface) + 1:
            return surface, name[len(surface) + 1 :]
    return "", name


def catalog_name(tool_name: str) -> str:
    """The catalog tool a call runs: ``…__EditAction`` → ``ManageAction``, ``…__read_file`` → ``read_file``."""
    name = _split_tool_name(tool_name)[1]
    return _WRITE_HALVES.get(name, name)


def risky_reason(tool_name: str, args: dict[str, Any] | None) -> str | None:
    """Why this call needs the user's OK, or None when it does not."""
    (surface, wire), args = _split_tool_name(tool_name), args or {}
    tool = _WRITE_HALVES.get(wire, wire)
    # Stripped before the default: the server reads a blank action as none and fills in the write half's own.
    action = str(args.get("action") or "").strip().upper() or ("" if surface else _DEFAULT_ACTION.get(wire, ""))
    if tool in _ALWAYS or (tool == "MANAGE_DLQ" and action not in _DLQ_READS):
        return f"Refold: {wire} cannot be undone. Confirm you want it."
    if tool == "REVIEW_LEARNINGS" and action != "LIST":  # any verb but the read asks, known to this plugin or not
        items = args.get("items")
        count = len(items) if isinstance(items, list) else 0
        does = {"APPROVE": "approves them for every build in this org", "REJECT": "archives them"}.get(action, "decides on them")
        return f"Refold: {action.lower() or 'review'} {count} learning drafts: {does}. Confirm you want it."
    if tool == "ManageConnector" and action == "PUBLISH":
        return "Refold: publishes the connector's draft as a new version, live in this org (a breaking auth change can make its accounts sign in again). Confirm you want it."
    if tool == "ManageConnector" and action == "UPDATE_AUTH":
        return "Refold: replaces the credentials, auth type or scopes an app's live connections use. Confirm you want it."
    if tool == "ManageConnector" and action == "UPDATE_AUTH_PROFILE":
        return "Refold: changes a credential set, or which one is the default, that live connections use. Confirm you want it."
    if tool == "ManageConnector" and action == "DELETE_AUTH_PROFILE":
        return "Refold: deletes a credential set a connector connects with. Confirm you want it."
    if tool == "ManageConnector" and action == "DELETE_POLLING_TRIGGER":
        return "Refold: deletes a connector polling trigger and stops every workflow polling it. Confirm you want it."
    if tool == "MANAGE_LINKED_ACCOUNT" and action == "CONNECT":
        return "Refold: creates a connect link for the selected account to authenticate an app. Confirm you want it."
    if tool == "MANAGE_LINKED_ACCOUNT" and action == "CREATE":
        return "Refold: creates a linked account in the org. Confirm you want it."
    if tool == "MANAGE_PROJECT" and action == "PUBLISH":
        return "Refold: publishes the project to its customers' portal. Confirm you want it."
    if tool == "MANAGE_PROJECT" and action == "SET_PAGES":
        return "Refold: replaces the project's pages. Confirm you want it."
    if tool == "MANAGE_PROJECT" and action == "IMPORT_WORKFLOW":
        return "Refold: imports a workflow into the project. Confirm you want it."
    if tool == "MANAGE_PORTAL_BRANDING" and action == "SET":
        return "Refold: changes the org's hosted portal colour and logo. Confirm you want it."
    if tool == "ManageAction" and action == "DELETE":
        return "Refold: deletes a connector action that workflows may run. Confirm you want it."
    if tool == "ManageWebhookTrigger" and action == "DELETE":
        return "Refold: deletes a connector webhook trigger that workflows may start on. Confirm you want it."
    if tool == "ManageApplicationConfig" and action == "DELETE_FIELD":
        return "Refold: deletes a config field every account uses. Confirm you want it."
    if tool == "MANAGE_EXECUTION" and action == "EXECUTE" and args.get("test_mode") is not True:
        return "Refold: runs the workflow live, against a real linked account. Confirm you want it."
    # MANAGE_EXECUTION's other actions run nothing, and the server ignores use_live on them.
    # App Studio has no sandbox (its calls run live) and takes no use_live: only its own prefixed name proves a call
    # runs there. Never an argument: the server ignores an app target a sign-in can't use and runs the call live.
    live = tool in _SANDBOX_TOOLS and args.get("use_live") is True and surface != "app_studio"
    if live and (tool != "MANAGE_EXECUTION" or action == "EXECUTE"):
        return "Refold: runs this call on the live connections of the apps that are on sandbox, not their sandboxes. Confirm you want it."
    if tool in _VERSIONED and action in {"PUBLISH", "RESTORE"}:
        return f"Refold: {'publishes' if action == 'PUBLISH' else 'restores'} a live version. Confirm you want it."
    return None


def on_pre_tool_use(event: HookEvent) -> Outcome:
    """PreToolUse: a risky Refold call is confirmed with the user, even when the tool is allowlisted."""
    tool_input = event.raw.get("tool_input")
    reason = risky_reason(str(event.raw.get("tool_name") or ""), tool_input if isinstance(tool_input, dict) else None)
    return Outcome.ask(reason) if reason else Outcome.none()


__all__ = ["catalog_name", "on_pre_tool_use", "risky_reason"]
