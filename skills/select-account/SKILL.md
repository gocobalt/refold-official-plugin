---
name: select-account
description: Pick the linked account the session's test runs authenticate as.
argument-hint: "[account name or id]"
disable-model-invocation: true
---

# Refold — select an account

Input: $ARGUMENTS

`MANAGE_LINKED_ACCOUNT action=LIST` (id, name, environment). The input may be an id, a name,
or part of one: exactly one match → `SET_LINKED_ACCOUNT action=SELECT linked_account_id=<id>` and confirm. Several or
none → show the list and ask; no input → show the list and ask. The choice is the session's — the
mapping and connector tools use it too. Never pick an account the user did not confirm: whose data a
test touches is their call. If the list fails (a backend error), say so and suggest `/refold:doctor`.
