// The button on a call that saved a document in Refold, and the side panel that shows the saved copy.
//
// The panel never draws what Claude wrote. After a save, Refold reads the document back and puts that copy on the last
// line of the save's own result; the panel draws it. So what the user reads before approving a plan is what was saved:
// all of its text, header included, which is exactly what the approval covers (the flow diagram is not part of it).
// The panel calls no tool and sends nothing; the approval is Claude's question in the chat.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { DocumentRef, Shown } from '../types'

const PANE = 'refold-document'
const shown = atom({ plugin: 'refold', key: 'shown' } as const, null, { shape: 'shown-2' })

type Json = Record<string, unknown>

const LABEL = { plan: 'Implementation plan', mapping: 'Field mapping', report: 'Test report', file: 'Open document', map: 'Process map' } as const
// The project's process map: one JSON file per project, saved by Refold's process map hook when it is written.
const MAP_PATH = '/artifacts/process-map.json'
// Longest text the panel draws; the surface refuses a drawing over 100,000 characters.
const MAX_TEXT = 90_000
// How the line that carries the saved copy starts; the copy is the JSON object after it.
const COPY_MARK = '[hook:saved_copy]'

const isJson = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')
const list = (v: unknown): Json[] => (Array.isArray(v) ? v.filter(isJson) : [])
const cell = (v: string): string => v.replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim()

function rawText(output: unknown): string {
  if (typeof output === 'string') return output
  if (Array.isArray(output)) return output.map(b => (isJson(b) ? str(b.text) : str(b))).join('\n')
  if (isJson(output)) return 'content' in output ? rawText(output.content) : str(output.text) || JSON.stringify(output)
  return ''
}

/** The text of a tool's output, however the surface stored it: a string, content blocks, or a record holding them.
 * A server that declares structured output sends its text as `{"result": "…"}`. */
export function textOf(output: unknown): string {
  const text = rawText(output)
  const wrapped = text.startsWith('{"result":') ? jsonIn(text) : null
  return wrapped !== null && typeof wrapped.result === 'string' ? wrapped.result : text
}

/** The first JSON object in `text`: a tool's result, with Refold's hook lines around it. A brace in a hook line
 * before the result (`{name}`) does not hide it: each `{` is tried in turn. */
export function jsonIn(text: string): Json | null {
  for (let start = text.indexOf('{'); start >= 0; start = text.indexOf('{', start + 1)) {
    const found = objectAt(text, start)
    if (found !== null) return found
  }
  return null
}

function objectAt(text: string, start: number): Json | null {
  let depth = 0
  let isString = false
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (isString) {
      if (c === '\\') i++
      else if (c === '"') isString = false
    } else if (c === '"') isString = true
    else if (c === '{') depth++
    else if (c === '}' && --depth === 0) {
      try {
        const value: unknown = JSON.parse(text.slice(start, i + 1))
        return isJson(value) ? value : null
      } catch {
        return null
      }
    }
  }
  return null
}

/** The document a finished Refold call saved, or null. The server is read from the tool's own name, so a deployment's
 * tagged server (`refold-uat`) and the Refold connector in Claude both work. */
export function savedBy(tool: string, input: unknown, said: string): DocumentRef | null {
  const named = /^mcp__(.*refold.*)__(GEN_DOC|FINALIZE_MAPPING|SAVE_TEST_REPORT|write_file|edit_file)$/i.exec(tool)
  if (!named) return null
  const [, server = '', name] = named
  const args = isJson(input) ? input : {}
  if (name === 'write_file' || name === 'edit_file') {
    // The file tools answer a refusal as text; the process map's hook says "[process map] Not saved".
    if (said === '' || /^\s*(error|\[blocked)/i.test(said) || /\[process map\] not saved/i.test(said)) return null
    // As Refold's file tools read it: `/artifacts//process-map.json` and `/artifacts/./process-map.json` are the map.
    const path = str(args.file_path).replace(/\/\.(?=\/)/g, '').replace(/\/{2,}/g, '/')
    if (path === MAP_PATH) return { kind: 'map', server, path, title: 'Process map' }
    return /^\/artifacts\/[^/].*\.md$/.test(path) ? { kind: 'file', server, path, title: path.split('/').pop() ?? path } : null
  }
  const result = jsonIn(said)
  if (result?.success !== true) return null
  const workflowId = str(result.workflow_id) || (/^(?:workflow|test):(.+)$/.exec(str(args.target))?.[1] ?? '')
  // A plan names its workflow: without it, two workflows' plans could not be told apart.
  if (name === 'GEN_DOC') return workflowId ? { kind: 'plan', server, workflowId, title: str(result.title) || 'Implementation plan' } : null
  if (name === 'SAVE_TEST_REPORT') {
    const reportId = str(result.report_id)
    return reportId ? { kind: 'report', server, workflowId, reportId, title: str(args.title) || 'Test report' } : null
  }
  const policyId = str(result.policy_id)
  const apps = [str(result.source_app), str(result.target_app)].filter(Boolean).join(' → ')
  return policyId ? { kind: 'mapping', server, policyId, title: apps ? `Field mapping: ${apps}` : 'Field mapping' } : null
}

export function planNote(plan: Json): string {
  const version = plan.revision ? `Version ${str(plan.revision)}` : 'Saved'
  if (plan.status === 'approved') return `${version} · Approved${plan.decided_by ? ` by ${str(plan.decided_by)}` : ''}`
  if (plan.status === 'changes_requested') return `${version} · Changes requested`
  // The copy is from when the plan was saved: the panel does not see an approval given later.
  return plan.status === 'draft' ? `${version} · Saved as a draft` : version
}

/** The plan as saved, all of it: its file header shown as a block, since an approval covers that text too. */
export function planText(plan: Json): string {
  const text = str(plan.content).trim()
  const header = /^---\n([\s\S]*?)\n---\n?/.exec(text)
  return header ? `\`\`\`yaml\n${header[1]}\n\`\`\`\n\n${text.slice(header[0].length).trim()}` : text
}

/** Markdown with its images as links: a picture is never fetched when the panel opens, so a document cannot send
 * anything to the address in it. */
export function withoutImages(text: string): string {
  // Every image form becomes a link: inline `![a](u)` and reference `![a][r]` alike (`![` → `[image: `), and an HTML
  // `<img>` is shown as text.
  return text.replace(/!\[/g, '[image: ').replace(/<(img|image|picture|source|svg|iframe|object|embed|video|audio)\b/gi, '&lt;$1')
}

export function mappingText(entities: Json[]): string {
  const how = (t: unknown): string => {
    if (!isJson(t)) return str(t)
    const rest = Object.entries(t).filter(([k, v]) => k !== 'type' && v !== null && v !== '')
    return [str(t.type).replace(/_/g, ' '), ...rest.map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`)].filter(Boolean).join(', ')
  }
  return entities
    .map(e => {
      const rows = list(e.field_mappings).map(f => {
        const from = Array.isArray(f.source) ? f.source.map(str).join(', ') : str(f.source)
        return `| ${cell(from) || '—'} | ${cell(str(f.destination))} | ${cell(how(f.transformation))} | ${f.needs_review ? 'yes' : ''} |`
      })
      return [`## ${str(e.entity_name) || 'Fields'}`, '', '| From | To | How | Needs review |', '| --- | --- | --- | --- |', ...rows].join('\n')
    })
    .join('\n\n')
}

const STATE = { open: 'Open', confirmed: 'Confirmed', struck: 'Struck' } as const

/** The process map as Markdown: its workflows in build order, then what is still open, decided and connected. */
export function mapText(map: Json): string {
  const order = (r: Json): number => (typeof r.build_order === 'number' ? r.build_order : Number.MAX_SAFE_INTEGER)
  const rows = list(map.rows).sort((a, b) => Number(a.state === 'struck') - Number(b.state === 'struck') || order(a) - order(b) || str(a.id).localeCompare(str(b.id)))
  const status = (r: Json): string => {
    if (r.state === 'struck') return `Struck${r.struck_reason ? `: ${str(r.struck_reason)}` : ''}`
    if (isJson(r.skip)) return `Skipped${r.skip.reason ? `: ${str(r.skip.reason)}` : ''}`
    const state = isJson(r.approved) ? 'Approved' : (STATE[str(r.state) as keyof typeof STATE] ?? 'Open')
    return [state, r.workflow_id ? 'built' : '', ['tested', 'tested_test_mode', 'traced'].includes(str(r.evidence)) ? str(r.evidence).replace(/_/g, ' ') : ''].filter(Boolean).join(', ')
  }
  // One short block per workflow, not a table: a side panel is too narrow for five columns.
  const blocks = rows.map(r => {
    const trigger = isJson(r.trigger) ? [str(r.trigger.type).replace(/_/g, ' '), str(r.trigger.detail)].filter(Boolean).join(': ') : ''
    const objects = [str(r.source_object), str(r.target_object)].filter(Boolean).join(' → ')
    const moves = [str(r.direction), objects && `${objects}${r.operation ? ` (${str(r.operation)})` : ''}`].filter(Boolean).join(' · ')
    const name = str(r.name) || objects || str(r.id)
    const order = typeof r.build_order === 'number' ? `${r.build_order}. ` : ''
    return [`### ${order}${name} (${str(r.id)})`, '', `**${status(r)}**`, ...(moves ? [`- Moves: ${moves}`] : []), ...(trigger ? [`- Trigger: ${trigger}`] : [])].join('\n')
  })
  const parts = ['## Workflows', '', ...(rows.length === 0 ? ['No workflows on the map yet.'] : blocks.flatMap((b, i) => (i === 0 ? [b] : ['', b])))]
  const questions = list(map.open_questions).map(q => `- ${str(q.question)}${q.blocking === false ? '' : ' **(blocking)**'}${Array.isArray(q.rows) && q.rows.length > 0 ? ` · ${q.rows.map(str).join(', ')}` : ''}`)
  const decisions = list(map.decisions).map(d => `- ${str(d.question)} **${str(d.answer)}**`)
  const systems = list(map.systems).map(s => `- ${str(s.app)}${s.environment && s.environment !== 'unknown' ? ` · ${str(s.environment)}` : ''}${s.identity ? ` · ${str(s.identity)}` : ''}`)
  for (const [title, lines] of [['Open questions', questions], ['Decisions', decisions], ['Systems', systems]] as const)
    if (lines.length > 0) parts.push('', `## ${title}`, '', ...lines)
  return parts.join('\n')
}

export function mapNote(map: Json): string {
  const rows = list(map.rows).filter(r => r.state !== 'struck')
  const approved = rows.filter(r => isJson(r.approved)).length
  const openCount = list(map.open_questions).length
  const counts = [`${rows.length} ${rows.length === 1 ? 'workflow' : 'workflows'}`, `${approved} approved`, openCount ? `${openCount} open ${openCount === 1 ? 'question' : 'questions'}` : ''].filter(Boolean).join(', ')
  return `${typeof map.version === 'number' && map.version > 0 ? `Version ${map.version}` : 'Saved'} · ${counts}`
}

export function reportText(report: Json): string {
  const rows = list(report.acceptance_results).map(r => {
    const why = r.status === 'FAILED' ? r.headline : r.status === 'MET' ? '' : r.not_verified_reason
    return `| ${cell(str(r.acceptance_id))} | ${cell(str(r.statement))} | ${cell(str(r.status).replace(/_/g, ' '))} | ${cell(str(why))} |`
  })
  return [str(report.summary), '', '| Id | Expected | Result | Why |', '| --- | --- | --- | --- |', ...rows].join('\n').trim()
}

/** A save's result in two parts: what the tool said, and the copy Refold read back after saving, on the last line. No
 * copy: a call that saved nothing, or a Refold server from before it sent one. */
export function parted(output: unknown): { said: string; copy: Json | null } {
  const text = textOf(output).trimEnd()
  const at = text.lastIndexOf('\n') + 1
  return text.startsWith(COPY_MARK, at) ? { said: text.slice(0, at), copy: jsonIn(text.slice(at + COPY_MARK.length)) } : { said: text, copy: null }
}

/** The panel's text for the copy Refold sent; null when the copy is not a document of this kind. */
export function drawn(ref: DocumentRef, copy: Json): Pick<Shown, 'note' | 'text'> | null {
  if (ref.kind === 'plan') return isJson(copy.plan) && str(copy.plan.content) ? { note: planNote(copy.plan), text: planText(copy.plan) } : null
  if (ref.kind === 'report') {
    const { report } = copy
    if (!isJson(report)) return null
    return { note: `${str(report.overall).replace(/_/g, ' ')} · ${str(report.met)} met, ${str(report.failed)} failed, ${str(report.not_verified)} not verified`, text: reportText(report) }
  }
  if (ref.kind === 'mapping') {
    if (!Array.isArray(copy.entities)) return null
    const entities = list(copy.entities).filter(e => list(e.field_mappings).length > 0)
    const count = entities.reduce((n, e) => n + list(e.field_mappings).length, 0)
    return { note: `${count} ${count === 1 ? 'field' : 'fields'} mapped`, text: mappingText(entities) }
  }
  if (ref.kind === 'map') return isJson(copy.map) ? { note: mapNote(copy.map), text: mapText(copy.map) } : null
  return typeof copy.content === 'string' ? { note: ref.path, text: copy.content.replace(/^---\n[\s\S]*?\n---\n/, '') } : null
}

type Saved = { ref: DocumentRef; copy: Json }

const savedAt = (saved: Saved): string => str(saved.copy.saved_at)
/** Which document a copy is of. A file is known by where Refold stores it: two projects can hold the same path. */
const keyOf = ({ ref, copy }: Saved): string => JSON.stringify({ ...ref, title: '', id: str(copy.id) })

/** What the panel shows for one saved copy. */
function shownFor(saved: Saved): Shown {
  const { ref, copy } = saved
  const about = { key: keyOf(saved), savedAt: savedAt(saved), title: ref.title }
  const doc = drawn(ref, copy)
  if (doc === null) return { ...about, isReady: false, note: '', text: str(copy.omitted) || 'Refold sent a copy that could not be read. Read it in Refold.' }
  const isCut = doc.text.length > MAX_TEXT
  const cut = ref.kind === 'plan' ? 'Too long to show here in full: read it on the project\'s Documents page before approving.' : 'Too long to show here in full: the rest is in Refold.'
  const text = withoutImages(isCut ? `${doc.text.slice(0, MAX_TEXT)}\n\n…${cut}` : doc.text)
  return { ...about, isReady: true, note: isCut ? `${doc.note} · ${cut}` : doc.note, text }
}

// The newest copy seen of each document: every button of a document opens it, and an open panel follows it, so nobody
// approves version 3 while reading version 2. Rows are drawn in any order, so Refold's time decides, not the last drawn.
const newest = new Map<string, Saved>()
// The document in the panel, once it was opened or drawn.
let opened = ''

function see($: EngineInterface, saved: Saved): void {
  const key = keyOf(saved)
  const known = newest.get(key)
  if (known !== undefined && savedAt(known) >= savedAt(saved)) return
  newest.set(key, saved)
  if (key === opened) $.ui.invalidate('ui.render')
}

async function openPanel($: EngineInterface, saved: Saved): Promise<void> {
  opened = keyOf(saved)
  // An older save's button too: the pane draws the newest copy it knows (below).
  const next = shownFor(saved)
  await update($, shown, () => next)
  const { isPlaced } = await $.ui.open({ id: PANE, title: LABEL[saved.ref.kind] })
  if (!isPlaced) $.ui.toast('The panel needs a wider window')
}

type DrawnCall = { tool: string; input: unknown; output?: unknown; isRunning: boolean; isErrored: boolean; isInterrupted: boolean }

/** The document a finished call saved and the copy its result carries; null when either is missing. */
function savedByCall(c: DrawnCall): Saved | null {
  if (c.isRunning || c.isErrored || c.isInterrupted) return null
  const { said, copy } = parted(c.output)
  const ref = copy === null ? null : savedBy(c.tool, c.input, said)
  return ref === null || copy === null ? null : { ref, copy }
}
const labelOf = (ref: DocumentRef): string => (ref.kind === 'file' ? ref.title : LABEL[ref.kind])

// Every document button wears the Refold palette, the same for each kind: a charcoal chip with a blue edge and white
// text. Only its mark, in cyan, says what it opens. Hex, not theme keys: the chip paints its own fill, so it reads
// the same in a light or dark theme.
const CHIP = { fill: '#191B20', edge: '#0057FF', mark: '#04CFFF', text: '#FFFFFF' } as const
const MARK = { plan: '▤', mapping: '⇄', report: '✓', file: '▢', map: '⇶' } as const

/** The button that opens a saved document: a coloured chip on the desktop and in the terminal; VS Code and the
 * mobile apps draw its label alone. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function openButton(els: any, key: string, ref: DocumentRef, onPress: () => void) {
  const { Box, Button, Text } = els
  const label = labelOf(ref)
  return (
    <Button key={key} label={label} plain onPress={onPress}>
      <Box backgroundColor={CHIP.fill} borderStyle="round" borderColor={CHIP.edge} paddingX={1} gap={1}>
        <Text color={CHIP.mark} bold>
          {MARK[ref.kind]}
        </Text>
        <Text color={CHIP.text} bold>
          {label}
        </Text>
      </Box>
    </Button>
  )
}

export const register: Register = on => {
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    const row = await next(e)
    const saved = savedByCall(e.props)
    if (saved === null) return row
    see($, saved)
    const els = $.ui.resolve(e)
    const { Box } = els
    return (
      <Box flexDirection="column">
        {row}
        <Box>
          {openButton(els, `refold-open-${e.props.tool_use_id}`, saved.ref, () => openPanel($, saved))}
        </Box>
      </Box>
    )
  })

  // Claude folds a run of calls into one line ("Called plugin:refold:refold"), which hides their rows: the buttons go
  // under that line, one for each document the run saved.
  on('ui.render', { component: 'ToolGroup' }, async ($, e, next) => {
    const line = await next(e)
    if (e.props.isExpanded) return line
    const docs: Saved[] = []
    for (const call of e.props.calls) {
      const saved = savedByCall(call)
      if (saved === null) continue
      see($, saved)
      docs.splice(0, docs.length, ...docs.filter(d => keyOf(d) !== keyOf(saved)), saved)
    }
    if (docs.length === 0) return line
    const els = $.ui.resolve(e)
    const { Box } = els
    return (
      <Box flexDirection="column">
        {line}
        <Box gap={1}>
          {docs.map((saved, i) => openButton(els, `refold-open-${i}`, saved.ref, () => openPanel($, saved)))}
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Markdown, Text } = $.ui.resolve(e)
    const kept = await read($, shown)
    if (kept === null) return <Text dimColor>No document is open.</Text>
    opened = kept.key
    const known = newest.get(kept.key)
    const doc = known !== undefined && savedAt(known) > kept.savedAt ? shownFor(known) : kept
    return (
      <Box flexDirection="column" gap={1}>
        <Text bold>{doc.title}</Text>
        {doc.note !== '' && <Text dimColor>{doc.note}</Text>}
        {doc.isReady ? <Markdown text={doc.text} /> : <Text color="error">Can't show it here. {doc.text}</Text>}
      </Box>
    )
  })
}
