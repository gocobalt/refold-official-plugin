---
name: author-entity
description: Answer the open App Studio knowledge points for one object of an application (or the next open ones) — dedup, write the artifact, mark the points or park them.
argument-hint: "<app slug> [object] [area]"
disable-model-invocation: true
---

# Refold — author an object

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

1. `SET_CONTEXT target=app:<slug>`, then
   `EDIT_APP_STUDIO_RUN action=start`. No slug, or an app that is not enabled →
   `APP_STUDIO_RUN action=list_apps` and ask; any other `success: false` → relay it and stop.
   Then, before anything else, the verify scope as `/refold:train-app` step 1b: `start` returned one →
   show it and ask keep / change / docs-only; none → ask the workspace (AskUserQuestion (in another agent, its own way of asking the user): production /
   test / skip) and go on with the account questions. Only the user picks skip or docs-only; never
   skip it yourself, and write nothing until they answer. With a scope set, the extractors check each new artifact
   live as they write it (`/refold/playbook/app_studio/authoring/verify_first.md`) and end with `action=verification_summary`.
2. `LEDGER_STATUS` for the overview; `area_id=<n>` lists an area's open points. Scope to
   the object and area given; neither given → the areas with the most open points. An object that is not
   registered → say so and offer `/refold:add-entity`; never register it yourself.
3. Plan units (one object × one layer each, the layer from the kind → knowledge-area crosswalk in
   `refold:artifact-format` — group its open areas by the artifact they answer into,
   all in the same wave; never two units for the same object **and** layer, which would write the same
   artifact) and dispatch up to eight
   `refold:app-extractor` agents (without subagents, work the units one at a time yourself, following `agents/app-extractor.md`) in one message, each with the app slug, the layer, the open points of
   the areas it answers
   verbatim (`point_id`, question, and `object_id` / `use_case` for per-object and per-use-case points)
   and the documents to read.
4. `LEDGER_STATUS` again. **Don't stop while points are open** (the plugin has no stop hook to keep the run going). Before you stop, `LEDGER_STATUS`: any `pending` or `needs_doc` point means the run is not done — never stop on a context budget or because nothing seems left to save; offer the next wave. The same open count after three waves in a row → stop and list the stuck points (question and why).

**Clean up before you finish** (the plugin has no stop hook to do it for you). With writes allowed, `APP_STUDIO_RUN action=verification_summary` lists `records_left_behind`: the records your live checks created that are still in the user's account. Deletes allowed → delete each with `EXECUTE_PHANTOM_NODE` (`action_id=httprequest`, method `DELETE`, the delete path it lists; no id returned → find it with a GET first), then ask for the summary again until it lists none. Deletes not allowed, or a DELETE failed → name each remaining record as left behind. Never finish with a created record unnamed.

Answer with each agent's artifact, points resolved / parked / refused, and anything it found (ask
before registering or ingesting it), then the coverage change. Every
artifact is pending review — offer `/refold:review-candidates <slug>`.
