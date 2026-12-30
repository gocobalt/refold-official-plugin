---
name: save-skill
description: Save one reusable finding about an application — a working call recipe, a silent field truncation, a failure and its fix — to the org's Refold library as a skill, pattern, behaviour or contract, pending review.
argument-hint: "<app slug> \"<finding>\" [layer]"
disable-model-invocation: true
---

# Refold — save a finding

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

A library artifact is **how an application behaves**, observed in this session or stated by the user.
How the org wants things built is a playbook — `/refold:save-playbook`.

1. The finding must be backed: something this session observed (a call, a response, an error) or the
   user stated. Say which. A guess or a "probably" → do not save it. Ask for the source too — the vendor
   page or ingested document that states it — and cite it in `sources` when there is one.
2. The app: its slug, given or taken from this session's build. Unknown → ask for it.
3. The layer (given, or chosen and said):
   - a field, type, endpoint or object shape → `contracts`
   - a runtime gotcha the schema does not show → `behaviours`
   - a failure signature (status + vendor error, verbatim) and its cause → `patterns`
   - a procedure that works, step by step → `skills`
   - a workflow across two apps → `use_cases` (folder `<a>__<b>`)
4. Dedup: `SEARCH_INDEX query=<the finding> app_slug=<slug> include_pending=true`,
   grouped by `content_url` (`app_slug` loads that app's library on its own). One already covers it →
   read it (`read_file`) and propose the patch instead. The patch lands as a pending draft too;
   the live copy stays until a reviewer approves.
5. The house format: load the `refold:artifact-format` skill (its "never ask the user" line is for
   training agents — this command does ask). Set `confidence_score` by the source: a document or vendor
   page from its table; a fact this session verified with a live call may take `0.9`. A pattern's
   `pattern_source` says how it was found (`error_fix`, `user_correction`, `conversation`). Draft the
   artifact, then ask to confirm (AskUserQuestion (in another agent, its own way of asking the user): `Write it`, `Change something`, `Skip`) and put the draft
   in the question's own text: the whole file (frontmatter + body), or for a patch each changed passage, old
   and new. The first line is the question with the path, the draft starts below it. The user sees only
   the question, so a path, a summary or "the draft above" shows them nothing.
6. `write_file /<layer>/<app>/<kebab-title>.md`, exactly what the user confirmed. A patch → `read_file`
   the live path, and the draft on a `/.pending/` hit: revise the draft when there is one, its changes are lost
   otherwise. Then one `write_file` of the whole revised artifact to the live path: it lands as the draft, and
   edits one by one are refused after the first.

It lands **pending review** — nothing changes for other builds until a person approves it. Refold's
reviewer checks it first: a bounce returns the reason — fix it with the user and write again. Answer with
the saved path and "pending review".
