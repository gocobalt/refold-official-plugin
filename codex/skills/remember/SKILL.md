---
name: remember
description: Save a note to Refold agent memory, as you typed it, for the workflow this session targets (connector and app targets have no memory). It is saved for that workflow without a question; it shows in Project Settings > Memory.
argument-hint: "<what to remember>"
disable-model-invocation: true
---

# Remember

The user asked you to remember `$ARGUMENTS` (the words given with this command; where none were filled
in here, the words after `remember` in the user's request). Save it to Refold agent memory yourself, as typed: no
hook sends it.

1. No text after the command → reply "Nothing to remember: add the note after the command." and stop.
2. The session's target must be a workflow or a project (`MANAGE_CONTEXT`). Otherwise reply "Not
   saved: set a workflow or project target first (connector and app targets have no memory)." and stop.
3. `write_file` one file: `/memory/project/<section>/<kebab-slug>__<workflow id>.md` with a workflow
   target (the id in the workflow path `CAPTURE_LEARNINGS mode=memory` gives, which can differ from the target's draft id), `/memory/project/<section>/<kebab-slug>.md` with a project target or when the note itself
   says it holds for the whole project. `CAPTURE_LEARNINGS` with `mode=memory` gives the sections and
   the file's shape (an answer that does not start with `MEMORY RUBRIC` is not it: then use section
   `rules` and a frontmatter of `name`, `description` and `metadata: {type: feedback, section: rules}`); its keep and leave rules do not apply here, the user asked. The `description` is
   the user's text word for word, on one line; do not rewrite it. Ask nothing.
4. Reply in one short line: "Saved to memory: <name>". If the write is refused, reply "Not saved:"
   with the reason in a few words (agent memory is off for this workspace, or the note looks like a
   credential), and do not retry.
