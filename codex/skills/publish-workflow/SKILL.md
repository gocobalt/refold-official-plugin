---
name: publish-workflow
description: Publish a Refold workflow draft after checking its last test run and getting the user's explicit yes — the only command that leaves draft-only. Use when asked to publish a workflow or put its draft live; not to test it (test-workflow).
argument-hint: "<workflow name or id> [version note]"
---

# Refold — publish a workflow

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow, then an optional version note (the words after the workflow). When Claude started
this skill rather than the user typing it, the input may be empty or partial: take the workflow from the conversation
when it names one, and otherwise handle it as below. The request to publish, from the user or another skill, is
never step 2's yes: ask for it every time.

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

## Gate, confirm, publish

1. `EDIT_WORKFLOW_VERSION action=GET_DRAFT` and `MANAGE_EXECUTION action=LIST
   days=1 include_test_instances=true`: if the latest test run of this draft failed, or none exists,
   stop and point at `$refold:test-workflow`.
2. Show what will go live (draft vs current published version, the note — ask for one if none was
   given) and ask for an explicit yes with `AskUserQuestion` (in another agent, its own way of asking the user) (one yes/no question; or ask in the
   conversation). No yes, no publish.
3. `EDIT_WORKFLOW_VERSION action=PUBLISH description=<note>`. Report the new version.

Never publish from any other command, and never without step 2.
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
