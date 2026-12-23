# Refold

Build, test, fix and publish [Refold](https://www.refold.ai) integrations from Claude Code. The plugin connects Claude to
your Refold workspace and adds commands and subagents for workflows, failed runs, field mappings, connectors, app
knowledge and tests. Workflows you build arrive in Refold as drafts and go live only when you say yes.

## Install

You need Claude Code, `python3`, and a Refold account in an organization where an admin has turned on **Build with
Claude** (**Settings > Preferences > AI Features**).

```
/plugin install refold --marketplace gocobalt/refold-official-plugin
```

Then sign in: `/mcp` → `refold` → **Authenticate**, and pick your workspace in the browser. There is no token to copy.
Before Claude Code 2.1.275, run `/plugin marketplace add gocobalt/refold-official-plugin`, then
`/plugin install refold@refold-official`.

**Self-hosted Refold, the Claude app, claude.ai or Cowork:** follow **Settings > Integrations > Build with Claude** in Refold,
which gives the commands and the download for your deployment. Details: [Build with Claude](https://docs.refold.ai/v3/agents/claude-code).

## Try it

| Type | What happens |
|---|---|
| `/refold:build sync new CRM contacts to our ERP` | Claude writes a plan for you to approve, then builds and tests the workflow as a draft. |
| `/refold:analyze-execution <execution id>` | Claude finds the failing node and the last good run, and reports the cause. |
| `/refold:health org 24h` | Claude shows runs, failures and failure rate for your organization's workflows (up to 25). |

## Commands

Each starts with `/refold:`. Claude Code shows its arguments as you type.

| For | Commands |
|---|---|
| **Building workflows** | `build` plans, builds and tests a workflow · `plan-workflow` writes only the spec · `edit-workflow` changes an existing one · `find-workflow-templates` finds similar workflows · `build-workflow-from-templates` starts from one of them · `configure-workflow` sets config fields · `workflow-status` shows versions, recent runs and the last test |
| **Testing and publishing** | `run-node` runs one node · `test-workflow` runs the whole workflow in test mode · `publish-workflow` checks the last test, then publishes on your explicit yes · `rollback-workflow` restores a published version into the draft |
| **Watching runs** (read only) | `health` shows failure rates · `executions` lists runs · `execution-status` shows everything about one run · `issues` groups failures by error |
| **Fixing failures** | `analyze-execution` diagnoses a run, an Issue or a time window · `fix-execution` also fixes it, as a draft · `recovery-queue` lists failed records · `correct-record` stages a corrected payload you approve · `replay-records` replays records after your yes |
| **Field mappings** | `build-mapping` matches and finalizes fields · `test-mapping` runs the mapping on a sample · `mapping-status` shows what is mapped |
| **Connectors** (org members) | `build-connector` builds a connector from API docs, or adds actions and auth to an existing app |
| **App Studio** (org members) | `train-app` runs the whole training · `ingest-docs`, `discover-entities`, `add-entity`, `add-question` and `author-entity` run one step · `review-candidates` approves or rejects what was written · `app-status` shows coverage · `verify-app` checks it against the live API |
| **Acceptance Testing** (org members, where turned on) | `generate-tests` writes criteria and evidence · `add-test` adds one criterion · `rebuild-evidence` updates evidence after a change · `run-tests` runs it and gives verdicts · `test-report` shows a report |
| **Workflow Testing** (org members, where turned on) | `workflow-test-cases` writes test cases from the workflow's specification and code, and runs one only when you ask |
| **Knowledge and documents** | `search-knowledge` searches your library and memory · `load-skill` loads a library skill · `save-playbook` (formerly `save-memory`) saves an org-wide rule · `save-skill` saves an app finding for review · `capture-learnings` proposes findings from this session · `remember` saves a note as typed · `documents` shows or writes project documents |
| **Session and setup** | `select-workflow` and `select-account` set what Claude works on and runs as · `status` shows them · `connect` checks the sign-in · `doctor` diagnoses problems and gives the fix |

## Subagents

Claude hands work to these; each works only on the target it is given.

| Subagent | What it does |
|---|---|
| `refold:analyst` | Diagnoses a failed run |
| `refold:fixer` | Applies a diagnosed fix to a draft |
| `refold:mapper` | Builds or tests a field mapping |
| `refold:connector-builder` | Builds a connector or a custom action |
| `refold:app-extractor` | Writes one part of an app's knowledge in App Studio |
| `refold:workflow-template-finder` | Finds similar workflows; read only |
| `refold:auto-learning` | Saves what a session proved about an app, as drafts, in the background |

## What the plugin runs, sends and stores

This is the whole list. The plugin sends no analytics or telemetry.

### Network

The plugin talks to one place: the Refold deployment it was installed from (the URL in `.mcp.json`, by default
`https://api.refold.ai`).

| Destination | When | What is sent |
|---|---|---|
| `<deployment>/mcp/plugin/<server id>` (the MCP server in `.mcp.json`) | Every Refold tool call | The tool's name and arguments: the workflow, run, connector, mapping or app it works on, and the code, files or payloads you asked Claude to write. An `X-Refold-Session` header and Claude's own sign-in go with it. |

Claude handles the sign-in and keeps the token; the plugin's scripts cannot read it.

`build-connector`, `train-app`, `ingest-docs` and the `app-extractor` subagent read API documentation with Claude Code's own
`WebFetch` and `WebSearch`, from the URLs you give or the vendor's public docs. A URL given to `FETCH_DOC_PAGE` is fetched
by Refold's server, not your machine.

### Hooks that send to Refold

The following (`hooks/memory.json`, Claude Code 2.1.295 or later) call `MEMORY_HOOK` on the same MCP server, without Claude asking:

| Hook | What is sent |
|---|---|
| `PostToolUse` on `AskUserQuestion` | The questions Claude asked you and the answers you picked, with their ids |
| `SessionStart` after a compaction | The conversation id. Refold answers with the memory of the workflow or project you are working on. |

Refold keeps your answers about a workflow in its decision log, and records your answer to a plan's approval question
with your email and the time. In a conversation with no Refold target, answers are not kept there. The `auto_learning` setting below does not change this. No hook sends what you type.

### Document panel (mod): the tools it calls itself

The document panel is a mod (`hooks/documents.tsx`, named in `hooks/ui.json`). It calls four Refold tools itself, without
Claude asking, to show you a document saved in Refold.

**When:** only when you click a document's button or **Refresh**. It never calls a tool on its own or on a timer.

**Which tools, and what each call sends:**

| Tool | Called when you open or refresh | What is sent | What comes back |
|---|---|---|---|
| `MANAGE_CONTEXT` (`action=get`, `include_plan=true`) | A plan | The workflow id | The saved plan |
| `MANAGE_TEST_REPORT` (`action=get`) | A test report | The report id, and its workflow id if known | The saved report |
| `GET_MAPPING` | A field mapping | The mapping id, the page size and the offset | The saved mapping, a page at a time |
| `read_file` | A project document or process map | Its path in Refold, a line limit, and its project or workflow if known | The document's text |

**Where it goes:** only to the Refold MCP server whose call saved the document (by default
`https://api.refold.ai/mcp/plugin/claude`).

**What `mcp.call` does:** it is the panel's only way out. It is Claude Code's own function for calling a tool on an MCP server
you are connected to, and it uses your existing sign-in, which the panel never sees. The panel uses it only for the four
tools above. All four only read your documents; the first time a session opens a workflow's plan, Refold also copies that
workflow's files into the session's Refold workspace.

**What `state.get` reads:** what the panel itself stored in Claude Code's session state: the open document's ids, path and
title, and the text it last loaded from Refold. Of that, only the ids and paths in the table are sent, when you click
**Refresh**. The document's text, your conversation and the files on your machine are never sent.

**How it finds documents:** it looks at each finished tool call Claude Code draws, and takes the ids and path from the Refold
calls that saved a document. It ignores every other call. Versions of Claude without plugin panels show no button;
everything else works.

### Memory and learning

Both are on by default. To turn them off, set `auto_learning` to `off` with `/plugin configure`.

- **Memory** (`skills/learn`): when you state a rule, preference or decision about the Refold workflow or project you are
  working on, Claude saves a short note to that project's memory with `write_file` and tells you in one line. You see it in
  **Project Settings > Memory**. Without a Refold target, nothing is saved.
- **Learning:** when a session proves something reusable about an application, the `refold:auto-learning` agent saves it to
  your Refold library as a draft, which is used only after someone approves it. It runs at most three times in a session. After
  more than five drafts, Claude asks once whether to review them, and approves or rejects what you decide with
  `REVIEW_LEARNINGS`. An admin can turn it off for everyone in **Settings > Agent configuration** (**Auto Learning**).

The learning hooks run on your machine and send nothing to Refold. They work by adding hidden lines to the conversation: on a
session's first Refold calls, that Claude may save what it learns; and once for each stage reached, such as a plan published
or a test run that succeeded, that it is time to. To see that a stage was reached, they read the call and result of
`write_file`, `edit_file`, `GEN_DOC`, `GENERATE_CODE`, `EXECUTE_WORKFLOW`,
`EDIT_WORKFLOW_VERSION`, `EDIT_MAPPING_VERSION`, `EditConnector`, `EditAction`, `EditWebhookTrigger`, `SAVE_TEST_REPORT`,
`WRITE_REPORT`, `FINALIZE_MAPPING`, `RUN_NODE_IN_WORKFLOW`, `EXECUTE_PHANTOM_NODE`, `MATCH_SCHEMAS`, `GET_RESOLUTION_PLAYBOOK`.

### Commands run on your machine

All are in `hooks/hooks.json` or `.mcp.json`. They send nothing to Refold and open no connection.

| Command | When | Why |
|---|---|---|
| `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/refold hook session-start` | A session starts or resumes, or after `/clear` | Records which conversation this Claude Code process holds |
| `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/refold hook session-compact` | After a compaction | Reminds Claude to reload the Refold memory |
| `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/refold hook pre-tool-use` | Before a Refold tool call | Limits the auto-learning agent to its own reads and drafts, and tells Claude when to learn |
| `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/refold hook agent-start` · `hook post-tool-use` | A subagent starts; after the tools listed above | Start and limit learning |
| `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/refold session-header` | Before Claude connects to Refold (`headersHelper`) | Prints the `X-Refold-Session` header, so each conversation keeps its own workflow and account |
| `ps -o ppid=,args= -p <pid>` | From the session hook and `session-header` | Finds the Claude Code process they run under |
| `sh ${CLAUDE_PLUGIN_ROOT}/hooks/ask-….sh` | Before the risky calls below | Asks you first |

The Python scripts (`scripts/refold`, `scripts/refoldhooks/`) use only the standard library and start no other program than `ps`.

The `ask-….sh` scripts make Claude Code ask you even when the tool is allowlisted. Each prints a fixed "ask the user" answer or
nothing, runs only `grep` and `printf`, and never allows a call.

| Script | Asks before |
|---|---|
| `ask-irreversible.sh` | `RETRY_DLQ_MESSAGES`, `RETRY_NODE`, `resolve_dlq_message`, `update_dlq_message`, `set_dlq_analyses`, `RUN_DESTINATION_WORKFLOW` or `EDIT_DLQ` |
| `ask-dlq-write.sh` | A `MANAGE_DLQ` call that changes a record |
| `ask-live-run.sh` | A workflow run that is not a test run |
| `ask-use-live.sh` | A call to an app's live connection instead of its sandbox (`use_live`) |
| `ask-publish-version.sh` | Publishing or restoring a workflow or mapping version |
| `ask-publish-connector.sh` | Publishing a connector version |
| `ask-auth-change.sh` | Changing a connector's or app's auth or auth profile |
| `ask-delete.sh` | Deleting an action, a trigger, an auth profile or a config field |
| `ask-linked-account.sh` | Creating a linked account or a connect link |
| `ask-project-change.sh` | Publishing a project, replacing its pages or importing a workflow into it |
| `ask-portal-branding.sh` | Changing the hosted portal's colour or logo |
| `ask-review-learnings.sh` | Approving or rejecting learning drafts |

### Files written on your machine

All are under `~/.refold`. Delete that folder to remove everything the plugin stored.

| File | What it holds |
|---|---|
| `~/.refold/session-id` | A random id for this install, sent as `X-Refold-Session` with a hash of the conversation id (or the process id, until that is known). Set `REFOLD_SESSION=<name>` to use your own. |
| `~/.refold/windows/<process id>` | Which conversation each Claude Code process holds. Entries older than 30 days are deleted. |
| `~/.refold/learning/<conversation id>.json` | The stages already announced, how many times the auto-learning agent started, and the draft files it saved. Entries older than 14 days are deleted. |
| `~/.refold/plugin.log` | Hook activity, only when `REFOLD_DEBUG=1` is set. |

Each file is written through a temporary file in the same folder (`.learning.*.tmp`, `.window.*.tmp`, `.session-id.*.tmp`).

## Support, privacy and license

- **Product and security questions:** [support@refold.ai](mailto:support@refold.ai). For sign-in and connection problems, run `/refold:doctor` first.
- **Privacy policy:** https://www.refold.ai/privacy-policy
- **License:** [MIT](LICENSE)
