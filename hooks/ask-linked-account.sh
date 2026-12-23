#!/bin/sh
# Asks when the action is CONNECT or CREATE. WAIT_FOR_CONNECTION only waits.
if grep -Eiq '"action": ?"[^"_]*(CONNECT|CREATE)'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: creates a linked account in the org, or a link for one to connect an app. Confirm you want it."}}'
fi
