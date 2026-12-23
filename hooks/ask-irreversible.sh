#!/bin/sh
# Tools that cannot be undone, whatever their arguments: hooks.json names them.
printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: this call cannot be undone. Confirm you want it."}}'
