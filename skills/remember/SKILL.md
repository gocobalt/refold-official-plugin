---
name: remember
description: Save a note to Refold agent memory, as you typed it, for the workflow this session targets (connector and app targets have no memory). It is saved for that workflow without a question; it shows in Project Settings > Memory.
argument-hint: "<what to remember>"
disable-model-invocation: true
---

# Remember

Refold saved this note itself when the user sent the command, before this turn: its memory hook
(`hooks/memory.json`) sent the text, and the outcome arrived as a context note that starts
"The user asked you to remember". No model reads or rewrites the note.

- Follow that context note exactly: reply in one short line, and do nothing else. Call no tool and never write
  memory yourself; the note is already saved (or the note says why it was not).
- If no such context note arrived, reply with exactly this line and do nothing else:
  "Not saved: agent memory is off for this workspace, or this Claude Code is older than 2.1.295."
