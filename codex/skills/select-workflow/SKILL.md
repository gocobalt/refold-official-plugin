---
name: select-workflow
description: Make a Refold workflow the session's target for the builder and mapping tools.
argument-hint: "<workflow name or id>"
disable-model-invocation: true
---

# Refold — select a workflow

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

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

Report the workflow's name, id, project,
build type and apps from the result, and whether its code and spec were checked out into
`/workspace`.
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
