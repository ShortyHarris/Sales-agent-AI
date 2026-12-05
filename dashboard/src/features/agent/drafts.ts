// The documents table has no content column yet. Until it does, pasted text is
// kept in this browser so it is not lost. See "Needs backend" in README.md.
const key = (documentId: string) => `dashboard.draft.${documentId}`

export function saveDraft(documentId: string, content: string) {
  localStorage.setItem(key(documentId), content)
}

export const readDraft = (documentId: string) => localStorage.getItem(key(documentId))
