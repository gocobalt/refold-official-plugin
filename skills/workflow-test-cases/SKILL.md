---
name: workflow-test-cases
description: Write a Refold workflow's test cases (component, component integration and system integration) from its functional specification first, then from its code, into the file Refold's Workflow Testing tab shows. Runs each case as a test run, with mock replies for app nodes, and changes nothing in the workflow. Not the acceptance criteria of /refold:generate-tests.
argument-hint: "<workflow name or id>"
disable-model-invocation: true
---

# Refold — workflow test cases

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow. What the user said in this conversation about what the workflow must do is
input too.

You write the test cases for one integration workflow: together they show whether the workflow does what the
customer's functional specification asks. You write them and run none until the user asks, and you do not change
the workflow.
This is Workflow Testing. `/refold:generate-tests` is Acceptance Testing (ACC criteria and mocked-run evidence), a
different record.

## 1. Which workflow
`$ARGUMENTS` may be an id, a name, a few words, or nothing:
- a 24-character hex token → that is the id;
- other words → `LIST_WORKFLOWS action=LIST query=<those words>` (drop filler like "wf", "workflow",
  "the", "my"). One hit → use it and say which. Several → show name + id and ask (AskUserQuestion (in another agent, its own way of asking the user)). None →
  retry with the one most distinctive word; still none → say nothing matched. Never guess;
- nothing → the session's target (`MANAGE_CONTEXT action=get`); none set → list recent workflows
  (`LIST_WORKFLOWS action=LIST`) and ask which.

Then `SET_CONTEXT target=test_cases:<id>` and confirm the name. Its `notices` are your
sources at session start: the documents uploaded to the workflow's project (one is the functional
specification) and how to tell it from the reference documents, the workflow's existing test cases, the App
Studio knowledge of its apps, and the test-case playbooks. `SET_CONTEXT` says `test_cases:` targets are not
available → Workflow Testing is not enabled for this organisation, or the plugin token is not an org member's:
say so and stop.

Every call after that works on this target. Keep it: on a `workflow:` target the same tools are the builder's,
without the test-case gates, and a run there refuses `mocks`.

## 2. Work from the playbooks
Your first read is the structure playbook, under `/refold/playbook/test-cases/structure/` (the notices list
it): `read_file`. It sets the order of work (the spec before the workflow), the three test-case
types, the file's fields, coverage and priority, and it names the playbook to read before you write each
type. Follow it. The playbooks name the in-app tools: where one runs the workflow with MANAGE_EXECUTION's EXECUTE,
call `EXECUTE_WORKFLOW`, and where one selects an account with MANAGE_LINKED_ACCOUNT's SELECT, call
`SET_LINKED_ACCOUNT`. Where a playbook or a notice says to ask the user, use AskUserQuestion.

Where things are:
- **The functional specification**: among the documents the notices list. It covers every workflow in the
  project: this workflow's part is what you test. Open documents with `read_file`, the
  `DOC_*` tools or the `XLSX_*` tools.
- **What was built**: `/workspace/workflow.ts`, its child workflows under `/workspace/subflows/`, and
  `GetWorkflow` (the nodes as they execute; when no `workflow.ts` was checked out, it is your view
  of the workflow). `/workspace/spec.md` is the builder's implementation plan.
- **App Studio knowledge** of each app the workflow touches: `/contracts/<app>/`, `/behaviours/<app>/`,
  `/patterns/<app>/`, `/skills/<app>/`, `/use_cases/<app>/` and `/refold/<app>/`, or
  `SEARCH_INDEX app_slug=<app>`.

## 3. The files
The spec's requirements go in `/artifacts/requirements_specs/<workflow_id>.json` and their test cases in
`/workspace/test_cases.json`, in the shapes the structure playbook gives.

Coverage is the goal, not speed or a short file. A test case you leave out is a bug nobody looks for, so write
every test case the spec and the workflow call for, each one complete. Write as many positive and negative test
cases for each requirement as it takes to be sure the workflow will not break in production: one of each is the
floor, not the goal. Never merge, trim or drop test cases to keep the file small.
- Never leave out test cases on your own. Before you reply, ask with AskUserQuestion about everything the
  playbooks call for that you have not written: a pass of the order of work, a test-case type, a node's or a
  hand-off's test cases, a general category with no test case, the narrow edge cases. Give each one and why you
  would leave it out, and write each one the user does not agree to leave out.
- Read each source when the structure playbook's order of work reaches it, and a type's playbook before you
  write that type.
- Facts come from tools. A node id, a field name, an input shape or an app's behaviour is read, never guessed.
- Beyond confirming the requirements and what you would leave out, ask the user (AskUserQuestion), with your
  recommendation, only when no document is a functional
  specification, more than one could be, or the specification is ambiguous or contradicts itself in a way
  that changes an expected result.
- Between steps, say nothing. The test cases hold the detail.

## 4. Runs
- You write the test cases and do not run them: the structure playbook's order of work ends by asking the user to
  run them. When the user asks you to run a case, use `RUN_NODE_IN_WORKFLOW` for one node or
  `EXECUTE_WORKFLOW test_mode=true payload=…` for the whole workflow.
  Before a case with a `seed` runs, create its records with `EXECUTE_PHANTOM_NODE` as the structure playbook's
  Run a seed section says. Save each result as its run finishes: write it in the case's `result` and
  `PUBLISH_TEST_CASES`. Where a tool says to ask the user, use
  AskUserQuestion. A run that is not fully mocked acts as a linked account: when none is selected,
  `MANAGE_LINKED_ACCOUNT action=LIST`, ask the user which (AskUserQuestion), then `SET_LINKED_ACCOUNT action=SELECT`.
- When the user asks you to run test cases, run the published ones named, or every published one when asked for
  all, as they are written. Change no test case and no requirement in that turn beyond each case's `result`, except
  in three ways. When a seed
  fails: fix the seed the error shows is wrong (an action, a field, a value, an id path) in every case that has it,
  or add account setup the connector cannot do to the case's `manual_setup`. When the app refuses a step because the
  record is locked, the change or an unlock before it: put an action that unlocks the record before the change, in
  place of a refused unlock, or, when none does, make the step ask the user to unlock the record and make the
  change, in every case that has it. Publish, then seed again or ask the user, as the failure asks, and name each
  change in your reply.
- `EXECUTE_PHANTOM_NODE` acts on the app for real: run a write (create, update, delete) only on test
  data, a record a case's `seed` created or one this session created. Name in your reply each record it created.

## 5. Report
Name the document you used as the functional specification, then reply with:
- one line of totals: the test cases published and the requirements they cover. Workflow Testing shows the test cases and their categories: do not list them, in a table or otherwise;
- the assumptions you made, and every gap you found between the spec and the workflow, including each
  requirement no node decides. Each gap names the test case that fails until it is fixed: write that case before
  you reply, or say why no test case can show it;
- what the user agreed to leave out when you asked (section 3): each narrow edge case, described as its test
  case would be (the situation and the result it must produce), and each test-case type or general category
  left with no test case, with its reason.

Point the user at **Simulate ▸ Workflow Testing** on the workflow in Refold, where the test cases are shown and can be edited. End by asking the user to run the test cases.
