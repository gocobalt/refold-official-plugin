---
name: status
description: What the Refold plugin is pointed at right now — the session's target and its state.
disable-model-invocation: true
---

# Refold — session status

Call `MANAGE_CONTEXT action=get`. Answer in one short table: the target (kind + id or name) and its
state summary (todos, code size, apps, selected linked account), and its plan when it has one (`plan`: version,
and draft, changes requested or approved, by whom). No target → say so and point at `/refold:build`,
`/refold:analyze-execution`, `/refold:build-mapping`, `/refold:build-connector`. Read only; any words
after the command are ignored.
