---
name: load-skill
description: Load an approved Refold skill, playbook or other library artifact into the session — by name, app or path — so the next build or fix follows it. Read only.
argument-hint: "<skill name, app slug or path>"
---

# Refold — load a skill

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request)

Use the session's target (an agent passes its own `target=`) and never switch it.

1. A path (`/orgs/…`, `/refold/…`) → go to step 2. Otherwise find it as `$refold:search-knowledge` does:
   `SEARCH_INDEX query=<the name or task> app_slug=<the app | org | refold>`. Group the hits by `content_url`: one artifact → use it, several → list title + path
   and ask which, none → say so.
2. `read_file <path>`.

A **pending draft** (its path has `.pending`) has not been reviewed: show its digest, say it is pending,
and do not follow it. Otherwise answer with the title, the path and a three-line digest of what it tells
you to do — then follow it for the rest of the session. Read only.
