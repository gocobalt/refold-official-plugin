---
name: find-workflow-templates
description: Find the org's existing Refold workflows that are similar to a new one, by apps and intent, and show what each covers and what would need adapting. Read only.
argument-hint: "<description or app slug>"
disable-model-invocation: true
context: fork
agent: refold:workflow-template-finder
background: false
---

# Refold — find workflow templates

In an agent without the `refold:workflow-template-finder` subagent, do this yourself, following the rules in this plugin's `agents/workflow-template-finder.md`.

Request: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

A template is an existing workflow in this org. This command only finds, reads and compares them, with the builder tools. It never copies, creates or changes a workflow and never sets the session context or passes a target. It judges a workflow by its name, description and code, never by another build's spec: an agent sees only its own session's artifacts.

## 0. Read the request

- One word in slug form (lowercase letters, digits, `-`, `_`), like `hubspot` → an app slug.
- Anything else → a description, like `sync new Salesforce contacts to HubSpot`. Take from it the apps
  it names (as slugs), the objects (contacts, invoices, tickets) and the action (sync, create, update,
  notify) and trigger (webhook, schedule), when stated.
- Nothing → stop and return `Usage: /refold:find-workflow-templates <description or app slug>`, with
  both examples.

## 1. Search, in rounds

The calls run in rounds. Send each round's calls in one message: no call in a round needs another's
result, so never wait for one before sending the next. Put
`EDIT_WORKFLOW_VERSION` calls last: they run one at a time and split the parallel calls around
them. Merge rows by workflow id.

**Round 1:**
- **Each app:** `LIST_WORKFLOWS action=LIST scope=APPLICATION scope_id=<slug> limit=100`. Refused
  as an unknown slug → the org has no such app: say so and search the word by name instead.
- **Each distinctive word** (app names, objects): `LIST_WORKFLOWS action=LIST query=<word>
  limit=100`. `query` is a substring of the workflow name, so pass one word per call and skip filler
  ("workflow", "the", "from", "to").
- **Knowledge:** `SEARCH_INDEX query=<the request in plain words> app_slug=<scope>` (`app_slug` is
  required): once per app the request names (a two-app use case such as `salesforce__netsuite` matches
  either app), `app_slug=refold` for the workflow pattern (incremental sync, upsert, …), and `app_slug=org`
  for the org's own memory and uploads. An app slug argument → `SEARCH_INDEX query=<slug>
  app_slug=<slug>`. Hits are knowledge (use cases, skills, contracts, playbooks, memory) and never name a
  workflow, so never present a hit as one.

**Round 2:**
- **Org knowledge hits:** the apps (the folder after the org in `content_url`, `/orgs/<org>/<scope>/…`,
  when it is an app slug or slugs joined by `__`) and the objects in each hit's title and summary that
  the request did not already give, as more `LIST` calls.
- **More pages:** a round-1 `LIST` with `total_pages` of 2 or 3 → its remaining pages. More than 3 →
  narrow it with another word instead. A later `LIST` is never paged: more than one page → narrow it
  with another word in the next round.

## 2. Shortlist and read

Rank the merged rows on how well each fits the request, judged from its name and its description: the
intent first, then the apps, then published before draft, then the most recently updated. Names repeat
across apps and projects: a row lives in its `associated_project` when it has one, else in the app named
by its `slug`. Keep the top 5.

**Round 3:**
- **Each published one of the 5:** `GetWorkflow workflow_id=<id>`.
- **Each unpublished one:** until a workflow is published, its nodes and code live on a separate draft
  record and its own record holds only the start node, so find the draft:
  `EDIT_WORKFLOW_VERSION action=GET_DRAFT workflow_id=<id> peek_only=true`.

**Round 4:** `GetWorkflow` at each peeked draft's `id` (`exists: false` → at `<id>`).

`GetWorkflow`, always passing the id (an empty one reads the session's workflow), gives `nodes` and
`code`. A node's app is its `slug` when set (a `universal_connector` names its app only there), else
its `type` (an app slug, or a built-in node such as rule or code). The workflow's apps are its nodes'
apps. `code` holds the trigger, each node's inputs and the fields it maps. Report the workflow's own
id, never its draft's.

## 3. Compare

For each shortlisted workflow, against the request:
- **Covers:** the apps, objects, fields and steps the request needs that its code already has.
- **Needs adapting:** a requested app missing from its apps (swap one in), an app the request did
  not ask for (drop or swap it), a step the request needs that no node provides (a filter, a lookup, a
  different trigger), fields the request needs that the code never reads or maps, values fixed in the
  code for the template's own case (record ids, owners, object names, filters), the `RefoldConfig`
  fields it reads (the new workflow must set them up), and a held `draft_lock` on its `LIST` row
  (someone is editing it; building from it is still fine).

`GetWorkflow` returned `code_error` instead of `code` → compare that workflow on its apps only and
say its fields were not checked.

## Answer

Only these three, in this order, with nothing before, between or after them:
1. A table, best match first: name, id, published or draft, apps, covers, needs adapting. An app slug
   argument → only workflows that use that app, never another app's workflows.
2. One line: the best match and why.
3. The command to build from it, ready to run: `/refold:build-workflow-from-templates <id>`, plus
   `app=<slug>` with the real slug when an app needs swapping. Leave out a label whose value you don't
   know; never print a placeholder or brackets.

Nothing similar → say what was searched and offer `/refold:build <description>`.
