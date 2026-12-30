---
name: discover-entities
description: Find an application's business objects from its ingested documentation, let the user pick which to cover, and register only those in its App Studio coverage ledger.
argument-hint: "<app slug>"
disable-model-invocation: true
---

# Refold — discover objects

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

1. The app: `SET_CONTEXT target=app:<slug>`, then
   `EDIT_APP_STUDIO_RUN action=start`. No slug → `APP_STUDIO_RUN action=list_apps` and ask; `success: false` →
   relay its error and stop.
2. `LEDGER_BATTERY` — `recommended_objects` is a noisy candidate menu, `objects_in_scope`
   (`object_id` + `name`) is what is already registered, `objects_pending` what is parked. Read the ingested documents (`ls`, `grep`,
   `read_file`; subagents in parallel for a large set) and build the real inventory: each
   business object the app exposes, one line on what it is, and which document covers it.
3. Show the inventory as a table and ask — AskUserQuestion (in another agent, its own way of asking the user), `multiSelect: true` — which to cover.
   Already-registered objects are listed but not offered again. A question takes at most four options
   and a call four questions: up to 16 objects in groups of four; more → ask for the picks by name.
4. Register **only the picks**: `LEDGER_ADD kind=object object_id=<snake_case>
   object_name=<the vendor's own name> scope=in_scope`. A name that matches a registered object (case,
   spacing, plural) is merged into it as an alias — the result says so. At most 15 objects are in
   scope: past that the result says the object was parked — relay it and ask which in-scope object to
   swap out (re-add that one with `scope=not_in_scope`, then add this one again).

Answer with the objects registered and their new knowledge-point count. Nothing the user did not pick
is registered, not even as parked.
