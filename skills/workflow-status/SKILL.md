---
name: workflow-status
description: One-screen status of a Refold workflow — draft vs published, versions, recent runs and failures, unset config, last test.
argument-hint: "<workflow name or id>"
disable-model-invocation: true
---

# Refold — workflow status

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

Then, in parallel: `EDIT_WORKFLOW_VERSION action=GET_DRAFT peek_only=true` and
`MANAGE_WORKFLOW_VERSION action=LIST_VERSIONS`;
`MANAGE_EXECUTION action=LIST days=1 include_test_instances=true` (and `action=COUNT`);
`ManageApplicationConfig action=GET` for unset fields (an "absent" error just means no config);
`MANAGE_CONTEXT action=get` for the session's last test result.

Answer in one short table — name + id, draft/published, last publish note, runs/failures (24 h),
unset config, last test — and one line on what to do next. Read only.
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
