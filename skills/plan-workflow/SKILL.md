---
name: plan-workflow
description: Research and write the spec for a Refold workflow (trigger, actions, fields, playbooks) and publish it for approval — no code.
argument-hint: "<what the workflow should do>"
disable-model-invocation: true
---

# Refold — plan a workflow

Request: $ARGUMENTS

Steps 0–1 of `/refold:build`, then stop.

- Nothing after the command → ask what the workflow should do (one question, with an example).
- `MANAGE_CONTEXT action=get`. A description → new build: `CREATE_WORKFLOW` with the
  apps the user confirmed — never guess a slug, discover with `GET_EXTERNAL_ACTIONS` and ask.
  A workflow name or id → target it like `/refold:build` does and plan the change to its spec.
- Research the trigger (`GET_AVAILABLE_EVENTS`), the actions and their fields, and the org's
  playbooks (`SEARCH_INDEX app_slug=refold`, then each app's slug). Write `/workspace/spec.md` and publish it with `GEN_DOC` —
  it lands on the project's Documents.

Finish by showing the spec's outline and asking the user to approve it. No code: `/refold:build`
picks it up from here.
- When you must ask, ask once, with the options listed, and wait. Never guess an id, a name or a slug.
