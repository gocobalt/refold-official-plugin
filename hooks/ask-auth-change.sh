#!/bin/sh
# Asks when the action is UPDATE_AUTH or UPDATE_AUTH_PROFILE.
if grep -Eiq '"action": ?"[^"]*UPDATE_AUTH'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: changes the credentials, auth type or scopes that live connections use. Confirm you want it."}}'
fi
