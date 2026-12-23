#!/bin/sh
# Asks when the action deletes.
if grep -Eiq '"action": ?"[^"]*DELETE'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: deletes something that workflows or connected accounts may use. Confirm you want it."}}'
fi
