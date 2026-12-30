---
name: app-status
description: One-screen App Studio status for an application — coverage, open and parked knowledge points, pending candidates. Read only.
argument-hint: "<app slug>"
disable-model-invocation: true
---

# Refold — app status

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

No slug → `APP_STUDIO_RUN action=list_apps` and show every enabled app with its coverage.

With a slug: `MANAGE_CONTEXT action=get` and note the session's target; then
`SET_CONTEXT target=app:<slug>`, then
`APP_STUDIO_RUN action=status` (coverage and ready documents). `started: false` → say so and
offer `/refold:train-app`. Started → `LEDGER_STATUS` (open and parked points per area) and
`APP_STUDIO_CANDIDATES action=list` in parallel.

Answer with: coverage %, objects in scope and parked, open points per area by name, points parked as
`needs_doc` with the document each needs, ready documents, and pending candidates by layer. Set the
noted target back (`SET_CONTEXT target=<it>`) if there was one. Read only — start nothing, change nothing.
