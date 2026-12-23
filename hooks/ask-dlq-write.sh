#!/bin/sh
# Asks for every action but list and get. A call without one reads, except under the prefixed name of an older server.
# The pattern reads the call's own argument, never one inside a nested value; past one level of nesting it asks.
if grep -Ei '[a-z]_MANAGE_DLQ"|"action": ?"[^"]*[[:alpha:]]' | grep -Eivq '^\{("([^"\\]|\\.)*"|[^]["{}]|[[{]("([^"\\]|\\.)*"|[^]["{}])*[]}])*"tool_input": ?\{("([^"\\]|\\.)*"|[^]["{}]|[[{]("([^"\\]|\\.)*"|[^]["{}])*[]}])*"action": ?"(list|get)"'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: this call changes a recovery queue record and cannot be undone. Confirm you want it."}}'
fi
