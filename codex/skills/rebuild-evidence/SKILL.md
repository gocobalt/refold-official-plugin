---
name: rebuild-evidence
description: After a Refold workflow changes, rebuild its acceptance-test evidence against the current nodes — fix stale scenarios and add evidence where an acceptance has none — without touching the acceptance criteria. Executes nothing.
argument-hint: "<workflow name or id>"
disable-model-invocation: true
---

# Refold — rebuild acceptance-test evidence

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow whose evidence to rebuild.

Run this after the workflow changed. Its **acceptances** (ACC-NNN, the business criteria) stay exactly
as they are; only its **evidence** (the mocked-run scenarios that prove or disprove each acceptance) is
checked against the nodes as they execute now, then updated, added or removed. This is Prism's
*Rebuild evidence*. It executes nothing and writes no report.

Acceptances are read-only here: `MANAGE_TESTS` takes `evidences` changes only, never an
`acceptances` change. A user who wants a criterion added or changed → `$refold:generate-tests <workflow>`.

## 1. Which workflow
`$ARGUMENTS` may be an id, a name, a few words, or nothing:
- a 24-character hex token → that is the id;
- other words → `LIST_WORKFLOWS action=LIST query=<those words>` (drop filler like "wf",
  "workflow", "the", "my"). One hit → use it and say which. Several → show name + id and ask
  (AskUserQuestion (in another agent, its own way of asking the user)). None → retry with the one most distinctive word; still none → say nothing matched.
  Never guess;
- nothing → the session's target (`MANAGE_CONTEXT action=get`); none set → list recent
  workflows (`LIST_WORKFLOWS action=LIST`) and ask which.

Then `SET_CONTEXT target=test:<id>` and confirm the name. Its notices list
the testing playbooks (`[testing-playbooks]`): read the one that answers your question before you author or
judge evidence. It checks the workflow
out fresh on every call, so what you read next is the workflow as it is now. `SET_CONTEXT` says `test:` targets are
not available → Acceptance Testing is not enabled for this organisation, or the plugin token is not an org
member's: say so and stop.

## 2. Read
In one message: `read_file` on `/workspace/testing/acceptances.json` and
`/workspace/testing/evidences.json`, `GetWorkflow` (the nodes as they will execute),
`read_file` on `/workspace/mapping.json` if it was checked out, and `GET_TEST_INSTANCE`
(the last test-mode run: each node's real input and output).

- No acceptances → nothing to rebuild: say so, point at `$refold:generate-tests <workflow>` and stop.
- No test-mode run → carry on: acceptances come from the spec, not from a run, and a node runs in a test
  without one. Build each mock from the node's configured input (`GetWorkflow`), replacing only its
  `{{…}}` values, and `GET_RESPONSE_SCHEMA` for an app node's output. Say those mocks are unconfirmed
  until `$refold:test-workflow <workflow>` records a run.
- The run can predate the change. A node `GetWorkflow` lists that the run has no entry for has
  no observed shape: take it from `GET_RESPONSE_SCHEMA`, and note the node for the report.

## 3. Check each evidence
For every active acceptance, check its evidence against the current nodes:
- every step's node id still exists;
- its `mock_input` is the node's current `mock_template` (`GET_TEST_INSTANCE`) with only the
  `{{…}}` values replaced: the same field names, and every other value as the node is configured now.
  `MANAGE_TESTS` refuses a step that differs;
- it still discriminates: a scenario that passes whether or not the expectation holds proves nothing;
- it has 1-3 steps; more is stale;
- where a config field steers behaviour, every value it offers is still covered: a value added since
  has no evidence behind it. Make sure an account is selected (`MANAGE_LINKED_ACCOUNT
  action=LIST` → `SET_LINKED_ACCOUNT action=SELECT` the one the user confirms; a config read resolves as that account), then
  `ManageApplicationConfig action=GET` for the values. Config is read only here.

An evidence that passes every check is left alone.

## 4. Rebuild
`MANAGE_TESTS` with `evidences` changes, batching each acceptance's changes into one call:
- **update** a stale evidence with its FULL body, keeping its id;
- **create** evidence for an acceptance that has none;
- **delete** only an evidence that can no longer discriminate anything, and replace rather than delete
  where you can: an acceptance left with no evidence can only be reported *Not verified*.

An acceptance the change made obsolete (it names behaviour the workflow no longer has) → leave it and
its evidence as they are and list it for the report. A requirement the workflow now violates is a
failing test, not a stale acceptance: its evidence must keep showing the violation.

A write refused because a testing session is running in Refold → tell the user to wait for it to finish
and run the command again. Never work around it.

## 5. Report
One table: EV id, ACC id, kept / updated / added / deleted, and why. Then:
- any acceptance still without evidence, and why;
- any acceptance that looks obsolete after the change → review it with `$refold:generate-tests <workflow>`;
- the nodes the last test-mode run did not cover, whose mocks came from `GET_RESPONSE_SCHEMA` →
  re-running `$refold:test-workflow <workflow>` would make their evidence more reliable.

Nothing ran, so nothing is verified: point the user at **Simulate ▸ Acceptance Testing** in Refold to
**Run all**.
