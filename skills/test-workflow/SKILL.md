---
name: test-workflow
description: Run a Refold workflow end to end in test mode with a realistic payload, then reproduce and fix each failing node. Use when asked to test or test-run a workflow; not to diagnose a run that already happened (analyze-execution) or to publish (publish-workflow).
argument-hint: "<workflow name or id> [payload JSON]"
---

# Refold — test a workflow

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow, then an optional payload (JSON after the workflow words). When Claude started
this skill rather than the user typing it, the input may be empty or partial: take the workflow and payload from the
conversation when it names them, and otherwise handle it as below.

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

## Run

1. Make sure an account is selected (`MANAGE_LINKED_ACCOUNT action=LIST` → `SET_LINKED_ACCOUNT action=SELECT` the one
   the user confirms).
2. Payload: the user's JSON if given, else build one from the trigger's schema
   (`GET_AVAILABLE_EVENTS`) — realistic values, never placeholders like "string". Show it.
3. `EXECUTE_WORKFLOW test_mode=true sync_execution=true payload=<…>`. A test
   run is synchronous: the call answers when the run has finished, so there is nothing to poll.
4. For each failing node: `MANAGE_EXECUTION action=GET_NODE_RESPONSE` / `action=GET_ERRORS`
   with the `instance_id`, then `RUN_NODE_IN_WORKFLOW` on that node to reproduce; fix
   (`edit_file` → `GENERATE_CODE`) and re-run. Stop and ask when the fix needs
   something only the user knows (credentials, which account, real ids).

5. When the workflow has acceptances (`SET_CONTEXT target=test:<id>` works and `/workspace/testing/acceptances.json`
   lists some), the run's verdicts belong in a saved report: offer `/refold:run-tests`, which saves one. Don't write
   the results to a file of your own.

Report a table: node, status, what it sent, what came back, fixed or not. The last result decides
whether `/refold:publish-workflow` will proceed. Draft only.
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
