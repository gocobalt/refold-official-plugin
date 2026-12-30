---
name: build-mapping
description: Build a field mapping for a Refold workflow with the mapping agent's tools — schemas, matches confirmed with the user, finalize, verify on a sample.
argument-hint: "<workflow name or id> [source → destination, sample file]"
disable-model-invocation: true
---

# Refold — build a mapping

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow the mapping belongs to (a mapping always belongs to a workflow), then
anything the user said about source, destination or a sample. Two app names and no workflow → find
the workflow that uses them (`LIST_WORKFLOWS action=LIST query=<app>`), or ask.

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

Its code, spec and current mapping policy are checked out into `/workspace`.

## 1. Schemas

- Destination: `GET_RESPONSE_SCHEMA` / `GET_NODE_INPUT_FIELD_MAPPING` for the target
  node's expected fields. Discover the node's actions with `GET_EXTERNAL_ACTIONS` if needed.
- Source: the user's sample or file — read it with the builder's readers (`CSV_READ_ROWS`,
  `XLSX_READ_ROWS`, `DOC_READ`, `EDI_READ`) or the source node's response
  schema. For xml/edi sources `WRITE_SOURCE_SCHEMA` stages and validates the parse schema.

## 2. Matches

`MATCH_SCHEMAS` proposes field matches into `/workspace/mapping.json`. Show the user the
unmapped and the uncertain ones and confirm before finalizing — a wrong mapping is worse than a
missing one. Edit the file with `edit_file` to apply their answers.

## 3. Finalize and verify

`FINALIZE_MAPPING` saves the policy (it returns the `policy_id`; quote it). Claude shows a **Field mapping** button on
that call, which opens the saved mapping beside the chat. Then
`RUN_TRANSFORMATION path=<sample file>` on one real sample and show the output; fix and
re-finalize until it is right. `MANAGE_MAPPING_VERSION action=LIST_VERSIONS policy_id=<id>` lists
versions; `EDIT_MAPPING_VERSION action=RESTORE` restores one if needed.

## Rules

- Confirm with the user before `FINALIZE_MAPPING`; never invent a field or a sample.
- The policy is a draft until the workflow is published; say so.
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
- Finish with: the workflow, the policy id, fields mapped / unmapped, and the sample result.
