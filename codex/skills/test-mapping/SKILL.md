---
name: test-mapping
description: Run a Refold workflow's finalized mapping over a sample record or file and show the transformed output.
argument-hint: "<workflow name or id> [sample record or file]"
disable-model-invocation: true
---

# Refold — test a mapping

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request) — the workflow, then the sample (inline JSON/CSV, or a file path).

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

## The sample

Inline → `write_file /workspace/sample.<ext>` with it verbatim. A file the user named →
read it with `read_file` / `CSV_READ_ROWS` and write it there. Nothing → ask for one.
Never fabricate a sample. No finalized mapping on this workflow (the tool says so, or no
`/workspace/mapping.json`) → say so and point at `$refold:build-mapping`.

## Run

`RUN_TRANSFORMATION path=/workspace/sample.<ext>`. Show the transformed output next to the
input and point out any field that came back empty or changed type.

Read only — to change the mapping, `$refold:build-mapping`.
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
