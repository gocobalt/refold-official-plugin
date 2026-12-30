---
name: ingest-docs
description: Ingest an application's documentation or API spec into Refold App Studio so every fact a training run writes can be cited.
argument-hint: "<app slug> <url>…"
disable-model-invocation: true
---

# Refold — ingest documentation

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

1. The app: `SET_CONTEXT target=app:<slug>`, then
   `EDIT_APP_STUDIO_RUN action=start` (it checks the app is enabled for the org and opens its run;
   an existing run is reused). No slug given → `APP_STUDIO_RUN action=list_apps` and ask;
   `success: false` → relay its error and stop.
2. Every URL: `FETCH_DOC_PAGE url=<url>`, all in one message. Prefer the machine-readable spec (OpenAPI / JSON)
   over HTML pages when the vendor publishes one — find it with `WebSearch` if the user gave only a docs
   site, and confirm it with the user before ingesting.
3. A local file: it cannot be uploaded from here — tell the user to upload it in Refold App Studio.

Answer with a table: URL → ingested document path (its `content_url`) and its `status` (`ready` can be
cited; `reused` is the same content ingested before; anything else is still indexing or failed), or the reason it
failed.
Finish with `APP_STUDIO_RUN action=status` (ready document count). Ingest only what the user
asked for or agreed to; never ingest a page about a different app.
