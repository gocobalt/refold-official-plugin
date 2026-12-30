---
name: save-playbook
description: Save an org playbook — a rule for how this org wants integrations built (naming, error handling, config, account conventions) — so every later build, in every project, starts from it.
argument-hint: "\"<the rule>\""
disable-model-invocation: true
---

# Refold — save a playbook

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

A playbook is **how this org builds**, stated by a person: "wrap every write node in try/catch and route
failures to the DLQ". It is read at the start of every build and outranks Refold's defaults. A fact about
how an application behaves is not a playbook — that is `$refold:save-skill`.

1. The rule must come from the user. Nothing given → ask for it. A finding about one app → say it belongs
   in the library and offer `$refold:save-skill` instead.
2. Dedup: `SEARCH_INDEX query=<the rule> app_slug=org`. A playbook that already says it → show it
   and stop. One that says something close → show both and ask: update that one or add a new one.
3. Show what will be saved — a kebab-case name, a one-line description, the rule in the user's own
   words — and ask to confirm (AskUserQuestion (in another agent, its own way of asking the user)).
4. `write_file /memory/<name>.md` with frontmatter `name`, `description` and
   `metadata: {type: playbook}`, then the rule. Updating → `edit_file` on the existing path.

A playbook goes live as soon as Refold's check accepts it — there is no review queue. A bounce comes back
with the reason: relay it, fix it with the user, write again. Answer with the saved path. Never add a
rule the user did not state.

This command saves playbooks only: standards for the whole org, read in every project. A rule for one workflow or
one project is that project's memory. `$refold:remember <text>` saves it for this
workflow as typed, and with learning on Claude also saves what the user states in the chat.
