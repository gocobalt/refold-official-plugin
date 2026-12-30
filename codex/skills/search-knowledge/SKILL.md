---
name: search-knowledge
description: Search the org's Refold knowledge — its library (contracts, behaviours, patterns, skills, use cases) and memory — for what already exists about an app or a task. Use before building, fixing or saving something an artifact may already cover. Read only.
argument-hint: "<what you are looking for> [app slug] [layer]"
---

# Refold — search knowledge

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

Every search names one scope (`app_slug`, required): an app's library (no target needed), `refold` for
Refold's own playbooks (nodes, workflow patterns, error resolution), `corpus` for the indexed vendor docs,
or `org` for the org's memory and uploads. Leave `kind` out. A refused slug comes back with the valid ones.

Use the session's target (an agent passes its own `target=`) and never switch it:

- `SEARCH_INDEX query=<the request in plain words> app_slug=<app | refold | corpus | org>`
- a listing ("every Jira contract") → `FILTER_INDEX [app_slug=<slug>] kind=<layer>
  [title_contains=<word>] [sort_by=confidence]`
- add `include_pending=true` to see drafts awaiting review as well.

Memory: `app_slug=org` finds the org's playbooks. Learned memory is kept per project and is not indexed:
list and read it with `ls` / `read_file` on `/memory/project/` (the target's project; each
memory is tied to one workflow, `<slug>__<workflow_id>.md`, or is project-wide). Connector and App Studio
targets (`connector:`, `app:`) have no project, so playbooks only.

Results are page chunks: group them by `content_url` (each is one artifact) and keep the best chunk's
summary. Nothing found → retry once with fewer words or no `kind`, then say so; an empty result explains
itself (unknown kind, no index yet) — relay that line.

Answer with a table: title, layer, app, summary, path, and **pending** for a draft under `.pending`.
Offer `$refold:load-skill <path>`. Read only.
