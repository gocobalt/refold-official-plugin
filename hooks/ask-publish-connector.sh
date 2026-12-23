#!/bin/sh
# Asks when the action is PUBLISH. PREVIEW_PUBLISH only reads.
if grep -Eiq '"action": ?"[^"_]*PUBLISH'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: publishes the draft of the connector as a new version, live in this org (a breaking auth change can make its accounts sign in again). Confirm you want it."}}'
fi
