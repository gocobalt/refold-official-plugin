---
name: add-entity
description: Register one business object a discovery missed in an application's App Studio coverage ledger. A name matching a registered object is merged into it, never added twice.
argument-hint: "<app slug> <object name>"
disable-model-invocation: true
---

# Refold — add an object

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

1. `SET_CONTEXT target=app:<slug>`, then
   `EDIT_APP_STUDIO_RUN action=start`. No slug, or an app that is not enabled →
   `APP_STUDIO_RUN action=list_apps` and ask; any other `success: false` → relay it and stop.
2. `LEDGER_BATTERY`: an object already registered under this name or a near one ("Vendor
   Bills" vs `vendor_bill`) → say so and ask whether it is the same; the same → stop.
3. `LEDGER_ADD kind=object object_id=<snake_case of the name> object_name=<the name as the
   user wrote it> scope=in_scope`.

Relay the result: registered (with the knowledge-point count), merged into a registered object (the
result's note), promoted from parked, or parked by the 15-object scope cap — then ask which in-scope
object to park: re-add it with `scope=not_in_scope`, then add this one again. Missing slug or name → show the expected shape
and stop. Never invent a slug or an object.
