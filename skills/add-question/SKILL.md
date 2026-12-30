---
name: add-question
description: Add a custom knowledge point to an application's App Studio coverage — a requirement the standard checklist does not ask, for the app as a whole or, when it is about one, for an object or a use case.
argument-hint: "<app slug> \"<question>\" [object or use case] [area]"
disable-model-invocation: true
---

# Refold — add a question

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

A question here is the user's own requirement — anything the training must answer that the checklist
does not ask ("does the API expose an audit trail of approvals?", "how are multi-currency invoices
rounded?"). It needs no object.

1. `SET_CONTEXT target=app:<slug>`, then
   `EDIT_APP_STUDIO_RUN action=start`. No slug, or an app that is not enabled →
   `APP_STUDIO_RUN action=list_apps` and ask.
2. Scope — **the app, unless the user ties the question to an object or a use case.** When they do,
   `LEDGER_BATTERY` lists the registered objects (`objects_in_scope`): use its `object_id`.
   A named object that is not registered → ask: keep the question app-wide, or register the object first
   (`/refold:add-entity`). A named use case → its registered name, as `LEDGER_STATUS
   area_id=<the use-case recipes area>` lists it under each point's `use_cases`; not registered → ask.
3. Area: given as a number → use it. Otherwise `LEDGER_STATUS` lists the areas by name; pick
   the closest fit and say which (the area only groups the point — it never limits what may be asked).
4. `LEDGER_ADD kind=question text="<question>" band=<area> [entity=<object_id> |
   use_case=<use case>] origin=discovery`. Use `origin=spec` when the user says the answer is a hard
   requirement (from a design document or a customer) — the app is then not done until it is answered.

Relay the result (new point, or already present) with its scope and area. Never rephrase the user's
question.
