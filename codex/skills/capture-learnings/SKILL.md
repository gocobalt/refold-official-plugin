---
name: capture-learnings
description: Review this session for app findings and fixes to library documents worth keeping, propose each, and save what the user confirms to the org library, pending review. Use when the user asks to capture learnings.
argument-hint: ""
---

# Refold — capture learnings

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

Library findings only: how an application behaves, and fixes to library documents. A rule, preference or
decision about how the user wants things built is never a candidate here, even if the rubric lists one.

1. Get the capture rubric: call `CAPTURE_LEARNINGS` (no arguments).

   It answers with what is worth saving and where each kind belongs. `CAPTURE UNAVAILABLE: …` names why
   this session has none — relay that line as it is and stop.
2. Review this session against the rubric. A candidate needs evidence in the session: a call and its
   result, an error you hit, or something the user stated about the application. Nothing speculative.
3. Propose the candidates as a table — kind, path, the one-line claim and what backs it — and ask which
   to save: AskUserQuestion (in another agent, its own way of asking the user) with `multiSelect: true`. A question takes two to four options: one candidate →
   offer `Save it` and `Skip`; more than four → split them over several questions. None → say so; that is the
   normal outcome.
4. Save each pick by running steps 2–6 of `${CLAUDE_PLUGIN_ROOT}/skills/save-skill/SKILL.md` (in another agent,
   `../save-skill/SKILL.md` from this skill) here. That
   command is user-invoked, so read it; do not invoke it. A pick is not yet a go-ahead to write:
   confirm each one as its step 5 says, one question per draft with the draft in it (up to four questions in
   one call). Write nothing before that answer.

A bounce returns the reason: fix and write again. Answer with the saved paths, each marked pending review.
Never save a pick the user did not confirm.

The user asked to keep a rule → say which command saves it, and leave it to them. For this workflow alone:
`$refold:remember <text>` when the session's target is a workflow (needs agent memory on).
Otherwise, or for the whole org, `$refold:save-playbook`: it holds in every project.
