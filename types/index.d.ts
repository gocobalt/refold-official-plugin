/** A document saved in Refold, as the call that saved it names it. */
export type DocumentRef =
  | { kind: 'plan'; server: string; workflowId: string; title: string }
  | { kind: 'mapping'; server: string; policyId: string; title: string }
  | { kind: 'report'; server: string; workflowId: string; reportId: string; title: string }
  | { kind: 'file'; server: string; path: string; title: string }
  | { kind: 'map'; server: string; path: string; title: string }

/** What the side panel shows: one copy of a document, as Refold returned it with the call that saved it. */
export type Shown = {
  /** Which document it is, the same for each of its versions. */
  key: string
  /** When Refold saved this copy (ISO 8601): of two copies of a document, the later one is shown. */
  savedAt: string
  title: string
  /** False when Refold could not send the document: `text` says why. */
  isReady: boolean
  /** One line under the title: the plan's version and its state when it was saved. */
  note: string
  /** The saved document as Markdown, or why it is not here. */
  text: string
}

declare module 'claude-code' {
  interface PluginState {
    refold: { shown: Shaped<Shown | null> }
  }
}
