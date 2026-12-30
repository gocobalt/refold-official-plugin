---
name: rollback-workflow
description: List a Refold workflow's published versions and restore one into the draft (live stays untouched until publish).
argument-hint: "<workflow name or id> [version]"
disable-model-invocation: true
---

# Refold — roll back a workflow

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow, then optionally a version number (the last token when it is a number).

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

No version → `MANAGE_WORKFLOW_VERSION action=LIST_VERSIONS` and show them newest first with
notes, then ask which. With a version → confirm with the user, then `EDIT_WORKFLOW_VERSION action=RESTORE version=<n>` into
the draft; the live version is untouched until `$refold:publish-workflow`. Show what the restored
draft differs in (`read_file /workspace/workflow.ts` before and after).
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
