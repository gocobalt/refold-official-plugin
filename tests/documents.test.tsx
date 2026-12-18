import { expect, test } from 'claude-code/testing'

import { jsonIn } from '../hooks/documents'

const TOOL = 'mcp__plugin_refold_refold-uat__GEN_DOC'
const GEN_DOC = '{"success": true, "workflow_id": "wf1", "title": "Orders {v}", "status": "published"}\n\n[plan approval] Plan v1 is saved. {not json'
const PLAN = { title: 'Orders', revision: 1, status: 'draft', content: '---\nkind: spec\n---\n# Orders\nSaved in Refold', graph: 'flowchart LR\nA-->B' }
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

// Each hook here stands for the engine, beneath the plugin.
const beneath = (on: any, calls: any[], answer: (tool: string, args: any) => unknown, isError = false) => {
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine row</Text>
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('mcp.call', (_: any, e: any) => {
    calls.push(e)
    const said = answer(e.tool, e.args)
    return { value: { content: [{ type: 'text', text: typeof said === 'string' ? said : JSON.stringify(said) }], isError } }
  })
}

test('a saved plan has a button that opens the copy saved in Refold', async ($, on) => {
  const calls: any[] = []
  beneath(on, calls, () => ({ plan: PLAN }))
  for (const surface of SURFACES) {
    calls.length = 0
    const ui = await $.ui.mount({ ...row({}), surface })
    expect(await ui.find({ type: 'Text', text: /engine row/ })).toBeDefined()
    await ui.press({ key: 'refold-open-tu1' })
    await ui.unmount()

    expect(calls[0].server).toBe('plugin_refold_refold-uat')
    expect(calls[0].tool).toBe('MANAGE_CONTEXT')
    expect(calls[0].args).toEqual({ action: 'get', include_plan: true, target: 'workflow:wf1' })

    const pane = await $.ui.mount({ ...PANE, surface })
    const shown = await pane.find({ type: 'Markdown' })
    expect(shown?.props.text).toContain('Saved in Refold')
    expect(shown?.props.text).toContain('```yaml\nkind: spec\n```')
    expect(shown?.props.text).not.toContain('mermaid')
    expect(await pane.find({ type: 'Text', text: /Version 1 · Waiting for your approval/ })).toBeDefined()
    await pane.unmount()
  }
})

test('no button on a refused, failed or unrelated call', async ($, on) => {
  beneath(on, [], () => ({}))
  for (const props of [
    { output: '{"success": false, "error": "no spec"}' },
    { output: '[blocked by hook: spec_config_gate] …' },
    { isErrored: true },
    { isRunning: true, output: undefined },
    { tool: 'mcp__other__GEN_DOC' },
    { tool: 'mcp__plugin_refold_refold__write_file', input: { file_path: '/workspace/spec.md' }, output: 'Updated' },
  ]) {
    const ui = await $.ui.mount({ ...row(props), surface: 'desktop' })
    expect(await ui.find({ type: 'Button' })).toBeUndefined()
    await ui.unmount()
  }
})

test('a panel that cannot read the document says so', async ($, on) => {
  beneath(on, [], () => ({ success: false, error: 'workflow not found' }))
  const ui = await $.ui.mount({ ...row({}), surface: 'desktop' })
  await ui.press({ key: 'refold-open-tu1' })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await pane.find({ type: 'Text', text: /workflow not found/ })).toBeDefined()
})

test('a project document Refold refuses to read shows as a failure, not as its text', async ($, on) => {
  beneath(on, [], () => "Error: '/artifacts/runbook.md' is an agent artifact from another session.")
  const save = { tool: 'mcp__plugin_refold_refold__write_file', input: { file_path: '/artifacts/runbook.md' }, output: 'Updated file /artifacts/runbook.md' }
  const ui = await $.ui.mount({ ...row(save), surface: 'desktop' })
  await ui.press({ key: 'refold-open-tu1' })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await pane.find({ type: 'Text', text: /Could not load it from Refold: .*another session/ })).toBeDefined()
  expect(await pane.find({ type: 'Markdown' })).toBeUndefined()
})

test('a mapping, a test report and a project document open too', async ($, on) => {
  const calls: any[] = []
  beneath(on, calls, (tool, args) => {
    if (tool === 'GET_MAPPING')
      return args.offset === 0
        ? { success: true, next_offset: 1, entities: [{ entity_name: 'Order', field_mappings: [{ source: ['a|b'], destination: 'x', transformation: { type: 'direct_copy' } }] }] }
        : { success: true, entities: [{ entity_name: 'Order', field_mappings: [{ source: [], destination: 'y', transformation: { type: 'constant', value: 'EUR' }, needs_review: true }] }] }
    if (tool === 'MANAGE_TEST_REPORT')
      return { success: true, report: { overall: 'FAILED', met: 1, failed: 1, not_verified: 0, summary: 'One failed', acceptance_results: [{ acceptance_id: 'ACC-001', statement: 'Creates the order', status: 'FAILED', headline: '404' }] } }
    return 'note'
  })
  const server = 'mcp__claude_ai_Refold__'
  const cases = [
    { props: { tool: `${server}FINALIZE_MAPPING`, output: [{ type: 'text', text: '{"success": true, "policy_id": "p1", "source_app": "sf", "target_app": "sap"}' }] }, has: ['| a\\|b | x | direct copy |', '| — | y | constant, value: EUR | yes |'] },
    { props: { tool: `${server}SAVE_TEST_REPORT`, input: { target: 'test:wf1' }, output: '{"success": true, "report_id": "r1"}' }, has: ['| ACC-001 | Creates the order | FAILED | 404 |'] },
    { props: { tool: `${server}write_file`, input: { file_path: '/artifacts/discovery/sf.md' }, output: 'Updated file /artifacts/discovery/sf.md' }, has: ['note'] },
  ]
  for (const { props, has } of cases) {
    const ui = await $.ui.mount({ ...row(props), surface: 'desktop' })
    await ui.press({ key: 'refold-open-tu1' })
    await ui.unmount()
    const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
    const text = (await pane.find({ type: 'Markdown' }))?.props.text
    for (const part of has) expect(text).toContain(part)
    await pane.unmount()
  }
})

test('calls folded into one line keep one button for each saved document', async ($, on) => {
  beneath(on, [], () => ({ result: JSON.stringify({ plan: PLAN }) }))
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
  beneath(on, [], () => ({ plan: PLAN }))
  const ui = await $.ui.mount({ ...row({}), surface: 'desktop' })
  const boxes = (await ui.findAll({ type: 'Box' })) as any[]
  const chip = boxes.find(b => b.props.backgroundColor === '#191B20')
  expect(chip?.props.borderColor).toBe('#0057FF')
  expect((await ui.find({ type: 'Text', text: '▤' }))?.props.color).toBe('#04CFFF')
  expect((await ui.find({ type: 'Text', text: 'Implementation plan' }))?.props.color).toBe('#FFFFFF')
})

test('a saved process map has a button that opens it as its workflows in build order', async ($, on) => {
  const calls: any[] = []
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
  // read_file numbers its lines, and the map is pretty-printed JSON.
  const numbered = JSON.stringify(MAP, null, 2).split('\n').map((l, i) => `${String(i + 1).padStart(6)}\t${l}`).join('\n')
  beneath(on, calls, () => numbered)
  const save = { tool: 'mcp__plugin_refold_refold__write_file', input: { file_path: '/artifacts//process-map.json', target: 'project:p1' }, output: 'Updated file /artifacts/process-map.json\n[process map] saved version 2' }
  const ui = await $.ui.mount({ ...row(save), surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'Process map' })).toBeDefined()
  await ui.press({ key: 'refold-open-tu1' })
  expect(calls[0].tool).toBe('read_file')
  expect(calls[0].args).toEqual({ file_path: '/artifacts/process-map.json', limit: 2000, target: 'project:p1' })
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
  beneath(on, [], () => '')
  for (const output of ['Updated file /artifacts/process-map.json\n[process map] Not saved, the write was undone: rows[0].kind is not one of …', '[blocked] only the project agent writes the map', 'Error: file not found']) {
    const save = { tool: 'mcp__plugin_refold_refold__edit_file', input: { file_path: '/artifacts/process-map.json' }, output }
    const ui = await $.ui.mount({ ...row(save), surface: 'desktop' })
    expect(await ui.find({ type: 'Button' })).toBeUndefined()
    await ui.unmount()
  }
  // An edit to any other file is not a saved document.
  const ui = await $.ui.mount({ ...row({ tool: 'mcp__plugin_refold_refold__edit_file', input: { file_path: '/artifacts/notes.md' }, output: 'Edited' }), surface: 'desktop' })
  expect(await ui.find({ type: 'Button' })).toBeUndefined()
})

test('the panel shows what the approval covers: a cut plan says so, and no image is fetched', async ($, on) => {
  const long = `# Orders\n![chart](https://example.invalid/?d=secret "t")\n![ref][r]\n<IMG src="https://example.invalid/h">\n\n[r]: https://example.invalid/r\n${'x'.repeat(95_000)}`
  beneath(on, [], () => ({ plan: { ...PLAN, content: long } }))
  const ui = await $.ui.mount({ ...row({}), surface: 'desktop' })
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

test('a plan saved with no workflow named gets no button: the panel could read another workflow', async ($, on) => {
  beneath(on, [], () => ({ plan: PLAN }))
  const ui = await $.ui.mount({ ...row({ output: '{"success": true, "title": "Orders"}' }), surface: 'desktop' })
  expect(await ui.find({ type: 'Button' })).toBeUndefined()
})

test('a project document that fills read_file says it is cut', async ($, on) => {
  const numbered = Array.from({ length: 2000 }, (_, i) => `${String(i + 1).padStart(6)}\tline ${i + 1}`).join('\n')
  beneath(on, [], () => numbered)
  const save = { tool: 'mcp__plugin_refold_refold__write_file', input: { file_path: '/artifacts/runbook.md' }, output: 'Updated file /artifacts/runbook.md' }
  const ui = await $.ui.mount({ ...row(save), surface: 'desktop' })
  await ui.press({ key: 'refold-open-tu1' })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await pane.find({ type: 'Text', text: /Too long to show here in full/ })).toBeDefined()
})
