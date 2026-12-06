// Legacy: before Knowledge v2, pasted text was kept in this browser. Kept only so
// those items can be moved to the account (see LocalMigration). Safe to delete once nobody has any.
const PREFIX = "dashboard.draft."

export type LegacyDraft = { documentId: string; content: string }

export function findDrafts(documentIds: string[]): LegacyDraft[] {
  return documentIds.flatMap((documentId) => {
    const content = localStorage.getItem(PREFIX + documentId)
    return content ? [{ documentId, content }] : []
  })
}

export const clearDraft = (documentId: string) => localStorage.removeItem(PREFIX + documentId)
