# refold

Refold from Claude Code: every Refold agent — builder, execution analysis, mapping, connector, App Studio —
through the shared plugin MCP server, with each agent's own tools, gates and session memory.

| Piece | What it does |
|---|---|
| `/refold:build <request \| workflow id>` · `find-workflow-templates <description \| app slug>` · `build-workflow-from-templates <template> [project=…] [app=…]` · `plan-workflow` · `edit-workflow` · `run-node` · `test-workflow` · `configure-workflow` · `workflow-status` · `rollback-workflow` · `publish-workflow` | Workflow builder: plan, find similar workflows to start from, build (from scratch or from an existing workflow as a template), edit, test node by node or end to end, configure, inspect, roll back — and publish only through `publish-workflow`, after a passing test and an explicit yes. |
| `/refold:analyze-execution <execution id \| issue \| workflow [window]>` · `/refold:fix-execution` | Execution analysis: failing node, last good run, playbook, report (one per Issue for a window) — and the fix as a builder draft. |
| `/refold:health` · `/refold:executions` · `/refold:execution-status` · `/refold:issues` | Observe, read only: runs and failure rate for a workflow, project or the org; a workflow's executions; everything about one run (errors, Issue, queue records, parent, last good run); Issues grouped by error hash with their history. |
| `/refold:recovery-queue` · `/refold:correct-record` · `/refold:replay-records` | Recovery queue: list a workflow's (or one run's) records, stage a corrected payload after your approval, replay corrected or safe-to-retry records after a yes. |
| `/refold:build-mapping` · `/refold:test-mapping` · `/refold:mapping-status` | Field mapping for a workflow: schemas → matches → finalize → transformation test. |
| `/refold:build-connector <docs \| slug>` | Universal connector or native app custom actions: setup, actions, connect an account, test. Org members only. |
| `/refold:train-app <app> [docs] [goal]` · `ingest-docs` · `discover-entities` · `add-entity` · `add-question` · `author-entity` · `review-candidates` · `app-status` · `verify-app` | App Studio training: ingest an app's docs, pick its objects, author and mark contracts, behaviours, patterns, skills and use cases against its coverage ledger — every artifact pending review until approved in `review-candidates`. With a workspace + linked account in scope, contracts and behaviours are verified against the live API (`verify-app` checks existing ones). Org members only. |
| `/refold:generate-tests <workflow>` | Acceptance Testing: read a workflow's spec, code, mappings and last test-mode run, then record its business criteria (ACC-NNN) and build evidence for each, ready to review and **Run all** in Refold. Executes nothing. Org members, in orgs with Acceptance Testing on. |
| `/refold:rebuild-evidence <workflow>` | Acceptance Testing: after a workflow change, check each evidence against the current nodes, then update the stale ones and add evidence where an acceptance has none. The criteria are never changed. Executes nothing. Org members, in orgs with Acceptance Testing on. |
| `/refold:add-test <workflow> "<criterion>"` | Acceptance Testing: record one criterion in your own words, only when no existing criterion states the same rule, and build its evidence. Never changes an existing criterion. Executes nothing. Org members, in orgs with Acceptance Testing on. |
| `/refold:run-tests <workflow> [ACC ids]` | Acceptance Testing: execute the evidence for every criterion, or the ones named, as the account you choose, judge each MET, FAILED or NOT VERIFIED, save the report and show the verdicts. Never changes the criteria or the evidence. Org members, in orgs with Acceptance Testing on. |
| `/refold:test-report <workflow> [report id]` | Acceptance Testing: the latest report, or a named one, from `/refold:run-tests` or **Run all** in Refold: the verdict per criterion and what changed since the previous run. Read only. Org members, in orgs with Acceptance Testing on. |
| `/refold:workflow-test-cases <workflow>` | Workflow Testing: read the workflow's functional specification and write its system integration test cases from it alone, then read the workflow and add component and component integration ones, into the file **Simulate ▸ Workflow Testing** shows in Refold. Runs a case only when you ask, as a test run, with mock replies for app nodes, and never changes the workflow. Org members, in orgs with Workflow Testing on. |
| `/refold:search-knowledge` · `load-skill` · `save-playbook` · `save-skill` · `capture-learnings` · `remember <text>` | Org knowledge and memory: search the library and memory, load a skill, save an org-wide rule as a playbook (live; `save-memory`, its old name, works for one release), save an app finding to the library (pending review), review the session for library findings worth keeping, or save a note to agent memory as typed (`remember`, written by Claude with `write_file`). |
| `/refold:documents [workflow or project]` | A project's documents: a workflow's plan and its approval, mappings, test reports, discovery notes, plans and runbooks. Shows one, or writes one to the project's Documents. |
| `/refold:select-workflow` · `/refold:select-account` · `/refold:status` | Session targets and the account tools run as. |
| `/refold:connect` · `/refold:doctor` | Sign-in, environment and server checks with the fix for each failure. |
| Subagents `refold:analyst` (Haiku), `refold:fixer` (Sonnet; applies a diagnosed fix to a draft), `refold:mapper`, `refold:connector-builder`, `refold:app-extractor`, `refold:workflow-template-finder`, `refold:auto-learning` (Haiku; runs in the background and saves what a session proved about an application as library drafts) | Each works on the target its task names, never the session's (no `SET_CONTEXT`), and runs in its own context (`@agent-refold:analyst`). |
| MCP server `refold` (`.mcp.json`) | `<deployment>/mcp/plugin/claude`, the same URL as the Refold connector in Claude: one flat tool list; a call works on its `target=` (`workflow:`, `test:`, `test_cases:`, `run:`, `project:`, `connector:`, `app:`) or on the session's (`SET_CONTEXT`), PRE/POST hooks enforced server-side. Claude signs in to it (`/mcp` → `refold` → **Authenticate**). Questions and the task list use Claude Code's own `AskUserQuestion` and `TodoWrite`. |
| `SessionStart` hook after a compaction (`hooks/hooks.json`, matcher `compact`) | Tells Claude to reload the target's agent memory (`MANAGE_CONTEXT action=get include_memory=true`) when no memory block came back. |
| `PreToolUse` hooks on Refold tools (`hooks/hooks.json`, `hooks/ask-*.sh`) | Ask you before a risky Refold call — a delete, a live run, publish or restore, a recovery-queue replay, an auth change — even when the tool is allowlisted. They only ever ask; none allows a call. |
| Agent memory hooks (`hooks/memory.json`, Claude Code 2.1.295+) | `mcp_tool` hooks call `MEMORY_HOOK` over the signed-in connection, with no model step: your AskUserQuestion answers go to Refold (a plan's approval, the workflow's decision log), and after a compaction the target's memory block comes back. No hook sends your prompts. |
| Agent memory (`skills/learn/SKILL.md`) | Nothing you type is sent to Refold for memory. When you state a rule, preference or decision about the Refold workflow or project the session targets, Claude saves it itself: one short note written with `write_file` to that project's memory, shown in **Project Settings > Memory**, and Claude says so in one line. A conversation with no Refold target saves nothing. It runs with the learning hooks below, so setting `auto_learning` to `off` stops it too; nothing is saved on a deployment that turns agent memory off. |
| Learning hooks (`hooks/hooks.json`) | On while the `auto_learning` setting is `auto` (the default). They run on your machine and send nothing to Refold. After a tool that can mark a stage (`write_file`, `edit_file`, `GEN_DOC`, `GENERATE_CODE`, `EXECUTE_WORKFLOW`, `EDIT_WORKFLOW_VERSION`, `EDIT_MAPPING_VERSION`, `EditConnector`, `EditAction`, `EditWebhookTrigger`, `SAVE_TEST_REPORT`, `WRITE_REPORT`, `FINALIZE_MAPPING`, `RUN_NODE_IN_WORKFLOW`, `EXECUTE_PHANTOM_NODE`, `MATCH_SCHEMAS`, `GET_RESOLUTION_PLAYBOOK`), a hook reads the call and its result and, once per stage and session, adds one hidden line that tells Claude to save what the session proved about an application and what you stated about the workflow or project: discovery saved, process map approved, spec published, code generated, a test run passed, published, connector saved, test report saved, error analysis written, mapping finalized, a node run passed, schemas matched, or a resolution playbook read. A stage reached inside a subagent is told to the main session when the subagent returns. Only a session that has called a Refold tool learns: its first Refold call is where Claude is told that it may also start learning on its own, when the session proves something reusable. The `refold:auto-learning` agent then saves drafts, pending review, to your Refold library. A second hook refuses that agent in a session that never used Refold, when learning is off, or after three runs in a session, and a third refuses its writes until Refold served it the rubric (`CAPTURE_LEARNINGS mode=auto`), which Refold refuses when your organization's Auto Learning is off. Past five drafts in a session, Claude asks once whether to review them: it shows each draft's body and approves or rejects what you decide with `REVIEW_LEARNINGS`. To turn it off, set `auto_learning` to `off` with `/plugin configure`, or turn Auto Learning off in Refold under **Settings > Agent configuration**. |
| Document button and side panel (`hooks/ui.json`, Claude Code and Claude Desktop versions with hooks modules) | A call that saved a plan, mapping, test report, project document or the project's process map gets a button that opens it beside the chat. The panel reads the copy saved in Refold, through the same signed-in connection, and only when you click its button or **Refresh**. Older versions show no button; everything else works. |

## Setup

From GitHub (Refold cloud at `https://api.refold.ai`), on Claude Code 2.1.275 or later:

```
/plugin install refold --marketplace gocobalt/refold-official-plugin
```

On older versions: `/plugin marketplace add gocobalt/refold-official-plugin`, then `/plugin install refold@refold-official`.
Then sign in: `/mcp` → `refold` → **Authenticate**.

From your own deployment instead: `<marketplace>` is the `name` your deployment's `marketplace.json` serves — `refold` when the deployment sets no
tag, `refold-<tag>` otherwise (e.g. `refold-uat`); the install dialog fills it in.

Claude Code: `claude plugin marketplace add <deployment>/mcp/plugin/_catalog/marketplace.json`, then
`claude plugin install refold@<marketplace>` (Refold → Integrations → Build with Claude Code prints both). The catalog
writes its deployment's address into the plugin it serves (`.mcp.json`), so there is
nothing to set. Then sign in: `/mcp` → `refold` → **Authenticate**. Refold opens in the browser; pick the
workspace (test or production) and approve. There is no token or client id to copy.

The Claude desktop app, claude.ai and Cowork: **Add to Claude** in the same dialog adds the Refold connector,
which signs in with **Connect**. For the plugin's commands and agents too, **Download plugin** there and upload
the zip in Claude under Customize → Plugins. These apps ignore settings in an MCP URL, which is why the URL is
fixed: the connector and the plugin name the same server, so Claude lists one set of Refold tools.

### Signing in

Claude signs in itself (MCP authorization): a call without a token gets a 401 naming the server's protected
resource metadata, which names Refold as the authorization server. Claude identifies itself with its Client ID
Metadata Document, so no client is registered in Refold. Access tokens are short-lived and Claude refreshes them.

The token stays inside Claude, where the plugin's scripts cannot read it. So everything that needs Refold is an
MCP tool: the analysis brief (`BRIEF`), the capture rubric (`CAPTURE_LEARNINGS`), and waiting
for a run (`MANAGE_EXECUTION action=GET wait_seconds=…`).

The plugin has no token setting. An older setup that pasted a plugin token: update the plugin, sign in with
`/mcp` → `refold` → **Authenticate**, and delete `~/.refold/credentials.json`, where that setup kept the token.

## What the plugin runs, sends and stores

Everything below is the whole list. The plugin sends no analytics or telemetry.

**Network.** The plugin talks to one place: the Refold deployment it was installed from (the URL in `.mcp.json`, default
`https://api.refold.ai`).

| Destination | When | What is sent |
|---|---|---|
| `<deployment>/mcp/plugin/<server id>` (the MCP server in `.mcp.json`) | Every Refold tool call Claude makes | The tool's name and arguments (the workflow, run, connector, mapping or app the call works on, and the code, files or payloads you asked Claude to write), with an `X-Refold-Session` header (below) and Claude's own sign-in token. |

Skills that read an API's documentation (`build-connector`, `train-app`, `ingest-docs` and the `app-extractor`
subagent) use Claude Code's own `WebFetch` and `WebSearch` on the URLs you give or the vendor's public docs; a URL
passed to `FETCH_DOC_PAGE` is fetched by Refold's server, not by your machine.

The agent memory hooks (`hooks/memory.json`) send to the same MCP server, as `MEMORY_HOOK` calls Claude Code makes
itself with the plugin's sign-in:

| Hook | What is sent |
|---|---|
| `PostToolUse` on `AskUserQuestion` | The questions Claude asked you and the answers you picked, with the same ids. |
| `SessionStart` after a compaction | The conversation id; the answer is the target's memory block, which Claude Code adds back to the conversation. |

No hook sends what you type. With agent memory on or off, your answers to Claude's questions about a Refold workflow are kept in
that workflow's decision log, and your answer to a plan's approval question is recorded on the plan with your email and
the time. Answers in a conversation with no Refold target are not kept there.

The document panel (`hooks/documents.tsx`, a mod that `hooks/ui.json` names) calls Refold tools itself, without Claude
asking. It does so only when you click a document's button or **Refresh**, with `$.mcp.call`, on the
Refold MCP server whose call saved the document and with its sign-in. Every call reads:

| Call | When | What is sent | What Refold returns |
|---|---|---|---|
| `MANAGE_CONTEXT` (`action=get`, `include_plan=true`) | You open or refresh a plan | The workflow id | The saved plan. The first time your session looks at a workflow, Refold also copies the workflow's files into the session's Refold workspace. |
| `MANAGE_TEST_REPORT` (`action=get`) | You open or refresh a test report | The report id, and the workflow it belongs to when the save named one | The saved report |
| `GET_MAPPING` | You open or refresh a mapping | The mapping id, the page size and the offset | The saved field mapping, a page at a time |
| `read_file` | You open or refresh a project document or process map | The document's path in Refold, a line limit, and the project or workflow it belongs to when the save named one | The document's text |

The ids and paths come from the result of the call that saved the document, or from that call's arguments. The panel does
not watch the conversation (it has no `tool.call` hook) and sends no conversation text and no file from your machine. It
keeps which document is open and the text it last loaded in Claude Code's memory (`state.get`), and sends only the ids
and paths above.

The hooks in `hooks/hooks.json` are local commands: they send nothing to Refold and open no connection. The
`SessionStart` hook records which conversation Claude Code is in, so the `headersHelper` gives each conversation its own
Refold session (`X-Refold-Session`): the workflow, account and memory one conversation picks stay with it. What the
learning hooks remember about a session (stages already announced, how many times the auto-learning agent started, the
draft files it saved) stays in `~/.refold/learning/` on your machine.

**Commands run on your machine.**

| Command | Run by | Why |
|---|---|---|
| `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/refold hook session-start` | The `SessionStart` hook (start, resume, `/clear`) | Records which conversation this Claude Code process holds. |
| `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/refold hook session-compact` | The `SessionStart` hook after a compaction | Reminds Claude to reload agent memory. |
| `sh ${CLAUDE_PLUGIN_ROOT}/hooks/ask-….sh` (the scripts listed below) | The `PreToolUse` hooks on the Refold tools each script covers | Asks you before a risky Refold call. |
| `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/refold hook pre-tool-use` | The `PreToolUse` hook on Refold tools | Keeps the auto-learning agent to its own reads and drafts, and tells Claude when to learn. |
| `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/refold hook agent-start` · `hook post-tool-use` | The learning hooks | Start and limit auto learning, as described above. |
| `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/refold session-header` | The MCP `headersHelper` (`.mcp.json`), before Claude connects | Prints `X-Refold-Session`. It never reads or sends a token. |
| `ps -o ppid=,args= -p <pid>` | The session hook and the `headersHelper` | Finds the Claude Code process they run under, so each conversation keeps its own session id. |

The Python scripts use the standard library only and start no other program than `ps`. Their code is `scripts/refold` and
`scripts/refoldhooks/`.

Each `hooks/ask-….sh` script reads the call Claude is about to make and either prints one fixed answer, "ask the user", or
prints nothing. It runs only `grep` and `printf`, writes nothing, sends nothing and never allows a call.

| Script | Asks before |
|---|---|
| `ask-irreversible.sh` | Any call to `RETRY_DLQ_MESSAGES`, `RETRY_NODE`, `resolve_dlq_message`, `update_dlq_message`, `set_dlq_analyses`, `RUN_DESTINATION_WORKFLOW` or `EDIT_DLQ` |
| `ask-dlq-write.sh` | A `MANAGE_DLQ` call that changes a record |
| `ask-live-run.sh` | A workflow run that is not a test run |
| `ask-use-live.sh` | A run, node test or app call sent with `use_live`, to an app's live connection instead of its sandbox |
| `ask-publish-version.sh` | Publishing or restoring a workflow or mapping version |
| `ask-publish-connector.sh` | Publishing a connector version |
| `ask-auth-change.sh` | Changing the auth or an auth profile of a connector or app |
| `ask-delete.sh` | Deleting an action, a trigger, an auth profile or a config field |
| `ask-linked-account.sh` | Creating a linked account or a connect link |
| `ask-project-change.sh` | Publishing a project, replacing its pages or importing a workflow into it |
| `ask-portal-branding.sh` | Changing the hosted portal's colour or logo |
| `ask-review-learnings.sh` | Approving or rejecting learning drafts |

**Files written on your machine**, all under `~/.refold`.

| File | What it holds | Written by |
|---|---|---|
| `~/.refold/session-id` | A random id for this install, sent as `X-Refold-Session` with a suffix per conversation (a hash of Claude Code's conversation id). `export REFOLD_SESSION=<name>` uses a name of yours instead. | The session hook and the `headersHelper`, once |
| `~/.refold/windows/<process id>` | Which Claude Code conversation each running Claude Code process holds. Entries older than 30 days are deleted. | The `SessionStart` hook |
| `~/.refold/learning/<conversation id>.json` | Per conversation: which build stages were already announced for learning, how many times the auto-learning agent started, and the draft files it saved. Entries older than 14 days are deleted. | The learning hooks |
| `~/.refold/plugin.log` | Hook activity, only when `REFOLD_DEBUG` is set. | The scripts above |

Files are replaced through a temporary file in the same folder (`.learning.*.tmp`, `.window.*.tmp`,
`.session-id.*.tmp`), so a reader never sees half a file. Delete `~/.refold` to remove everything the plugin stored.

## Sessions and debugging

Your session id lives in `~/.refold/session-id`; `export REFOLD_SESSION=<name>` for a separate one.
`export REFOLD_DEBUG=1` logs hook activity to `~/.refold/plugin.log`.

## Layout

```
.claude-plugin/plugin.json   manifest + userConfig
.mcp.json                    MCP server (Claude signs in; the headersHelper adds only X-Refold-Session)
skills/<command>/SKILL.md    the /refold:<command> commands
skills/learn/SKILL.md        not a command: Claude loads it to hand a session's findings to the auto-learning agent
                             and to save what the user stated to the project's memory
agents/<name>.md             target-scoped subagents
hooks/hooks.json             SessionStart (the conversation's session; after a compaction, a memory note);
                             PreToolUse risky-call scripts;
                             the learning hooks (local commands, nothing sent)
hooks/ask-*.sh               one question each: a fixed "ask the user" answer, or nothing
hooks/memory.json            question answers and the memory block after a compaction (mcp_tool hooks →
                             MEMORY_HOOK), named by plugin.json "hooks"; no hook sends prompts
hooks/ui.json                the document button and side panel (hooks/documents.tsx), named by plugin.json "hooks"
types/index.d.ts             the panel's state, named by plugin.json "types"
tests/documents.test.tsx     the panel's tests (claude plugin test plugins/refold); not shipped
scripts/refold               this plugin's hook handlers and headersHelper
scripts/refoldhooks/         hook protocol, tool names, session id, learning (regular files;
                             refold-admin links hooks.py, log.py and risky.py)
```
