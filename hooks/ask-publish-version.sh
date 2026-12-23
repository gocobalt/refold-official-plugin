#!/bin/sh
# Asks when the action publishes or restores a workflow or mapping version.
if grep -Eiq '"action": ?"[^"]*(PUBLISH|RESTORE)'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: publishes or restores a live version. Confirm you want it."}}'
fi
