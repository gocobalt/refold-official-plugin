---
name: verify-app
description: Verify an application's existing App Studio contracts, behaviours, skills and patterns against its live API through one linked account — no authoring. Ends with a summary of what verified, what needs a scope and what could not run.
argument-hint: "<app slug>"
disable-model-invocation: true
---

# Refold — verify an app

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

Read `/refold/playbook/app_studio/verification/verification_loop.md` with `read_file` and
follow it — it holds the scope rules, the per-endpoint calls, how to read each result and the evidence
format. This command authors nothing: it checks App Studio artifacts that already exist.

1. **The app.** `APP_STUDIO_RUN action=list_apps`. Match the slug; no slug or no match →
   show the enabled apps and ask (AskUserQuestion (in another agent, its own way of asking the user)). Never guess a slug. Then
   `SET_CONTEXT target=app:<slug>`.
2. **Scope.** `APP_STUDIO_RUN action=list_workspaces` → ask the workspace (AskUserQuestion:
   production / test) → `action=list_accounts environment=<ws>` and show the status table. An `expired`
   or `not_connected` account the user picks → `EDIT_APP_STUDIO_RUN action=connect_url`, print the link in chat, wait for
   the user, list again. Ask once: allow writes? Only if yes, ask once: allow deletes (cleanup)? Then
   `EDIT_APP_STUDIO_RUN action=set_scope`. `success: false` → relay its reason and ask again. No account → stop: nothing can
   be verified without one.
3. **What to check.** `EDIT_APP_STUDIO_RUN action=verify` lists the app's App Studio artifacts with
   their status. None → say so and offer `$refold:train-app <slug>`.
4. **Loop.** Each `not_verified`, `reverify_needed`, `needs_scope` or `unverified` artifact, per the
   playbook. Live calls go through App Studio's own tools only — `GET_EXTERNAL_ACTIONS`,
   `GET_NODE_INPUT_FIELD_MAPPING`, `EXECUTE_PHANTOM_NODE` — which run as the scope's
   account under its write/delete rules, on the app's target; never with another `target`. Record each artifact
   with one `EDIT_APP_STUDIO_RUN action=record_verification`. Put the `needs_live_test` points the check answered
   (`LEDGER_STATUS area_id=<n>`) in `result.points` — a verified result closes them.
5. **Finish.** Before the summary, `EDIT_APP_STUDIO_RUN action=verify` again: an artifact you have not checked this round → check it first (the plugin has no stop hook to send you back). **Clean up before you finish** (the plugin has no stop hook to do it for you). With writes allowed, `APP_STUDIO_RUN action=verification_summary` lists `records_left_behind`: the records your live checks created that are still in the user's account. Deletes allowed → delete each with `EXECUTE_PHANTOM_NODE` (`action_id=httprequest`, method `DELETE`, the delete path it lists; no id returned → find it with a GET first), then ask for the summary again until it lists none. Deletes not allowed, or a DELETE failed → name each remaining record as left behind. Never finish with a created record unnamed. Then relay `action=verification_summary` as it reads. Failed
   artifacts went back to review → offer `$refold:review-candidates <slug>`.
