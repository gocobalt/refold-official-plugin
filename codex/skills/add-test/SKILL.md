---
name: add-test
description: Add one acceptance criterion to a Refold workflow in the user's own words — only when no existing criterion states the same rule — and build its evidence. Executes nothing.
argument-hint: "<workflow name or id> \"<criterion>\""
disable-model-invocation: true
---

# Refold — add an acceptance test

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow, then the criterion in quotes: `$refold:add-test order sync "an
archived customer is never synced"`. The quoted text is the criterion; what remains is the workflow.

An **acceptance** (ACC-NNN) is one business expectation a business user would recognise. An
**evidence** is a concrete scenario, node runs with mocked input, that proves or disproves it. This
command records the user's criterion as a new acceptance with its evidence. It never changes an
existing acceptance, executes nothing and writes no report.

## 1. Which workflow, which criterion
No criterion (nothing quoted, and the rest is a workflow) → ask the user what the workflow must do and
stop until they answer. Never invent one.

The workflow may be an id, a name, a few words, or nothing:
- a 24-character hex token → that is the id;
- other words → `LIST_WORKFLOWS action=LIST query=<those words>` (drop filler like "wf",
  "workflow", "the", "my"). One hit → use it and say which. Several → show name + id and ask
  (AskUserQuestion (in another agent, its own way of asking the user)). None → retry with the one most distinctive word; still none → say nothing matched.
  Never guess;
- nothing → the session's target (`MANAGE_CONTEXT action=get`); none set → list recent
  workflows (`LIST_WORKFLOWS action=LIST`) and ask which.

Then `SET_CONTEXT target=test:<id>` and confirm the name. It checks the workflow
out fresh on every call. `SET_CONTEXT` says `test:` targets are not available → Acceptance Testing is not enabled for this
organisation, or the plugin token is not an org member's: say so and stop.

## 2. Read
In one message: `read_file` on `/workspace/testing/acceptances.json` and
`/workspace/testing/evidences.json`, `GetWorkflow` (the nodes as they will execute), and
`GET_TEST_INSTANCE` (the last test-mode run: each node's real input and output).

## 3. Already covered?
Compare the criterion with every active acceptance. One that states the SAME rule covers it: name it,
change nothing and stop. "Related", "about the same node" or "close enough" is not the same rule, and
an acceptance that says something else is never the place to put this one.

- A criterion that needs "and" is two rules: record two acceptances.
- An existing acceptance that contradicts it → ask (AskUserQuestion) whether to record it anyway. Never
  edit or delete the existing one here; `$refold:generate-tests <workflow>` revises the set.
- Genuinely ambiguous, where the answer would change the acceptance → ask. Never ask what the spec or
  the user's words already answer.

## 4. Record
One `MANAGE_TESTS` call with one `acceptances` change, `action: create` only, leaving
`acceptance_id` empty for the next ACC-NNN:
- `statement` in the user's terms, as a short title; the detail they gave goes in `description`;
- `source: builder_chat`, `source_ref` quoting what the user said;
- `priority` from what breaks if it is violated.

Record it even when the workflow violates it: a stated requirement the workflow breaks is a failing
test. Never soften it to match what the workflow does now.

## 5. Evidence
No test-mode run → carry on: acceptances come from the spec, not from a run, and a node runs in a test
without one. Build each mock from the node's configured input (`GetWorkflow`), replacing only its
`{{…}}` values, and `GET_RESPONSE_SCHEMA` for an app node's output. Say those mocks are unconfirmed
until `$refold:test-workflow <workflow>` records a run.

Its evidences go in the same call, nested under the create change (`evidences`), for the new
acceptance only. Mock inputs take the shapes `GET_TEST_INSTANCE` observed;
`GET_NODE_INPUT_FIELD_MAPPING` when a node's input shape is unclear,
`GET_RESPONSE_SCHEMA` for a node that has not run. Where the criterion depends on a config
field, make sure an account is selected (`MANAGE_LINKED_ACCOUNT action=LIST` → `SET_LINKED_ACCOUNT action=SELECT` the
one the user confirms; a config read resolves as that account), then `ManageApplicationConfig
action=GET` for the values the field can hold and cover each. Config is read only here.
Each evidence must discriminate: a scenario that passes whether or not the expectation holds proves
nothing.

A write refused because a testing session is running in Refold → tell the user to wait for it to finish
and run the command again. Never work around it.

Not done while `MANAGE_TESTS` answers with `without_evidence` for the new acceptance: author its
evidence in the next call.

## 6. Report
The new ACC id, statement, source, priority and its evidence ids — or the existing acceptance that
already covers the criterion. Nothing ran, so nothing is verified: point the user at **Simulate ▸
Acceptance Testing** in Refold to review it and **Run all**.
