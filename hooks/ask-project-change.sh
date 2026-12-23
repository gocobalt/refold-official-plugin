#!/bin/sh
# Asks when the action changes what the customers of a project see.
if grep -Eiq '"action": ?"[^"]*(PUBLISH|SET_PAGES|IMPORT_WORKFLOW)'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: publishes the project to its customer portal, replaces its pages or imports a workflow into it. Confirm you want it."}}'
fi
