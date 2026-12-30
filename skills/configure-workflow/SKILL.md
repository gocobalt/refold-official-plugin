---
name: configure-workflow
description: Show and set a Refold workflow's application config fields (the values the code reads at run time) — only to what the user gives.
argument-hint: "<workflow name or id> [field=value …]"
disable-model-invocation: true
---

# Refold — configure a workflow

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow, then optional `field=value` pairs.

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

## Config

`EditApplicationConfig action=GET_OR_CREATE` (the fields and their values) and
`GET_TEMPLATE_CONTEXT` for the template variables the code references. Show a table: field,
type, set or unset, used by which node. Change a field only when the user named it: `EditApplicationConfig action=SET_VALUE
data_slot_id=<the field's id> value=<exactly the value given>` — config values belong to the user, never a guessed default, never
hardcoded into the code. If the tool says this build has no config surface (embed / project), say
where the values live instead (workflow inputs, environment variables).
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
