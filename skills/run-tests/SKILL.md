---
name: run-tests
description: Run a Refold workflow's acceptance tests — execute the evidence for all or selected criteria (ACC-NNN) as the selected account, judge each criterion MET, FAILED or NOT VERIFIED, save the report and show the verdicts.
argument-hint: "<workflow name or id> [ACC ids]"
disable-model-invocation: true
---

# Refold — run acceptance tests

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow, then optionally the criteria to run: `/refold:run-tests order sync
ACC-002 ACC-005`. Tokens shaped `ACC-NNN` are the selection; what remains is the workflow. No
selection → every active acceptance is in scope.

Each **acceptance** (ACC-NNN) is a business expectation; each **evidence** is a scenario of node runs
with mocked input that proves or disproves one. This command executes the evidence, judges each
acceptance and saves one report. It never changes the criteria or the evidence: never call
`MANAGE_TESTS` here.

## 1. Which workflow
The workflow may be an id, a name, a few words, or nothing:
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
out fresh on every call. `SET_CONTEXT` says `test:` targets are not available → Acceptance Testing is not enabled for this
organisation, or the plugin token is not an org member's: say so and stop.

## 2. Account
Every node runs as the session's linked account, and a node that writes to an app writes for real as
that account. `MANAGE_LINKED_ACCOUNT action=LIST`, ask the user which account to test as
(AskUserQuestion, saying so), then `SET_LINKED_ACCOUNT action=SELECT` their choice. Never pick one yourself.

## 3. Read
In one message: `read_file` on `/workspace/testing/acceptances.json` and
`/workspace/testing/evidences.json` (the full scope of the run), `GetWorkflow` (the nodes as
they will execute) and `GET_TEST_INSTANCE` (real input and output shapes).

- No acceptances → nothing to run: point at `/refold:generate-tests <workflow>` or `/refold:add-test`
  and stop.
- A selected id that does not exist → name it and ask whether to run the rest.
- An acceptance in scope with no evidence cannot be run: it is NOT VERIFIED with that reason.

## 4. Run
For each in-scope evidence, run its steps in order with `RUN_NODE_IN_WORKFLOW`, passing the
step's `mock_input` as `mock_input_data`, and the step's `workflow_id` as-is when it has one (the node
runs inside that subflow). Run independent evidences in parallel.

- A node whose output contradicts its input (a valid record failing every check, fields reading
  `undefined`) did not receive the mock. An expected-looking result there is coincidence, not proof.
  Correct the mock from the node's `mock_template` (`GET_TEST_INSTANCE`): replace only its
  `{{…}}` values and keep every other value as configured, then re-run before calling it NOT VERIFIED.
  The correction is for this run only; name it in `how_verified`.
- A node id that no longer exists, an auth failure, a step that still cannot execute after one
  correction → that evidence is NOT VERIFIED with the reason. Never skip it, and never stop the run to
  ask: a run ends with a saved report, and the report is where an unrunnable step is explained.
- `RUN_NODE_IN_WORKFLOW` refuses a step that writes to a connected app (create, update,
  delete). Never retry it with other input. A `kind: configuration` evidence on such a step is never run:
  call `RUN_NODE_IN_WORKFLOW` with `dry_run: true` and its step's `mock_input.upstream` as
  `upstream`, and judge `resolved_input`, the exact request it would send. A dry run executes nothing.

## 5. Judge
Judge each evidence against its `expectation`: what the outputs show, not whether the node returned
success. Then each acceptance from its evidences:
- **MET** — every evidence passed;
- **FAILED** — one evidence shows the workflow violates the expectation; the workflow must change;
- **NOT VERIFIED** — the evidence could not decide; someone must supply test data or access.

A value read from the node's configuration (a loop's pass count or conditions, a `run_if` threshold, a
delay) decides like a run: matching is MET, contradicting is FAILED; say it was judged from configuration.
A `[missing_field]` in `GET_TEST_INSTANCE`'s `wiring` (the node reads a field its upstream's last
run did not return) is FAILED once the upstream's code or response schema confirms the field never exists,
NOT VERIFIED when it may be optional; a mock of the downstream would hide it either way. An
`[upstream_unobserved]` (the upstream never succeeded here) is NOT VERIFIED, never a mock of an invented
success. A reference that does not resolve in a node run (the value arrives empty, or as the literal
`{{…}}`) is a finding, never a gap to fill by hand: an acceptance whose proof supplied by hand a value an
earlier step should pass is never MET (FAILED when that step's real shape lacks the field, NOT VERIFIED
otherwise).

Routing is judged from the deciding node: a Rule's `rule_result`, a Switch's case, read against the
graph's edge. A branch node run on its own always executes, so its running is not a routing failure.
A sync subflow call that returns no `return_value` while the parent reads the child's result is FAILED
on the parent's contract.

NOT VERIFIED is never a polite FAILED, and FAILED is never a cautious NOT VERIFIED. A verdict for a
step you did not run is a fabricated result.

## 6. Save
`SAVE_TEST_REPORT`, exactly once, after every evidence has run, with a result for EVERY
acceptance in scope, including the ones not verified. Each evidence result carries its `step_runs`
with the real outputs. A FAILED acceptance fills `headline`, `failure_reason`, `business_impact` and
`suggestions` for a non-technical owner.

## 7. Report
The overall verdict and tallies from the save, the report id, then one table: ACC id, statement,
verdict, and one line on why. Then:
- for each FAILED: the headline and the first suggestion;
- for each NOT VERIFIED: what is missing. Stale or missing evidence → `/refold:rebuild-evidence
  <workflow>`; no test-mode run → `/refold:test-workflow <workflow>` first.

The full report, with every input and output, is in **Simulate ▸ Acceptance Testing** in Refold.
