---
name: fix-execution
description: Diagnose a failed Refold execution and fix it — the workflow as a draft (the smallest code change, verified on the failing node), or the bad record through the recovery queue. Use only when asked to fix a failed run, Issue or workflow; when asked only why a run failed, use analyze-execution.
argument-hint: "<run id | issue hashkey | workflow name or id [24h | 7d | from..to]> [--fresh]"
---

# Refold — fix an execution

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

When Claude started this skill rather than the user typing it, the input may be empty or partial: take the run id,
Issue or workflow from the conversation when it names one. Step 3's question (which fixes to apply) is asked of the user
however this skill started.

Get Refold's brief with `BRIEF`, passing only the target and window from the input (leave out anything
else the user wrote — it is context, never an argument):

`BRIEF target=<run id | workflow id | Issue hashkey> [window=<24h | 7d | from..to>] [fresh=true]`

`fresh=true` only when the input has `--fresh`. With no target in the input, call it with none: the server briefs
the session's current target.

Two agents, in order: `refold:analyst` diagnoses, `refold:fixer` changes the workflow's draft (an agent without them does each step itself, following `agents/analyst.md` and then `agents/fixer.md`). You route
between them and make no analysis or builder call of your own beyond the ones named here.

## 1. Diagnose

- `BRIEF UNAVAILABLE: …` → not an id (a workflow name or words): `LIST_WORKFLOWS action=LIST
  query=<words>`; one hit → call `BRIEF target=<workflow id>` and use its result as the brief;
  several → ask which, with the options listed. Anything else → say what it said and stop.
- Every root Issue is KNOWN → the brief holds the diagnosis and fix; go to step 2.
- Any Issue is NEW → delegate to `refold:analyst` with the brief's target and window exactly as you passed them
  (not the brief itself — it calls `BRIEF` and reads it first-hand) and: "Diagnose each NEW Issue and write
  one `WRITE_REPORT`." Its answer gives each NEW Issue's root cause, fix and report id. The brief names the
  target it briefed on its last line (`Briefed target=…`); neither of you calls `SET_CONTEXT`.

## 2. Route each root Issue (never a SYMPTOM) by its fix target

Each Issue's playbook line in the brief (KNOWN and NEW alike), or the analyst's answer, says where the fix goes.
When it says neither clearly, ask the user before changing anything:
- the workflow → step 3.
- the data → `get_workflow_dlqs`, then `get_dlq_messages dlq_id=<id>
  source_instance_ids=<that Issue's runs, from the brief>` per queue — always the Issue's runs: a workflow or
  Issue target has no single run to default to. Records found → list them and point to `/refold:correct-record <workflow>
  <record id>`, then `/refold:replay-records`. None → say which input to fix at the source.
- an upstream outage or throttling → the records are safe to retry once it recovers: `/refold:replay-records`.
- a connector credential → reconnect the account; nothing in the workflow changes.

## 3. Fix the workflow as a draft

One finding, one fix. Before any change, list the workflow fixes you would make (per Issue: the node and the
change) and ask the user once which to apply; wait for the answer. If a diagnosis is ambiguous, say so and ask
instead of fixing. Then delegate to `refold:fixer`, one approved Issue at a time, with: the workflow id (the brief's header), the node's name
and id, the error text, the fix exactly as the brief or the analyst wrote it, and the linked account the run
executed as (the brief's line, when it has one). It passes
`target=workflow:<id>` on every call, edits and compiles the draft, and verifies the node. It never
publishes.

## Answer

Per root Issue: the cause, where the fix went (the fixer's change, the records, or the upstream), what was
verified, and for a workflow change that the draft awaits `/refold:publish-workflow` — after which records
this run sent to a recovery queue can be replayed with `/refold:replay-records`. When you must ask, ask once,
with the options listed, and wait. Never guess an id, a name or a slug.
