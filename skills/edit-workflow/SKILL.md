---
name: edit-workflow
description: Change an existing Refold workflow — update the spec and code with the smallest diff, verify the changed nodes, leave a draft.
argument-hint: "<workflow name or id> <change>"
disable-model-invocation: true
---

# Refold — edit a workflow

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow first, then the change. Both may be prose ("salesforce contacts
workflow: also sync phone"). No change stated → target the workflow, then ask what to change.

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

## The change

1. The target's `workflow.ts` and `spec.md` are checked out into `/workspace`. If a tool reports the
   workflow was modified outside this chat, `SET_CONTEXT action=refresh` before touching
   the code: never overwrite someone's edit.
2. Read `/workspace/workflow.ts` and `/workspace/spec.md` (`read_file`) before editing.
3. When the change alters behaviour, update `/workspace/spec.md` first, save it with `GEN_DOC`, and ask the exact
   question it returns (`AskUserQuestion` (in another agent, its own way of asking the user), options `Approve` and `Request changes`). Then the code with
   `edit_file` — smallest diff that does the job — and `GENERATE_CODE` (in another agent, with the `confirm_token`
   `GEN_DOC`'s note gave, once the user approved).
4. Verify the changed node(s) with `RUN_NODE_IN_WORKFLOW`; a whole-workflow run only when the
   change touches the trigger or several nodes.

Rules as in `/refold:build`: draft only, ids verbatim, hook lines are gates. Finish with what
changed (file, nodes), what was verified, and that the draft awaits `/refold:publish-workflow`.
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
