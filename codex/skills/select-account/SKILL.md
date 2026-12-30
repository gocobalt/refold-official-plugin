---
name: select-account
description: Pick the linked account the session's test runs authenticate as.
argument-hint: "[account name or id]"
disable-model-invocation: true
---

# Refold — select an account

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

`MANAGE_LINKED_ACCOUNT action=LIST` (id, name, environment). The input may be an id, a name,
or part of one: exactly one match → `SET_LINKED_ACCOUNT action=SELECT linked_account_id=<id>` and confirm. Several or
none → show the list and ask; no input → show the list and ask. The choice is the session's — the
mapping and connector tools use it too. Never pick an account the user did not confirm: whose data a
test touches is their call. If the list fails (a backend error), say so and suggest `$refold:doctor`.

An app that has a sandbox (a safe copy with test data, no sign-in needed) can be tested on it: ask the
user, then `SET_LINKED_ACCOUNT action=SELECT_PROFILE application_slug=<slug> auth_profile=sandbox`, and
`auth_profile=default` to go back to the live app. In a project the choice applies only to
tests in that project as that account; outside one, to every test as that account outside projects. Either way it
holds for everyone in the org, so say so when you ask.
