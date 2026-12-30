---
name: train-app
description: Train an application's integration knowledge in Refold App Studio — open its run, ingest its documentation, pick the objects to cover, then author and mark contracts, behaviours, patterns, skills and use cases until the coverage ledger is done.
argument-hint: "<app slug> [doc urls or files…] [goal]"
disable-model-invocation: true
---

# Refold — train an app

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

Everything you write lands in the org's library **pending review**; nothing goes live until a person
approves it (`/refold:review-candidates`). Never write a fact the documents did not state.

The Refold tools can still be loading when a turn starts (in Codex, its tool list may not have
them yet): look again after a few seconds before telling the user they're missing.

## 1. The app
`APP_STUDIO_RUN action=list_apps`. Match the slug the user gave against the list; no slug,
or no match → show the enabled apps and ask (AskUserQuestion (in another agent, its own way of asking the user)). Never guess a slug.
Then `SET_CONTEXT target=app:<slug>` and
`EDIT_APP_STUDIO_RUN action=start` (include `coverage_types` only when the user named an app
archetype: `record_crud`, `database_warehouse`, `file_content`, `event_ingestion`, `messaging_comm`,
`identity_provisioning`, `esignature_doc`, `ticketing_itsm`, `user_defined_schema`, `finance_ledger`,
`enrichment_credits`, `logistics_carrier`, `campaign_ads`, `scheduling`, `ai_llm`, `healthcare`; any
other value is ignored). `start` reopens an existing run: its result shows the coverage so
far — say what is already covered before doing more. `success: false` → relay its error and stop (an
app that is not enabled → the list again; a build running in Refold → wait for it).

## 1b. Scope & verify
Ask every time a run starts, new or reopened, before step 2. Only the user picks skip or docs-only;
never skip it yourself. Read `/refold/playbook/app_studio/verification/verification_loop.md`
with `read_file` and follow it for the scope and the loop. `start` returned `verify_scope`:
- set → show it (workspace, account, writes, deletes) and ask (AskUserQuestion): keep / change / docs-only.
  Docs-only → `EDIT_APP_STUDIO_RUN action=set_scope` with an empty `linked_account_id`.
- null, or change → `APP_STUDIO_RUN action=list_workspaces` → ask the workspace
  (AskUserQuestion: production / test / skip) → `action=list_accounts environment=<ws>` and show the
  status table → an `expired` or `not_connected` account the user picks → `EDIT_APP_STUDIO_RUN action=connect_url`, print the
  link in chat, wait for the user, list again → ask once: allow writes? Only if yes, ask once: allow
  deletes (cleanup)? → `EDIT_APP_STUDIO_RUN action=set_scope`.
Skip → docs-only: nothing is marked verified.

## 2. Documents
What is already ingested: `FILTER_INDEX kind=user_upload app_slug=<slug>`. Every URL the user gave: `FETCH_DOC_PAGE url=<url>`, all in one message. A local file cannot be ingested from
here — tell the user to upload it in Refold App Studio, and carry on with what you have. No documents
at all → `WebSearch` the vendor's API reference and OpenAPI spec, show the URLs you would ingest, and
ingest the ones the user agrees to. Each result lists `docs` with a `status`: `ready` can be cited;
`reused` is the same content ingested before (a mark may refuse it as not ready — then say so);
anything else is still indexing or failed.
A URL that cannot be fetched or fails is a finding: name it in the summary.

## 3. Objects — the user picks
`LEDGER_BATTERY` (once). Its `recommended_objects` is a noisy menu: read it against the
documents and the spec and build the real list of business objects (e.g. Project, Task, Time entry),
with one line on what each is. Use subagents to read large document sets in parallel.
Show the inventory and ask which to cover now — AskUserQuestion with `multiSelect: true`, the objects
the documents cover best (and the user's goal names) first. A question takes at most four options and
a call at most four questions: up to 16 objects go in groups of four; more → show the table and ask for
the picks by name. At most 15 objects can be in scope; the rest register parked.
**Register only the objects the user picked**:
`LEDGER_ADD kind=object object_id=<snake_case> object_name=<vendor's name> scope=in_scope`.
Workflows between this app and another system that the documents describe → offer them the same way
and register only the picks: `LEDGER_ADD kind=use_case use_case=<name>`. At most 10 use cases per app; spelling variants of one name are the same use case.

## 4. Author — waves of extractors
`LEDGER_STATUS` for the overview, then `area_id=<n>` to see a knowledge area's open
points.
`ls /refold/<app>/`: when Refold already holds verified knowledge for the app, tell every
extractor to adopt from it (its step 2) and author only what it does not answer.
Plan units by the artifact they will write: one object × one layer, the layer chosen by the kind →
knowledge-area crosswalk in `refold:artifact-format`, or one app-level area. **Fill the wave**: up to eight units across every open area and layer, all in the same
wave. Never two units for the same object **and** layer in one wave — they would write the same
artifact. Dispatch the
`refold:app-extractor` agents (without subagents, work the units one at a time yourself, following `agents/app-extractor.md`) **in one message**, each with: the app slug, the layer, the open points
of the areas it answers verbatim (`point_id`, question, and `object_id` / `use_case` for per-object and per-use-case points),
and which documents to read. With a verify scope, each extractor checks its own artifacts live as it
writes them (`/refold/playbook/app_studio/authoring/verify_first.md`); tell each one the app's rate limit is shared by the wave.
After the wave, `LEDGER_STATUS` again and relay each agent's report briefly. Objects or use
cases an agent found that nobody listed → ask the user before registering them.

## 5. Checkpoint
After each wave show coverage (done / open / parked) and ask whether to continue, change scope, or
stop. Open means `pending` or `needs_doc`: for a `needs_doc` point the extractor fetches the vendor's public page
(`FETCH_DOC_PAGE`) and answers it; no public page answers it → `org_dependent` with a note naming the
document. `needs_live_test` closes with a live check. Stop when nothing is open or the user says so.
With a scope set, the extractors already checked their artifacts live: show
`APP_STUDIO_RUN action=verification_summary` with the coverage, and offer to rewrite any artifact
still failed (verification loop §6).

**Don't stop while points are open** (the plugin has no stop hook to keep the run going). Before you stop, `LEDGER_STATUS`: any `pending` or `needs_doc` point means the run is not done — never stop on a context budget or because nothing seems left to save; offer the next wave. The same open count after three waves in a row → stop and list the stuck points (question and why).

## 6. Finish
**Clean up before you finish** (the plugin has no stop hook to do it for you). With writes allowed, `APP_STUDIO_RUN action=verification_summary` lists `records_left_behind`: the records your live checks created that are still in the user's account. Deletes allowed → delete each with `EXECUTE_PHANTOM_NODE` (`action_id=httprequest`, method `DELETE`, the delete path it lists; no id returned → find it with a GET first), then ask for the summary again until it lists none. Deletes not allowed, or a DELETE failed → name each remaining record as left behind. Never finish with a created record unnamed.

Summarise: objects covered, artifacts written (count by layer), what is parked and the document that
would close it. With a scope set, end with `action=verification_summary` as it reads. Then offer
`/refold:review-candidates <slug>` — never approve anything yourself.
