---
name: learn
description: Only in a session that has called Refold tools. Use before your final reply in any turn where the session has just proved something about an application that another build could reuse (a live call that failed until you corrected it, a limit or default the docs do not show, a correction from the user, a sequence of calls that worked), and when hook context says "Refold learning due". Hands the findings to the refold:auto-learning agent in the background, which saves drafts to the org's Refold library for review; the user is not interrupted.
user-invocable: false
---

# Refold — learn from this session

You met something worth keeping, or hook context said learning is due. Ask the user nothing.

1. Finish the step you are on first.
2. List up to 5 findings this session established about an **application** since you last ran this
   skill. Leave out anything about Refold itself, and this project's or workflow's own ids, data and
   choices. For each: the app, the kind (`contracts`, `behaviours`, `patterns`, `skills` or
   `use_cases`), the claim in one line, and the evidence: the call, the field, the status or error
   text it returned, or what the user stated. Name the evidence, never a record's own values: no
   names, emails, ids, amounts or tokens from a response. Mark each `verified` (a live call showed
   it) or `stated`.
3. Nothing to list → stop here and do not mention learning in your reply: not that you checked, not
   that you skipped it.
4. Start the `refold:auto-learning` agent in the background with only that list as its prompt. Do
   not wait for it and do not announce it. Hand a finding over once: never start the agent again for
   one you already listed.
5. When it reports back, tell the user in one line what was saved, as "pending review". If it
   dropped every finding, say nothing. If a save failed or was blocked, say so in one line and keep
   using this skill for later findings.
6. If starting the agent is refused, or it answers that learning is off, do not use this skill again
   in this session and do not mention it.

## Review

Only when hook context says this session has saved more than five learning drafts, and once. Act on
only the drafts the hook context named, each with its kind, id and file: never on another draft, such
as one the user saved with a capture.

1. Ask with `AskUserQuestion`: "This session saved <n> learning drafts to your Refold library. Review
   them now?" with the options `Review each`, `Reject all` and `Leave pending`.
2. `Leave pending` → stop: the drafts wait in Refold under Library.
3. `Review each` → for each draft, `read_file` its file and show its body, then ask `Approve`, `Reject`
   or `Leave pending` for that draft. Nothing is approved on a title alone. Then `REVIEW_LEARNINGS
   action=approve items=[…]` for the ones approved and `action=reject items=[…]` for the ones
   rejected, each item with its `kind` and `id`.
4. `Reject all` → `REVIEW_LEARNINGS action=reject` with every named draft.
5. Say in one line what was approved, rejected and left pending, and which ones Refold left unchanged. If it
   answers `REVIEW UNAVAILABLE`, say the drafts wait in Refold under Library.
