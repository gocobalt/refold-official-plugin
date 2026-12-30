---
name: plan-workflow
description: Research and write the spec for a Refold workflow (trigger, actions, fields, playbooks) and publish it for approval — no code.
argument-hint: "<what the workflow should do>"
disable-model-invocation: true
---

# Refold — plan a workflow

Request: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

Steps 0–1 of `$refold:build`, then stop.

- Nothing after the command → ask what the workflow should do (one question, with an example).
- `MANAGE_CONTEXT action=get`. A description → new build: `CREATE_WORKFLOW` with the
  apps the user confirmed — never guess a slug, discover with `GET_EXTERNAL_ACTIONS` and ask.
  A workflow name or id → target it like `$refold:build` does and plan the change to its spec.
- Research the trigger (`GET_AVAILABLE_EVENTS`), the actions and their fields, and the org's
  playbooks (`SEARCH_INDEX app_slug=refold`, then each app's slug). Write `/workspace/spec.md` with the
  sections in `/refold/playbook/docs/implementation-plan.md` and save it with `GEN_DOC` — it lands on the
  project's Documents.

Finish with a short outline (in Claude Code the full plan opens from the **Implementation plan** button on the GEN_DOC call), then
ask the exact question `GEN_DOC` returned with `AskUserQuestion` (in another agent, its own way of asking the user), options `Approve` and `Request changes`. A
change request → edit the plan, `GEN_DOC` again, ask again. No code: `$refold:build` picks it up from here (in another
agent, it passes the token `GEN_DOC`'s note gave, to record the user's yes).
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
