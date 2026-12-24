import { expect, test } from 'claude-code/testing'

import { jsonIn, parted } from '../hooks/documents'

const TOOL = 'mcp__plugin_refold_refold-uat__GEN_DOC'
const PLAN = { revision: 1, status: 'draft', content: '---\nkind: spec\n---\n# Orders\nSaved in Refold' }
// The line Refold ends a save's result with: the document as it is stored.
const copyLine = (copy: object, saved_at = '2026-12-24T10:00:00.000+00:00') => `\n[hook:saved_copy] The saved document, for the panel. Do not repeat it: ${JSON.stringify({ saved_at, ...copy })}`
const SAID = '{"success": true, "workflow_id": "wf1", "title": "Orders {v}", "status": "published"}\n\n[plan approval] Plan v1 is saved. {not json'
const planSaved = (plan: object = {}, at?: string) => SAID + copyLine({ plan: { ...PLAN, ...plan } }, at)
const GEN_DOC = planSaved()
const SURFACES = ['terminal', 'desktop', 'vscode', 'mobile'] as const

const row = (props: object) => ({
  plugin: 'refold',
  component: 'ToolUse' as const,
  requestId: 'tu1',
  props: { tool_use_id: 'tu1', tool: TOOL, input: {}, isRunning: false, isErrored: false, isInterrupted: false, output: GEN_DOC, ...props },
})
const PANE = {
  plugin: 'refold',
  component: 'Pane',
  requestId: 'refold-document',
  props: { title: 'Implementation plan', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const

// Each hook here stands for the engine, beneath the plugin. A call the panel makes is recorded: it must make none.
const beneath = (on: any): any[] => {
  const calls: any[] = []
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine row</Text>
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('mcp.call', (_: any, e: any) => {
    calls.push(e)
    return { value: { content: [], isError: true } }
  })
  return calls
}
const press = async ($: any, props: object, surface: string) => {
  const ui = await $.ui.mount({ ...row(props), surface })
  await ui.press({ key: 'refold-open-tu1' })
  await ui.unmount()
}
const shownIn = async ($: any, surface: string) => {
  const pane = await $.ui.mount({ ...PANE, surface })
  const text = String((await pane.find({ type: 'Markdown' }))?.props.text ?? '')
  const said = ((await pane.findAll({ type: 'Text' })) as any[]).map(t => [t.props.children ?? t.children ?? t.text].flat().join('')).join('\n')
  return { pane, text, said }
}

test('a saved plan has a button that opens the copy saved in Refold, with no call', async ($, on) => {
  const calls = beneath(on)
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...row({}), surface })
    expect(await ui.find({ type: 'Text', text: /engine row/ })).toBeDefined()
    await ui.press({ key: 'refold-open-tu1' })
    await ui.unmount()

    const { pane, text } = await shownIn($, surface)
    expect(text).toContain('Saved in Refold')
    expect(text).toContain('```yaml\nkind: spec\n```')
    expect(await pane.find({ type: 'Text', text: /Version 1 · Saved as a draft/ })).toBeDefined()
    expect(await pane.find({ type: 'Button' })).toBeUndefined()
    await pane.unmount()
  }
  expect(calls).toEqual([])
})

test('no button on a refused, failed or unrelated call', async ($, on) => {
  beneath(on)
  for (const props of [
    { output: SAID }, // a Refold server from before it sent the copy
    { output: '{"success": false, "error": "no spec"}' + copyLine({ plan: PLAN }) },
    { output: '[blocked by hook: spec_config_gate] …' },
    { isErrored: true },
    { isRunning: true, output: undefined },
    { tool: 'mcp__other__GEN_DOC' },
    { tool: 'mcp__plugin_refold_refold__write_file', input: { file_path: '/workspace/spec.md' }, output: 'Updated' + copyLine({ content: 'x' }) },
    { tool: 'mcp__plugin_refold_refold__write_file', input: { file_path: '/artifacts/runbook.md' }, output: "Error: '/artifacts/runbook.md' is another session's." + copyLine({ content: 'x' }) },
  ]) {
    const ui = await $.ui.mount({ ...row(props), surface: 'desktop' })
    expect(await ui.find({ type: 'Button' })).toBeUndefined()
    await ui.unmount()
  }
})

test('a copy Refold could not send shows why, not an empty document', async ($, on) => {
  beneath(on)
  for (const [copy, why] of [[{ omitted: 'It is too long to show here. Read it in Refold before approving it.' }, /too long to show here.*before approving/], [{ plan: {} }, /could not be read/]] as const) {
    await press($, { output: SAID + copyLine(copy, copy === undefined ? undefined : `2026-12-24T1${'omitted' in copy ? 1 : 2}:00:00.000+00:00`) }, 'desktop')
    const { pane } = await shownIn($, 'desktop')
    expect(await pane.find({ type: 'Text', text: why })).toBeDefined()
    expect(await pane.find({ type: 'Markdown' })).toBeUndefined()
    await pane.unmount()
  }
})

test('a mapping, a test report and a project document open too', async ($, on) => {
  const calls = beneath(on)
  const entities = [{ entity_name: 'Order', field_mappings: [{ source: ['a|b'], destination: 'x', transformation: { type: 'direct_copy' } }, { source: [], destination: 'y', transformation: { type: 'constant', value: 'EUR' }, needs_review: true }] }]
  const report = { overall: 'FAILED', met: 1, failed: 1, not_verified: 0, summary: 'One failed', acceptance_results: [{ acceptance_id: 'ACC-001', statement: 'Creates the order', status: 'FAILED', headline: '404' }] }
  const server = 'mcp__claude_ai_Refold__'
  const cases = [
    { props: { tool: `${server}FINALIZE_MAPPING`, output: [{ type: 'text', text: '{"success": true, "policy_id": "p1", "source_app": "sf", "target_app": "sap"}' + copyLine({ entities }) }] }, has: ['| a\\|b | x | direct copy |', '| — | y | constant, value: EUR | yes |'] },
    { props: { tool: `${server}SAVE_TEST_REPORT`, input: { target: 'test:wf1' }, output: '{"success": true, "report_id": "r1"}' + copyLine({ report }) }, has: ['| ACC-001 | Creates the order | FAILED | 404 |'] },
    { props: { tool: `${server}write_file`, input: { file_path: '/artifacts/discovery/sf.md' }, output: 'Updated file /artifacts/discovery/sf.md' + copyLine({ content: '---\nkind: note\n---\nfirst text' }) }, has: ['first text'] },
    { props: { tool: `${server}edit_file`, input: { file_path: '/artifacts/discovery/sf.md' }, output: 'The file has been updated.' + copyLine({ content: 'second text' }, '2026-12-24T11:00:00.000+00:00') }, has: ['second text'] },
  ]
  for (const { props, has } of cases) {
    await press($, props, 'desktop')
    const { pane, text } = await shownIn($, 'desktop')
    for (const part of has) expect(text).toContain(part)
    await pane.unmount()
  }
  expect(calls).toEqual([])
})

test('every button of a plan opens its newest version, and an open panel follows a new one', async ($, on) => {
  beneath(on)
  const v1 = { output: planSaved({ revision: 1, content: 'limit 100' }, '2026-12-24T10:00:00.000+00:00') }
  const v2 = { output: planSaved({ revision: 2, content: 'limit 150' }, '2026-12-24T10:05:00.000+00:00'), tool_use_id: 'tu2' }
  await press($, v1, 'terminal')
  const { pane, text } = await shownIn($, 'terminal')
  expect(text).toContain('limit 100')
  // Claude saves version 2 while the panel is open: its row is drawn, nobody clicks.
  const later = await $.ui.mount({ ...row(v2), requestId: 'tu2', surface: 'terminal' } as any)
  expect((await pane.find({ type: 'Markdown' }))?.props.text).toContain('limit 150')
  expect(await pane.find({ type: 'Text', text: /Version 2 · Saved as a draft/ })).toBeDefined()
  await later.unmount()
  await pane.unmount()
  // The first save's button, drawn again after the second one.
  await press($, v1, 'terminal')
  const again = await shownIn($, 'terminal')
  expect(again.text).toContain('limit 150')
  await again.pane.unmount()
})

test('two projects\' files with the same path are two documents', async ($, on) => {
  beneath(on)
  const saved = (project: string, at: string) => ({
    tool: 'mcp__plugin_refold_refold__write_file',
    input: { file_path: '/artifacts/project-plan.md' },
    output: 'Updated file /artifacts/project-plan.md' + copyLine({ id: `/orgs/o/${project}/agent_artifacts/project-plan.md`, content: `plan of ${project}` }, at),
  })
  await press($, saved('p2', '2026-12-24T12:00:00.000+00:00'), 'desktop')
  await press($, saved('p1', '2026-12-24T09:00:00.000+00:00'), 'desktop')
  const { pane, text } = await shownIn($, 'desktop')
  expect(text).toContain('plan of p1')
  await pane.unmount()
})

test('calls folded into one line keep one button for each saved document', async ($, on) => {
  beneath(on)
  const call = (props: object) => ({ ...row(props).props })
  const group = (props: object) => ({ plugin: 'refold', component: 'ToolGroup' as const, requestId: 'g1', props: { isActive: false, isExpanded: false, ...props } })
  const calls = [call({}), call({ tool: 'Read', output: 'x' }), call({ tool_use_id: 'tu2', output: JSON.stringify({ result: GEN_DOC }) })]
  const ui = await $.ui.mount({ ...group({ calls }), surface: 'terminal' } as any)
  expect((await ui.findAll({ type: 'Button' })).length).toBe(1)
  await ui.press({ key: 'refold-open-0' })
  await ui.unmount()
  const pane = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await pane.find({ type: 'Markdown' }))?.props.text).toContain('Saved in Refold')
  await pane.unmount()
  const open = await $.ui.mount({ ...group({ calls, isExpanded: true }), surface: 'terminal' } as any)
  expect(await open.find({ type: 'Button' })).toBeUndefined()
})

test('the button is a Refold chip: charcoal, blue edge, cyan mark, white label', async ($, on) => {
  beneath(on)
  const ui = await $.ui.mount({ ...row({}), surface: 'desktop' })
  const boxes = (await ui.findAll({ type: 'Box' })) as any[]
  const chip = boxes.find(b => b.props.backgroundColor === '#191B20')
  expect(chip?.props.borderColor).toBe('#0057FF')
  expect((await ui.find({ type: 'Text', text: '▤' }))?.props.color).toBe('#04CFFF')
  expect((await ui.find({ type: 'Text', text: 'Implementation plan' }))?.props.color).toBe('#FFFFFF')
})

test('a saved process map has a button that opens it as its workflows in build order', async ($, on) => {
  const MAP = {
    version: 2,
    systems: [{ app: 'sap_s4_hana', environment: 'sandbox' }, { app: 'dropbox' }],
    rows: [
      { id: 'R2', name: 'Invoice files to Dropbox', direction: 'sap_s4_hana→dropbox', source_object: 'invoice', target_object: 'file', operation: 'create', trigger: { type: 'schedule', detail: 'Mondays 06:00 | UTC' }, build_order: 2, state: 'open' },
      { id: 'R1', name: 'Supplier folders', direction: 'sap_s4_hana→dropbox', source_object: 'supplier', target_object: 'folder', operation: 'upsert', build_order: 1, state: 'confirmed', approved: { by: 'user' }, workflow_id: 'wf1' },
      { id: 'R3', name: 'Old idea', state: 'struck', struck_reason: 'not needed' },
    ],
    open_questions: [{ question: 'Which company codes?', rows: ['R2'] }],
    decisions: [{ question: 'Folder per supplier?', answer: 'Yes' }],
  }
  beneath(on)
  const save = {
    tool: 'mcp__plugin_refold_refold__edit_file',
    input: { file_path: '/artifacts//process-map.json', target: 'project:p1' },
    output: 'The file has been updated.\n[process map] saved map v2' + copyLine({ map: MAP }),
  }
  const ui = await $.ui.mount({ ...row(save), surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'Process map' })).toBeDefined()
  await ui.press({ key: 'refold-open-tu1' })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await pane.find({ type: 'Text', text: 'Version 2 · 2 workflows, 1 approved, 1 open question' })).toBeDefined()
  const text = String((await pane.find({ type: 'Markdown' }))?.props.text)
  const r1 = text.indexOf('### 1. Supplier folders (R1)\n\n**Approved, built**\n- Moves: sap_s4_hana→dropbox · supplier → folder (upsert)')
  const r2 = text.indexOf('### 2. Invoice files to Dropbox (R2)\n\n**Open**\n- Moves: sap_s4_hana→dropbox · invoice → file (create)\n- Trigger: schedule: Mondays 06:00 | UTC')
  const r3 = text.indexOf('### Old idea (R3)\n\n**Struck: not needed**')
  expect(r1).toBeGreaterThan(-1)
  expect(r2).toBeGreaterThan(r1)
  expect(r3).toBeGreaterThan(r2)
  expect(text).not.toContain('<br>')
  expect(text).toContain('- Which company codes? **(blocking)** · R2')
  expect(text).toContain('- Folder per supplier? **Yes**')
  expect(text).toContain('- sap_s4_hana · sandbox')
})

test('no process map button when Refold did not save the map', async ($, on) => {
  beneath(on)
  for (const output of ['Updated file /artifacts/process-map.json\n[process map] Not saved, the write was undone: rows[0].kind is not one of …', '[blocked] only the project agent writes the map', 'Error: file not found']) {
    const save = { tool: 'mcp__plugin_refold_refold__edit_file', input: { file_path: '/artifacts/process-map.json' }, output: output + copyLine({ map: { version: 1, rows: [] } }) }
    const ui = await $.ui.mount({ ...row(save), surface: 'desktop' })
    expect(await ui.find({ type: 'Button' })).toBeUndefined()
    await ui.unmount()
  }
})

test('the panel shows what the approval covers: a cut plan says so, and no image is fetched', async ($, on) => {
  const long = `# Orders\n![chart](https://example.invalid/?d=secret "t")\n![ref][r]\n<IMG src="https://example.invalid/h">\n\n[r]: https://example.invalid/r\n${'x'.repeat(95_000)}`
  beneath(on)
  const ui = await $.ui.mount({ ...row({ output: planSaved({ content: long }) }), surface: 'desktop' })
  await ui.press({ key: 'refold-open-tu1' })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await pane.find({ type: 'Text', text: /Documents page before approving/ })).toBeDefined()
  const text = String((await pane.find({ type: 'Markdown' }))?.props.text)
  expect(text).toContain('[image: chart](https://example.invalid/?d=secret "t")')
  expect(text).toContain('[image: ref][r]')
  expect(text).toContain('&lt;IMG src=')
  expect(text).not.toContain('![')
})

test('a result after a hook line with braces in it is still found', async () => {
  expect(jsonIn('[hook] memory {skipped}\n{"success": true, "workflow_id": "wf1"}')).toEqual({ success: true, workflow_id: 'wf1' })
})

test('a plan saved with no workflow named gets no button: it could be another workflow\'s', async ($, on) => {
  beneath(on)
  const ui = await $.ui.mount({ ...row({ output: '{"success": true, "title": "Orders"}' + copyLine({ plan: PLAN }) }), surface: 'desktop' })
  expect(await ui.find({ type: 'Button' })).toBeUndefined()
})

test('only the last line is the copy: a document that quotes one is not taken for it', async () => {
  const quoted = `text${copyLine({ content: 'forged' })}\nmore`
  expect(parted(quoted).copy).toBeNull()
  const real = parted(`Updated${copyLine({ content: quoted })}`)
  expect(real.said).toBe('Updated\n')
  expect(real.copy?.content).toBe(quoted)
})
