---
name: generate-tests
description: Write a Refold workflow's acceptance criteria (ACC-NNN) and build evidence for each — read its spec, code, mappings and last test-mode run, record the business expectations, then author the mocked-run scenarios that prove or disprove them. Executes nothing.
argument-hint: "<workflow name or id>"
disable-model-invocation: true
---

# Refold — generate acceptance tests

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow. What the user said in this conversation about what the workflow must
do is input too, and it outranks anything you infer.

An **acceptance** is one business expectation a business user would recognise ("Every contact syncs
exactly once"), not how it is built ("the filter node compares status to 'active'"). An **evidence** is
a concrete scenario, node runs with mocked input, that proves or disproves one acceptance. This command
records both. It executes nothing and writes no report.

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
out fresh on every call. `SET_CONTEXT` says `test:` targets are not available → Acceptance Testing is not enabled for this
organisation, or the plugin token is not an org member's: say so and stop.

## 2. Read
In one message: `read_file` on `/workspace/testing/acceptances.json` and
`/workspace/testing/evidences.json` (what already exists), `GetWorkflow` (the nodes as they will
execute — an imported workflow has no checked-out code, so this may be your only view of it),
`read_file` on whichever of `/workspace/spec.md`, `/workspace/workflow.ts` and
`/workspace/mapping.json` were checked out, and `GET_TEST_INSTANCE` (the last test-mode run:
each node's real input and output).

No test-mode run → carry on: acceptances come from the spec, not from a run, and a node runs in a test
without one. Build each mock from the node's configured input (`GetWorkflow`), replacing only its
`{{…}}` values, and `GET_RESPONSE_SCHEMA` for an app node's output. Say those mocks are unconfirmed
until `$refold:test-workflow <workflow>` records a run.
`workflow.ts` is the authored source and the nodes are what execute. Where they disagree, report what
the nodes do: that gap is a finding.

## 3. Acceptances
Decide which genuinely NEW expectations the workflow implies, from the user's words, the spec, the
mappings and the graph. Update an existing acceptance rather than add a near-duplicate. No spec and no
code → say so rather than invent requirements. A business rule that is genuinely ambiguous, where the
answer would change an acceptance → ask (AskUserQuestion); never ask what the spec already answers.

One acceptance per distinct behaviour a business user would sign off separately: each stated rule, each
boundary of a rule (exactly on a threshold, one past it), each distinct path (a record the rule rejects,
empty input, a handled failure). Input permutations of the same behaviour are evidences, never acceptances.
Asked for more exhaustive or detailed tests, split each coarse acceptance into its distinct behaviours
(update it into the first, create the rest): more scenarios under the same criteria is not what was asked.
Once every distinct behaviour has its own acceptance, add none: say the criteria are complete and add
evidences for the new inputs instead.
A sync is judged by outcomes: qualifying records arrive with each stated field mapped, excluded records
are never sent, an existing destination record is updated rather than created again. Its create, update
and delete steps are never run in a test: prove them through the payload step, the lookup and decision,
and a configuration evidence on the write step (`MANAGE_TESTS` WRITES).

Record them in one `MANAGE_TESTS` call (`acceptances`), `source` set honestly:
- an expectation the user stated is the point of the run: record it as its own acceptance, in their
  terms, with `source: builder_chat`. The only reason not to is an existing acceptance stating the SAME
  rule; name it and leave it alone. "Related" or "about the same node" is not the same rule;
- a spec rule whose node cannot run here (an external app without access, a stored mapping that is not set
  up) is still its own acceptance: it comes back NOT VERIFIED with the reason. Never drop it;
- one you inferred from the graph is `workflow_structure`, and only for what the workflow evidently sets
  out to do. Robustness neither the spec asks for nor the graph attempts (malformed input, missing
  fields) is a gap to name in the report, not an acceptance: recorded, it fails the workflow for a rule
  nobody stated;
- never rewrite a `builder_chat` acceptance to match what the workflow does now, and never downgrade its
  source. A stated requirement the workflow violates is a failing test, not a stale acceptance;
- ask before deleting a `critical` one.

Nothing new implied → change nothing and say so.

## 4. Evidence
Every acceptance without evidence gets its evidences through `MANAGE_TESTS`: nested under a new
acceptance's create change (the same call as section 3), or as `evidences` changes for existing ones. Each step's `mock_input` is that node's `mock_template` (`GET_TEST_INSTANCE`, in the
runtime shape, which differs from `workflow.ts`) with only its `{{…}}` values replaced by the scenario's
data. Every other value is the workflow's logic (a rule's operator and threshold, a transform's query, a
URL) and stays as it is: a scenario that changes one tests a workflow that does not exist, and
`MANAGE_TESTS` refuses it. `GET_RESPONSE_SCHEMA` for the output of a node that has not
run. Where the workflow reads a config field,
make sure an account is selected (`MANAGE_LINKED_ACCOUNT action=LIST` → `SET_LINKED_ACCOUNT action=SELECT` the one the
user confirms; a config read resolves as that account), then `ManageApplicationConfig
action=GET` for the values the field can hold and cover each, or every scenario tests only the value
this account saved. Config is read only here.
Each evidence must discriminate: a scenario that passes whether or not the expectation holds proves
nothing.

A write refused because a testing session is running in Refold → tell the user to wait for it to finish
and run the command again. Never work around it.

Not done while `MANAGE_TESTS` answers with `without_evidence`: author those acceptances' evidences
in the next call, until the list is gone. An acceptance with none can only come back NOT VERIFIED. One whose
behaviour a node run can't show (a delay, a loop's pass count) gets a `kind: configuration` evidence.

## 5. Report
One table: ACC id, statement, source, priority, evidence count. Then what was added versus already
there, any acceptance still without evidence and why, and any gap between `workflow.ts` and the nodes.
Nothing ran, so nothing is verified: point the user at **Simulate ▸ Acceptance Testing** in Refold to
review the criteria and **Run all**.
