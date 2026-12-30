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
| **Session and setup** | `select-workflow` and `select-account` set what Claude works on and runs as · `status` shows them · `connect` checks the sign-in · `doctor` diagnoses problems and gives the fix · `upgrade` updates the plugin when your deployment serves a newer one |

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

## Codex

The same skills and MCP server work in Codex. `.codex-plugin/plugin.json` and `mcp.json` sit beside Claude's
`.claude-plugin/` and `.mcp.json`; Codex connects to `<deployment>/mcp/plugin/agent`, so the server words its
tools for it (no `AskUserQuestion` or `TodoWrite` there), and it skips `hooks/` and `scripts/`, which speak
Claude Code's protocol.

From GitHub (Refold cloud at `https://app.refold.ai`):

```
codex plugin marketplace add gocobalt/refold-official-plugin
codex plugin add refold@refold-official
codex mcp login refold
```

From your own deployment: Codex installs a marketplace from a folder or a git repo, not a URL, so each deployment
serves a script that downloads its bundle, installs the plugin and signs in (Refold → Integrations → Build with
agents → Codex prints it):

```
curl -fsSL <deployment>/mcp/plugin/_catalog/codex-install.sh | sh
```

`codex mcp login` opens Refold in the browser: pick the workspace and approve, as in Claude. On a tagged
deployment the marketplace and server carry the tag (`refold@refold-uat`, `codex mcp login refold-uat`).
Commands are skills there, invoked as `$refold:build`, `$refold:health` and so on; the ones Claude never
starts on its own aren't picked up unasked in Codex either (`agents/openai.yaml` beside each). Codex runs no
hooks, so Refold's server asks instead: a call the `PreToolUse` hook would confirm is refused once with a token,
and the agent asks you before sending it back. A plan's approval works the same way: `GEN_DOC` gives the agent a
token, and the build it starts after your yes passes it, which records the approval on the plan with your email.

Learning needs no hooks there: Refold's server opens its introduction with the learning rule (the part Codex
always shows its model), adds the reminders the hooks would give to the end of a tool's result, and the agent starts `$refold:learn`. Findings wait for review as drafts (the server takes at most three
hand-offs a session, and only after it served the rubric) and what you stated goes to the project's memory, as in
Claude Code. After Codex compacts a conversation, the next Refold call brings the target's memory back. Your answers
to the agent's questions go to the workflow's decision log through `RECORD_ANSWERS`, which the agent calls;
`$refold:remember` works too. Turning Auto Learning off in Refold (**Settings > Agent configuration**) stops
learning; `auto_learning` is a Claude Code setting.
Each Codex conversation keeps its own Refold session (target and defaults), told apart by the conversation id Codex
puts on each call. A Codex that sends none shares one session between its windows: pass `target=` on each call there.

Codex waits about a second for a plugin's MCP server unless the turn names one of its skills: a first message
that asks for Refold without `$refold:…` can start before the tools are listed. Name the skill, or raise
`mcp_optional_startup_grace_ms` in `~/.codex/config.toml`.

### ChatGPT

ChatGPT takes a plugin as an uploaded zip (**Plugins > Add**). Each deployment serves its own at
`<deployment>/mcp/plugin/_catalog/chatgpt-plugin.zip`, which Refold → Integrations → Build with agents links to. It is
what Codex gets, less the skills that need a terminal (`connect`, `doctor`, `upgrade`), with the manifests written the
way ChatGPT's upload takes them (`PluginCatalog.chatgpt_plugin` in the AI service).

There is deliberately no root `plugin.json` (the Agent Plugins format): Codex reads it first and then shows
at most 64 KB of a plugin's MCP tool schemas, a small part of Refold's.

## Updating

`/refold:upgrade` in Claude Code or `$refold:upgrade` in Codex compares the installed version with the one your
deployment serves and, when it is newer, updates: in Claude Code `claude plugin marketplace update <marketplace>`
then `claude plugin update refold@<marketplace>` (restart Claude Code); in Codex installed from GitHub
`codex plugin marketplace upgrade refold-official` then `codex plugin add refold@refold-official`, otherwise the
install script again, as `| sh -s -- upgrade`. Both keep the sign-in (start a new Codex session).

## What the plugin runs, sends and stores

This is the whole list. The plugin sends no analytics or telemetry.

### Network

The plugin talks to one place: the Refold deployment it was installed from (the URL in `.mcp.json`, by default
`https://app.refold.ai`).

| Destination | When | What is sent |
|---|---|---|
| `<deployment>/mcp/plugin/<server id>` (the MCP server in `.mcp.json`) | Every Refold tool call | The tool's name and arguments: the workflow, run, connector, mapping or app it works on, and the code, files or payloads you asked Claude to write. An `X-Refold-Session` header and Claude's own sign-in go with it. |
| `<deployment>/mcp/plugin/_catalog/marketplace.json` | `/refold:upgrade` | Nothing: it reads the version the deployment serves. |

Claude handles the sign-in and keeps the token; the plugin's scripts cannot read it.

`build-connector`, `train-app`, `ingest-docs` and the `app-extractor` subagent read API documentation with Claude Code's own
`WebFetch` and `WebSearch`, from the URLs you give or the vendor's public docs. A URL given to `FETCH_DOC_PAGE` is fetched
by Refold's server, not your machine.

### Hooks that send to Refold

The following (`hooks/memory.json`, Claude Code 2.1.295 or later) call `MEMORY_HOOK` on the same MCP server, without Claude asking:

| Hook | What is sent |
|---|---|
| `PostToolUse` on `AskUserQuestion` | The questions Claude asked you and the answers you picked or typed, with their ids |
| `SessionStart` after a compaction | The conversation id. Refold answers with the memory of the workflow or project you are working on. |

Refold keeps your answers about a workflow in its decision log, and records your answer to a plan's approval question
with your email and the time. In a conversation with no Refold target, answers are not kept there. The `auto_learning` setting below does not change this. No hook sends your prompts.

### Document panel (mod)

The document panel is a mod (`hooks/documents.tsx`, named in `hooks/ui.json`). It shows you a document saved in Refold.
**It calls no tool and sends nothing**, to Refold or anywhere else.

**Where the document comes from:** when Claude saves a plan, field mapping, test report, project document or process map,
Refold reads the saved document back and returns that copy on the last line of the same call's result. The panel draws
that copy, not what Claude wrote. Claude reads the line too, as it reads any tool result.

**When it opens:** only when you click a document's button. If Claude saves the document again while the panel is open,
the panel shows the new version.

**What it can't show:** an approval you gave after the plan was saved, and a document longer than 90,000 characters.
Look at both in Refold.

**What it keeps:** the open document's title, text and id, in Claude Code's session state on your machine.

**How it finds documents:** it looks at each finished tool call Claude Code draws, and takes the document from the Refold
calls that saved one. It ignores every other call. Versions of Claude without plugin panels show no button, and neither
does a Refold deployment that does not send the copy yet; everything else works.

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
| `ask-test-connection.sh` | Choosing whether tests as a linked account use an app's sandbox or the live app (in a project, only the tests there) |
| `ask-project-change.sh` | Publishing a project, replacing its pages or importing a workflow into it |
| `ask-portal-branding.sh` | Changing the hosted portal's colour or logo |
| `ask-review-learnings.sh` | Approving or rejecting learning drafts |

When you run `/refold:upgrade`, Claude runs `curl -fsSL <deployment>/mcp/plugin/_catalog/marketplace.json`, then
`claude plugin marketplace update <marketplace>` and `claude plugin update refold@<marketplace>`: it compares the installed
version with the deployment's and, when it is newer, updates the plugin.

### Files written on your machine

All are under `~/.refold`. Delete that folder to remove everything the plugin stored.

| File | What it holds |
|---|---|
| `~/.refold/session-id` | A random id for this install, sent as `X-Refold-Session` with a hash of the conversation id (or the process id, until that is known). |
| `~/.refold/windows/<process id>` | Which conversation each Claude Code process holds. Entries older than 30 days are deleted. |
| `~/.refold/learning/<conversation id>.json` | The stages already announced, how many times the auto-learning agent started, and the draft files it saved. Entries older than 14 days are deleted. |
| `~/.refold/plugin.log` | Hook activity, only when `REFOLD_DEBUG=1` is set. |

Each file is written through a temporary file in the same folder (`.learning.*.tmp`, `.window.*.tmp`, `.session-id.*.tmp`).

In Codex the plugin runs no hooks or scripts and writes nothing itself: Codex calls `<deployment>/mcp/plugin/agent`
with its own sign-in. The install script (`codex-install.sh`, above) unpacks the plugin under
`~/.refold/codex/<marketplace>` and runs `codex plugin marketplace add`, `codex plugin add` and `codex mcp login`;
`$refold:upgrade` runs it again.

## Support, privacy and license

- **Product and security questions:** [support@refold.ai](mailto:support@refold.ai). For sign-in and connection problems, run `/refold:doctor` first.
- **Privacy policy:** https://www.refold.ai/privacy-policy
- **Terms of use:** https://www.refold.ai/terms-of-use
- **License:** [MIT](LICENSE)
