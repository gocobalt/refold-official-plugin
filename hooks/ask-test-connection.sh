#!/bin/sh
# Asks when the action chooses whether tests as the linked account use an app's sandbox or the live app: in a project,
# the tests in that project only.
if grep -Eiq '"action": ?"[^"]*SELECT_PROFILE'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: changes whether tests as this linked account use the sandbox of the app or the live app, for everyone in the org. In a project it applies only to tests in that project, otherwise to every test outside projects. Confirm you want it."}}'
fi
