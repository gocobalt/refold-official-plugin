---
name: run-node
description: Run one node of a Refold workflow against the connected account and show the request, the response and whether the output matches the spec.
argument-hint: "<workflow name or id> <node name or id> [input JSON or --mock]"
disable-model-invocation: true
---

# Refold — run one node

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow, then the node, then an optional input. All of it may be prose
("salesforce wf get contact"): decide which words name the workflow and which the node; when it is
not obvious, resolve the workflow first and let its node list settle the rest.

## Which workflow
`$ARGUMENTS` may be an id, a name, a few words, or nothing — handle all four:
- a 24-character hex token → that is the id;
- other words → `LIST_WORKFLOWS action=LIST query=<those words>` (name search; drop filler like
  "wf", "workflow", "the", "my"). One hit → use it and say which. Several → show name + id and ask.
  None → retry with the one most distinctive word (usually the app name); still none → say nothing
  matched. Never guess, never take the "closest" one;
- nothing → the session's target (`MANAGE_CONTEXT action=get`); none set → list recent
  workflows (`LIST_WORKFLOWS action=LIST`) and ask which.
Then `SET_CONTEXT target=workflow:<id>` and confirm the name in your reply.

## Which node
The node may be an id, a name, a type ("the Salesforce node", "get contact") or a position ("the
second one"). `GetWorkflow` returns `nodes` (id, name, type) in order — match on any of them.
Exactly one → use its id. Several (e.g. all "Untitled Node") or none → show the list with ids and ask.

## Run it

A linked account must be selected (`MANAGE_LINKED_ACCOUNT action=LIST`, then `SET_LINKED_ACCOUNT action=SELECT` the one
the user confirms — never pick one yourself; `/refold:select-account` does the same). Then
`RUN_NODE_IN_WORKFLOW node_id=<id>`; send the user's input (or a `--mock` sample) as
`mock_input_data`, else let the node read the recorded upstream output.

Show: the outbound request, the response (or the error with its status), and whether the node's
output matches what `/workspace/spec.md` promises. Never run a node for an app the account has not
connected; say so instead. Nothing is published.
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
