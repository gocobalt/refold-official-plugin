---
name: mapping-status
description: Status of a Refold workflow's field mapping — current policy, mapped and unmapped fields, versions.
argument-hint: "<workflow name or id>"
disable-model-invocation: true
context: fork
agent: refold:mapper
background: false
---

# Refold — mapping status

In an agent without the `refold:mapper` subagent, do this yourself, following the rules in this plugin's `agents/mapper.md`.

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

Then `ls /workspace`: `mapping.json` is the current policy (read it with `read_file`;
its header carries the policy id when it was finalized). With a policy id,
`MANAGE_MAPPING_VERSION action=LIST_VERSIONS policy_id=<id>` for its versions. No
`mapping.json` → there is no mapping on this workflow yet; say so and point at `$refold:build-mapping`.

Answer with: workflow (name + id), policy id, mapped field count, unmapped destination fields by
name, the version list (newest first). Read only.
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
