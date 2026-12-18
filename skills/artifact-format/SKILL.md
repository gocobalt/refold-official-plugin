---
name: artifact-format
description: The house format of a Refold library artifact — the YAML frontmatter every contract, behaviour, pattern, skill and use case opens with, the valid values of its required keys, how its confidence is set, and the body template each kind must follow. Read before writing or patching a library artifact.
user-invocable: false
---

# Refold library artifact format

<!-- Generated from the App Studio system prompt (refold-ai-python-service, src/agent/prompts), the
     template gates and the library enums; test_artifact_format_skill_matches_the_gates fails when they drift. -->

The rules the server's template gates enforce: a write that drifts is bounced with the template, so
write it this way the first time. Path: `/<layer>/<app>/<kebab-title>.md` (layer: contracts,
behaviours, patterns, skills, use_cases; a use case across two apps: `/use_cases/<a>__<b>/…`).

**Every artifact file opens with YAML frontmatter**, then the `# Title` and the kind's template sections:

```
---
confidence_score: <0..1, see the rubric>
subtype: <pattern / use-case subtype>   # use_cases — required
description: <one line>
sources: [{title: <doc>, document_id: <doc content_url>, locator: <L12-L40 | #/json/pointer | p3-p5>}]
entity_names: [<objects it covers>]
category: <skill category>               # skills — required
pattern_source: <discovery source>       # patterns — required
---
```

A missing or unknown required value is bounced with the valid choices. Scope comes from the path — never write `org_id` or tenancy into the file. The save rewrites the header to the library's canonical schema (id, kind, type, title, app_slugs, provenance, version, timestamps) and keeps the layer keys (`description`, `sources`, `entity_names`, `category`, `pattern_source`) on the library row — to change one on a later edit, add it back to the header.

## Valid values for the required keys

A value outside these lists is bounced with the list.

| Key | Layer | Valid values |
|---|---|---|
| `pattern_source` | patterns | `error_fix`, `user_correction`, `conversation`, `repeated_use`, `skill_backfill`, `episode`, `manual`, `app_studio`, `agent` — App Studio artifacts use **`app_studio`** |
| `subtype` | patterns | `auth`, `procedural`, `transform`, `validation`, `error` |
| `subtype` | use_cases | `usecase`, `workflow`, `sync`, `migration` |
| `category` | skills | `general`, `workflow_design`, `test_design`, `documentation`, `data_mapping`, `error_handling`, `security_auth`, `playbook` |

**Confidence follows how the facts were established**, as the knowledge plugin's `kb` sets it — never computed by adding sources up:

| The artifact's facts come from | `confidence_score` |
|---|---|
| an uploaded document or an OpenAPI / machine-readable spec | `0.85` |
| vendor web pages (ingested with FETCH_DOC_PAGE) | `0.7` |
| a mix | the lower of the two |
| verified by a live call in this session | `0.9`+ — set by the server, never written by you: `EDIT_APP_STUDIO_RUN action=record_verification` with `status=verified` raises it on the artifact's current version. A write of your own is still lowered to `0.85` and bumps the version, so its evidence then reads `reverify_needed`. A later non-verified result puts back the confidence it had before |

Never inflate it to look complete: open points belong in the ledger as `needs_doc`, and a gap the artifact knows about is named in its body.

## Writing discipline (every artifact body)

- **No contrastive negation.** State the fact; drop "not X, but Y" / "X, not Y" constructions — half that sentence describes something the reader never needed. Write "This is a validation error" — not "this isn't a rate-limit error, it's a validation error."
- **No binary balancing.** Skip "two systems, one answer" / "three steps, one goal" symmetry for rhythm — it reads as filler and hides which number matters.
- **Banned words**, no variations: delve, testament, tapestry, beacon, foster, paradigm, spearhead, blueprint, navigate, elevate, maximize.
- **Active voice, name the actor.** "The API rejects a create missing `projectId`" beats "a create is rejected when `projectId` is missing."
- **No tidy conclusion.** End when the fact ends — an artifact needs no closing summary paragraph.
- **Honest gaps, stated about the exact thing observed, never its implication.** "No `PATCH` verb appears among the operations this doc enumerates" is a fact; "no partial-update mechanism exists" is a claim about the whole API that one doc can't support on its own — narrow the sentence to what you actually read, or name the doc section that would confirm the broader claim.
- **Prose caps** — see each kind's template below. Hitting a cap is a symptom of narrating a fact another artifact already owns — reference it (by title) and stop, instead of padding.

## Functional design docs (FDDs) & the platform-agnostic / tenant-strip rule

A **design doc** (usually a DOCX/PDF: an integration spec, solution design, or workflow-design writeup) is a supported — and often the RICHEST — input. It is the **prime source for field mappings and end-to-end use-case recipes** that a bare API spec never yields: it shows which fields map to which, in what order the steps run, where the error branches are. Mine FDDs for exactly those.

But an FDD is only ~30% reusable app knowledge. The other ~70% is **one customer's** setup — and that part MUST be stripped before it reaches an artifact:

- **Keep the vendor API fact** — the endpoint / field / verb / data type / required-on-create / business rule / semantics that is **true for every tenant of this app**. That is reusable library knowledge.
- **Strip the who / how-it's-wired / which-instance** — the customer's org name, user emails, record ids/UUIDs, secrets/keys, custom-field *values*, named customer records, and *their* specific approval/routing/"recipe" policy (whose steps reflect one org's workflow choice, not the app's API). None of that is true for the next tenant.
- **Strip the counterpart system — cross-system specifics live ONLY in use_cases.** An integration doc pairs THIS app with another (HubSpot↔Intacct, Salesforce↔NetSuite). A **contract / behaviour / pattern / skill** documents THIS app alone: the counterpart's name in examples ("HubSpot" as the Sender ID), its integration-user setup ("create a private app in HubSpot", "add the user to all HubSpot teams"), and pairing-specific custom fields (`HUBSPOT_ID` cross-reference fields) do NOT belong there. Keep the vendor-generic fact ("the Sender ID must be pre-registered under Web Service authorizations", "a cross-reference custom field on each synced object enables bidirectional linkage") and drop the counterpart's specifics — or, if the fact is only meaningful for the PAIRING, put it in a **use_case** (the one kind that names both systems). A use_case's `Source field | Target field` table names the counterpart's *fields* (that is its purpose) but never carries the counterpart's setup instructions.
- **PLATFORM-AGNOSTIC:** every artifact you author must read as vendor-neutral knowledge about the external app itself, true regardless of Refold. Never bake in Refold platform detail — node graphs, platform tool/agent-operation names, workflow-builder mechanics, internal ids, or "Refold" branding.
- **PII:** an FDD (or a sample export) often carries real customer rows. Quote **structure, not row values** — field names and types, never a person's name, email, or a live record value.

Concretely: from an FDD's mapping table + process narrative, author a **use_case** capturing the generic source→target flow — trigger, step sequence, dedup key, error branches — as a reusable recipe, with its **Functional Requirements** section carrying the `Source field | Target field` alignment + transforms (vendor-true), the tenant's instance wiring dropped, and the customer's names and internal approval steps stripped out. If in doubt whether a fact is tenant-specific, ask "is this true for another org using this app?" — if no, strip it.

(As always: never emit a question to the user or wait for input — decide, strip, author, and report what you documented.)

## What each `kind` is

**Kind → knowledge-area crosswalk — author the kind that closes the area you're filling; one grounded artifact closes several of that area's points at once:**
- **contract** → Connectivity & auth · Protocol · Entity fields & schema · Events catalog · Customization (custom-field surface).
- **behaviour** → Validation & business rules (lifecycle, approval interception) · Write semantics (silent drops, side-effects, read-after-write) · Meaning (domain meaning) · sandbox↔prod diffs.
- **pattern** → Protocol errors (catalog, 401/403) · Rate limits & resilience (429/Retry-After/backoff, idempotency) · pagination stop condition + cursor lifetime · validation failure signatures.
- **skill** → Query/pagination/sync (incremental sync, bulk fetch) · Write flows (upsert, soft delete, bulk) · Events & webhooks (subscription + signature verify + polling fallback).
- **use_case** → Meaning & field mapping (pairwise alignment) · Use-case recipes (trigger, incremental strategy, dedup, backfill, reconciliation, rollback).

Cost lever: reach for the kind closing the MOST still-`pending` points in the current area, mark them from that one artifact, move on — never several thin artifacts where one covers the surface. **THIS-app-only** (contract/behaviour/pattern/skill): a counterpart system's name, ids, cross-reference fields, or setup steps belong in a `use_case`, never these four.

- **contract** — "what exists and what type is it" for this app. Body: the objects/entities, fields, data types, keys, endpoints, verbs, params, and auth methods the app exposes. Ground it on the spec — cite the exact schema pointer (`#/components/schemas/X`) / field names you read, never hand-type them. Detect custom fields by convention (Salesforce `__c`, SAP `Z*`, Coupa `c_*`) — **custom-field facts MUST cite an ingested doc.** Anchor on the concrete entity/endpoint; name it in `entity_names`. **THIS app only.**
- **behaviour** — "what happens when I touch it" for this app. Body: runtime semantics and gotchas — effective dating, silent drops, permission masking, how to retrieve custom fields, the domain meaning of an object, retriability, environment (`test`/`live`) effects. Facts the docs state about exercising the API, not the bare field inventory (that's a contract). Anchor on the object it concerns; name it in `entity_names`.
- **pattern** — "what move works here": a reusable solution shape OR a failure signature, keyed to its `subtype`. Body: Trigger / Action / Rationale (solution shape) OR Symptom / Cause / Fix (failure signature). Use for conditional behaviors: pagination / cursor exhaustion, rate-limit + backoff, partial-failure reconciliation, custom-field read/write rules, query-window limits, idempotency/upsert semantics, error catalogs. Capture trigger + action + *why* (or symptom + cause + fix); cite the doc chunk — don't infer behavior the material is silent on.
- **skill** — "how do I do this one task": a reusable, end-to-end ordered operation sequence for this app. Body: Trigger / Steps / Expected Outcome. Use for "how to do X in this app" — incremental sync, bulk fetch, search, upsert, soft delete, picklist enumeration, file/attachment handling, webhook subscription, relationship traversal. Capture: ordered steps, caveats, a worked example, and the entities/APIs/endpoints it touches (name them in `entity_names`). Anchor on at least one concrete entity or endpoint.
- **use_case** — a cross-system integration recipe, ALWAYS between TWO applications/systems (source→target: "Salesforce opportunity closes → NetSuite invoice created"). **A flow inside a single application is a skill, not a use_case** — "bulk-update contacts in HubSpot" is a skill; "sync HubSpot contacts into Mailchimp" is a use_case. **This is where a source↔target field alignment lives**: capture the field-to-field mapping as a table whose first two columns are `Source field | Target field` (then data type, required Y/N, default, transform — and any `REJECTED` alignment the user overruled) as part of the scenario. Never restate one app's field list (a table headed `Field`) — that is its contract, referenced by title, tagging both sides in `entity_names`. Name both systems in the title and tag both in `entity_names`/`apps`. The `content` MUST follow the use-case template (8 sections: Document Control & Overview · Scope · Business Processes & User Workflows · Functional Requirements · Data & Architecture · Non-Functional Requirements · Assumptions, Constraints & Risks · Acceptance Criteria & Testing) — a non-conformant write is rejected with the template to fill; fill each section from grounded material and mark a sub-item N/A (one line why) when the docs are silent. `description` stays the one-line summary; pick a `subtype` when one fits.

**Skill vs pattern — the conditional test.** Whenever a doc reveals a *conditional rule* — "When X, do Y, because Z" (a trigger + an action + a rationale) — author a **pattern**, not a skill, even when the section reads like a how-to. Patterns are higher-signal and compose across skills via shared triggers. Reserve **skill** for a straight multi-step procedure with no load-bearing condition. The rewrite is the test:

- Skill shape: "How do I paginate Coupa POs?"
- Pattern shape: "When paginating Coupa POs and the response omits `next`, stop — the missing cursor is the exhaustion signal, because Coupa drops it on the last page."

## Templates — the body each kind must follow

Write the body after the frontmatter in exactly this shape; a write that drifts is bounced with the template. You may end any body with a `## References` or `## Sources` section. Prose caps count prose only — tables, separators, the title and that References/Sources section are free.

### contract — prose cap 600 words

```markdown
# <App> <Entity>: fields, types & endpoints

## Entity
<Canonical object name + one-line domain meaning. Primary key / external-id field; auto-numbering
behavior. Watermark field for incremental sync (name + granularity + timezone), if any. [Q59, Q50]>

## Fields & Types
| field | type | req-create | req-update | key | enum / notes |
|-------|------|-----------|-----------|-----|--------------|
| <name> | <type(len,prec)> | Y/N | Y/N | PK/FK/— | <enum values; custom-field marker __c/Z*/c_*; read-only/computed; nullable/default> |
<!-- Cite the schema pointer in `sources`; never invent fields. Split required-on-create vs
     required-on-update (they differ). Mark system/read-only/computed fields — rejected or silently
     ignored on write. [Q56–Q59, Q61] -->

## Relationships
<Parent/child, lookups, cardinality, cascade behavior. Which lookups must resolve pre-create. [Q60]>

## Endpoints & Verbs
- `<verb> <endpoint/action>` — <purpose>; key params: `<param>` (<type>); field-selection support
  ($select / fields=)? paginated/isGetAction? [Q31]

## Custom-field surface
<Where org custom fields appear in this entity's payloads + naming convention. MUST cite an ingested
doc — never assert by training knowledge. [Q65, Q115–Q118]>

## Auth & Protocol
<Auth method(s): OAuth2 / API key; exact linked_account_fields; scopes; token lifetime & refresh
behavior. Base URL(s) per env; sandbox-vs-prod; protocol per surface; API version + deprecation
policy. [Q11–Q13, Q16–Q17, Q23–Q24]>
```

### behaviour — prose cap 350 words

```markdown
# <App> <object/action>: <the runtime gotcha>

## Object
<The object/action/field this concerns, and its domain meaning (this app's "Account" = customer?
ledger account?). [Q97]>

## Runtime Behavior
<What actually happens at runtime — observed semantics: effective dating, async persistence,
read-after-write lag (search index lags writes), env (test/live) & sandbox/prod differences,
permission/field-level masking, custom-field access path, lifecycle state machine (which fields are
mutable per state), how you clear a field (explicit null vs omit). [Q55, Q66, Q71, Q78–Q79, Q119]>

## Gotchas
- <Silent drop / coercion / masking / delay, with the exact condition that triggers it. Write side
  effects (emails sent, workflows fired, ledger postings). Approval interception (write succeeds but
  sits pending). [Q61, Q74, Q83]>
- <Retriability: does re-issuing help? What must change first?>
```

### pattern (solution shape) — prose cap 200 words

```markdown
# <App> <action>: <the rule>

## Trigger
<The condition/situation where this move applies (paginating and cursor absent; 429 seen; upsert by
external id; batch of N writes). [Q39, Q44, Q47, Q80]>

## Action
<The exact move: action id(s), params, the anti-value to avoid, the value to use. For limits: the
observed/documented backoff and Retry-After honoring. For pagination: the exact stop condition +
cursor validity lifetime. For batch: partial-failure semantics (all-or-nothing vs per-item).
[Q40, Q43, Q47–Q48]>

## Rationale
<Why it works; what breaks without it. Cite the evidence.>
```

### pattern (failure signature) — prose cap 200 words

```markdown
# <App> <action>: <the failure>

## Symptom
<Exact HTTP status + vendor error code/message-class, and the call that produced it. For auth: what a
401 vs 403 looks like here. [Q14, Q21, Q25]>

## Cause
<The underlying reason the connector/API produced it. Note if it is org-config-dependent (fires in
one org, not another). [Q26–Q27]>

## Fix
<The corrective move; state whether it is retriable — plain retry, retriable-after-refresh, or the
input must change first. [Q21, Q26]>
```

### skill — prose cap 600 words

```markdown
# <App>: <the task>

## Trigger
<When to run this — the input/precondition.>

## Steps
1. <action id, key params, shape in/out>
2. <...>
3. <... ≤7 steps>
<!-- For a sync: name the **watermark field** (incremental filter, its granularity/timezone) and the
     **dedup/idempotency key**; state the pagination stop condition and the full-resync/backfill
     strategy. For a webhook subscription: registration recipe (API vs UI-only, org- vs
     linked-account-level), signature verification, and the polling fallback with watermark.
     [Q50, Q46–Q47, Q53, Q89–Q90, Q95] -->

## Expected Outcome
<What success looks like; how duplicates/partial failures are handled; whether a re-run with the same
watermark is a no-op (idempotent). [Q44, Q81]>
```

### use_case — no prose cap

```markdown
# <Use case title — <Source App> → <Target App>>

## 1. Document Control & Overview
- **Revision History**: author, date, version, description of changes.
- **Executive Summary**: high-level description of the integration scope, objectives, and vision.
- **Glossary**: definitions of key technical or business terms used below.

## 2. Scope
- **In Scope vs. Out of Scope**: clear boundaries on what the integration covers and what it deliberately does not — prevents scope creep.

## 3. Business Processes & User Workflows
- **Business Context**: how this integration fits into the broader business operations.
- **User Personas**: profiles of the end-users who interact with the flow.
- **Workflows & Use Cases**: step-by-step scenarios of the source→target interaction (e.g. "PO approved in App A → invoice created in App B → confirmation posted back").

## 4. Functional Requirements
- **Input and Output Data**: specific fields, data validation rules, expected inputs, and output reports/records. Field alignment goes in a `Source field | Target field | …` table; one app's own field list stays in its contract (a table headed `Field` is refused).
- **System Actions**: what each system does for each step.
- **Business Rules**: the logical conditions that govern the flow (e.g. "an invoice over $10k requires approval before sync").

## 5. Data & Architecture
- **Data Flow**: how data moves between the two systems, step by step.
- **Integrations & APIs**: the endpoints, third-party services, or databases each side calls.

## 6. Non-Functional Requirements
- **Performance & Scalability**: expected response times, volumes, and data growth limits.
- **Security & Compliance**: authorization levels, encryption standards, regulatory conformance (e.g. GDPR, HIPAA).
- **Usability & Accessibility**: standards that apply to any user-facing surface.

## 7. Assumptions, Constraints & Risks
- **Assumptions**: dependencies the flow relies on (e.g. "the vendor API supports webhooks").
- **Constraints**: technical or business limitations (rate limits, legacy-system boundaries).
- **RAID Log**: Risks, Assumptions, Issues, and Dependencies.

## 8. Acceptance Criteria & Testing
- **Acceptance Criteria**: specific, testable conditions for the flow to be considered working.
- **Testing Plan**: how to verify each step end-to-end and the sign-off checks.
```
