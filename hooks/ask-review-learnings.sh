#!/bin/sh
# Asks for every action but list, one this plugin does not know included.
# The pattern reads the call's own argument, never one inside a nested value; past one level of nesting it asks.
if ! grep -Eiq '^\{("([^"\\]|\\.)*"|[^]["{}]|[[{]("([^"\\]|\\.)*"|[^]["{}])*[]}])*"tool_input": ?\{("([^"\\]|\\.)*"|[^]["{}]|[[{]("([^"\\]|\\.)*"|[^]["{}])*[]}])*"action": ?"list"'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: decides on learning drafts. Approving makes them live for every build in this org, rejecting archives them. Confirm you want it."}}'
fi
