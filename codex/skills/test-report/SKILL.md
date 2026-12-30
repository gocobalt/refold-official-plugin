---
name: test-report
description: Show a Refold workflow's latest acceptance-test report, or a named one — the verdict per criterion (ACC-NNN) and what changed since the previous run. Read only.
argument-hint: "<workflow name or id> [report id]"
disable-model-invocation: true
---

# Refold — acceptance test report

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow, then optionally a report id. No report id → the latest completed
report.

A report holds one verdict per **acceptance** (ACC-NNN, a business expectation): MET, FAILED or NOT
VERIFIED, from a run in Refold (**Run all**) or `$refold:run-tests`. Read only: never call
`MANAGE_TESTS`, `RUN_NODE_IN_WORKFLOW` or `SAVE_TEST_REPORT`, and `MANAGE_TEST_REPORT` only
with `action: get`.

## 1. Which workflow, which report
A workflow id and a report id are both 24-character hex tokens:
- two of them → the workflow, then the report;
- one with other words → the words are the workflow, the token is the report;
- one alone → the workflow. If `SET_CONTEXT` finds no such workflow, it is a report id for
  the session's target.

The workflow may be an id, a name, a few words, or nothing:
- other words → `LIST_WORKFLOWS action=LIST query=<those words>` (drop filler like "wf",
  "workflow", "the", "my"). One hit → use it and say which. Several → show name + id and ask
  (AskUserQuestion (in another agent, its own way of asking the user)). None → retry with the one most distinctive word; still none → say nothing matched.
  Never guess;
- nothing → the session's target (`MANAGE_CONTEXT action=get`); none set → list recent
  workflows (`LIST_WORKFLOWS action=LIST`) and ask which.

Then `SET_CONTEXT target=test:<id>` and confirm the name. `SET_CONTEXT` says `test:` targets
are not available → Acceptance Testing is not enabled for this organisation, or the plugin token is not an org
member's: say so and stop.

## 2. Read
In one message: `MANAGE_TEST_REPORT` with `action: get` (and `report_id` when one was given) and `read_file`
on `/workspace/testing/acceptances.json` (the criteria as they are now).

- No completed report → say so, point at `$refold:run-tests <workflow>` or **Run all** in Refold, and
  stop.
- A report id that is not this workflow's → say so and stop.
- The report is RUNNING, or FAILED without verdicts → say so, with its `error`, and stop.

## 3. Show
A header: title, overall verdict, met · failed · not verified, when it completed, and the report id.
Then one table: ACC id, statement, verdict, and why in one line (the `headline` for FAILED, the
`not_verified_reason` for NOT VERIFIED).

**Since the previous run** (`previous`, `changes`), regressions first:
- MET → FAILED or NOT VERIFIED: a regression;
- FAILED or NOT VERIFIED → MET: fixed or newly verified;
- `before` null: new in this run; `after` null: not in this run (a run of selected criteria leaves the
  rest out).

No change → say no verdict changed. No `previous` → this is the workflow's first completed run.

Then:
- an active acceptance in `acceptances.json` that the report has no verdict for: added since the run,
  or left out of it → `$refold:run-tests <workflow> <ACC ids>`;
- `newer` → a later run is still RUNNING (its verdicts are not in yet), or ended FAILED without
  saving (give its `error`).

Never paste node inputs and outputs: the full report, with every step, is in **Simulate ▸ Acceptance
Testing** in Refold.
