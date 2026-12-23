#!/bin/sh
# Asks for every run whose own test_mode is not true. EXECUTE_WORKFLOW needs no action to run.
# The pattern reads the call's own argument, never one inside a nested value; past one level of nesting it asks.
if grep -Ei 'EXECUTE_WORKFLOW"|"action": ?"[^"]*EXECUTE' | grep -Evq '^\{("([^"\\]|\\.)*"|[^]["{}]|[[{]("([^"\\]|\\.)*"|[^]["{}])*[]}])*"tool_input": ?\{("([^"\\]|\\.)*"|[^]["{}]|[[{]("([^"\\]|\\.)*"|[^]["{}])*[]}])*"test_mode": ?true'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Refold: runs the workflow live, against a real linked account. Confirm you want it."}}'
fi
