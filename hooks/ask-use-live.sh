#!/bin/sh
# Asks when a run, a node test or an app call is sent to live connections. MANAGE_EXECUTION runs only with EXECUTE.
if grep -Ei '(EXECUTE_WORKFLOW|RUN_NODE_IN_WORKFLOW|EXECUTE_PHANTOM_NODE)"|"action": ?"[^"]*EXECUTE' | grep -Eq '"use_live": ?true'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: runs this call on the live connections of the apps that are on sandbox, not their sandboxes. Confirm you want it."}}'
fi
