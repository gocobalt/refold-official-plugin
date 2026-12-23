#!/bin/sh
# EDIT_PORTAL_BRANDING only sets, so it needs no action. MANAGE_PORTAL_BRANDING asks for SET.
if grep -Eiq 'EDIT_PORTAL_BRANDING"|"action": ?"[^"]*SET'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: changes the colour and logo of the hosted portal of the org. Confirm you want it."}}'
fi
