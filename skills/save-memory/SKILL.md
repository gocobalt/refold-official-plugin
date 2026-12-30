---
name: save-memory
description: Renamed to /refold:save-playbook. The old name still works for one release and saves the same org playbook.
argument-hint: "\"<the rule>\""
disable-model-invocation: true
---

# Refold — save a playbook (old name)

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

1. Tell the user in one line: "`/refold:save-memory` is now `/refold:save-playbook`; the old name goes away in the
   next release."
2. Read `${CLAUDE_PLUGIN_ROOT}/skills/save-playbook/SKILL.md` (in another agent, `../save-playbook/SKILL.md` from this
   skill) and run its steps here on the input above, which
   stands for the `$` placeholder on that file's own input line. It is user-invoked, so read it; do not invoke it.
