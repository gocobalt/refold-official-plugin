---
name: documents
description: Find, show or write a Refold project's documents — a workflow's plan and whether it is approved, field mappings, test reports, discovery notes, project plans and runbooks. Use when asked to see or save one of those documents; not to write a workflow's plan (plan-workflow) or build it (build).
argument-hint: "[workflow or project] [which document]"
---

# Refold — project documents

Input: $ARGUMENTS (the words given with this command; where none were filled in here, the user's request). When the agent started this skill the input may be partial: take the workflow or project from the
conversation, or the session's target (`MANAGE_CONTEXT action=get`). Neither → ask which.

## Show one
- **A workflow's plan** → `MANAGE_CONTEXT action=get target=workflow:<id>`: `plan` has its version and status. With
  `include_plan=true` it also returns the text.
- **A mapping** → `GET_MAPPING workflow_id=<id>`, then `policy_id=<id>` for its fields.
- **A test report** → `$refold:test-report`.
- **Anything else** → `MANAGE_PROJECT action=DOCUMENTS project_id=<id>` lists the project's uploads and the documents
  this session saved, each with a path for `read_file`. A runbook, notes, report or project plan from another session
  is not listed and can't be read here: tell the user it is on the project's **Documents** page in Refold.
- **What was decided** → `read_file /artifacts/workflow-decisions-<workflow id>.md`.

Answer with the document's title, when it changed, its status, and what it says that matters to the question. Don't
paste a long document whole.

## Write one
Read `/refold/playbook/docs/project-documents.md`: which document to write when, its path under `/artifacts`, and its
sections. Then `write_file` it there. It is saved to the project's Documents, and Claude Code shows a button that opens it.
- Write facts you checked or the user gave you, each with where it came from. Leave an open question as a question.
- Change a document this session wrote instead of adding a second one on the same subject.
- Never write a secret, a token or a customer's personal data into a document.
- Nothing is saved without a project or app to file it under: if the write says so, tell the user.
- Never write the decisions file yourself: Refold keeps it from the user's answers.
