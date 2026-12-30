---
name: review-candidates
description: Review what App Studio training wrote for an application — a decision table of pending candidates, then approve, reject (archive) or edit each one only on the user's explicit decision.
argument-hint: "<app slug> [layer]"
disable-model-invocation: true
---

# Refold — review candidates

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

1. `MANAGE_CONTEXT action=get` and note the session's target; then
   `SET_CONTEXT target=app:<slug>`. No slug →
   `APP_STUDIO_RUN action=list_apps` and ask.
2. `APP_STUDIO_CANDIDATES action=list [kind=<contract|behaviour|pattern|skill|use_case>]` (singular or the plural layer name — `contracts` works too) (pending by default;
   `review_status=rejected` shows archived ones, which can be approved again). None → say so and stop.
3. Show a decision table: kind, title, confidence, objects. Read a candidate's body on request
   (`FILTER_INDEX app_slug=<slug> kind=<kind> title_contains=<a title word>` for its
   `content_url`, then `read_file`).
4. Ask for the decision — AskUserQuestion (in another agent, its own way of asking the user) per candidate, or one question listing a proposed decision
   for each. Approve, reject and edit change what every build in the org reads: **act only on a
   decision the user gave in this session for that exact candidate.** "Approve all" counts only after
   you showed the full list it covers.
5. Apply each decision: `REVIEW_APP_STUDIO_CANDIDATES action=approve|reject kind=<kind>
   artifact_id=<id>`; an edit is `action=edit edits={…}` and approves the edited version. Editable:
   contract, behaviour, use case — `title`, `description`, `content`, `entity_names`, `confidence`;
   pattern — `title`, `content`, `entity_names`, `confidence`; skill — `title`, `description`,
   `content`, `entity_names`. Any other field is refused — relay it, never approve without the edit
   the user asked for.

Answer with the table of outcomes (approved / rejected / edited / left pending). Set the noted target back
(`SET_CONTEXT target=<it>`) if there was one. Never decide for the
user, and never approve a candidate you have not shown.
