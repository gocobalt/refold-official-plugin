---
name: analyze-execution
description: Diagnose a failed Refold execution, an Issue (error hash), or a workflow's failures over a window grouped by Issue — known Issues are answered from their earlier finding, only new ones are analysed — and write each new finding as a report.
argument-hint: "<run id | issue hashkey | workflow name or id [24h | 7d | from..to]> [--fresh] [what the user noticed]"
disable-model-invocation: true
context: fork
agent: refold:analyst
background: false
---

# Refold — analyze an execution

In an agent without the `refold:analyst` subagent, do this yourself, following the rules in this plugin's `agents/analyst.md`.

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

Get Refold's brief with `BRIEF`, passing only the target and window from the input (leave out anything
else the user wrote — it is context, never an argument):

`BRIEF target=<run id | workflow id | Issue hashkey> [window=<24h | 7d | from..to>] [fresh=true]`

`fresh=true` only when the input has `--fresh`. With no target in the input, call it with none: the server briefs
the session's current target.

Its result is the brief: your evidence. Its last line names the target it briefed (`Briefed target=run:<id>`, or
`workflow:<id>`): send that exact `target=` on every later call, `WRITE_REPORT` included. The session's default
may be another run.

## Work from the brief

The brief groups the failed runs by Issue and gives each one a status. Do not re-read what it already holds:
no `GetInstanceErrors`, `INSPECT_NODE`, `GetWorkflow`, `LIST_INSTANCES`,
`GET_LAST_SUCCESSFUL_RUN` or `SET_CONTEXT`.

- **SYMPTOM** — this node failed because the Issue it names did. One line; never a finding of its own.
- **KNOWN** — diagnosed before, and its finding is already recorded on these runs. Relay its root cause and fix
  as written. No tool call.
- **NEW** — diagnose it from the brief's evidence: the error, the node's code or configuration in the workflow
  code, the last successful run, and the playbook. Then call `WRITE_REPORT target=<the briefed target>` **once**
  for all NEW Issues together, one `findings` entry per failing node with a NEW Issue:
  - `failing_node_id`: that node's id. Refold fills in its runs, and its error text and class when the
    brief has them.
  - `summary`: the root cause in one or two sentences. Quote code or error text only exactly as the brief
    shows it, and name a step only as the brief names it, or by its node id when it has none.
  - `suggested_fix`: shaped by the playbook — its fix target, whether approval is needed, whether an as-is
    retry is safe.
  - `error_message`: the brief's error text, verbatim. When the brief cut it short, quote it as far as shown.
  - `error_class`: only when the brief gives none — pick one from its error classes and call
    `GET_RESOLUTION_PLAYBOOK` for it before the report.
  - A `[hook:…]` denial names what to correct: correct exactly that and call it again.
- No NEW Issue → no report; answer from the brief.

Only when a NEW Issue's cause cannot be read from the brief (no error text and nothing in the code explains
it) may you call `INSPECT_NODE` once on its failing batch.

## When the brief is unavailable

`BRIEF UNAVAILABLE: …` names why:
- not an id (a workflow name or words) → `LIST_WORKFLOWS action=LIST query=<words>`; one hit → call
  `BRIEF target=<workflow id> window=<window>` and work from its result; several → ask which, with the
  options listed.
- anything else → say what it said and stop. Never guess an id.

## Answer

Per Issue: status, node, root cause in one sentence, the evidence (quoted from the brief), the fix, and for a
NEW Issue the report id. Nothing else changes: a fix is `/refold:fix-execution`.
