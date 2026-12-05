const KEY = "dashboard.accountId"

export const readCurrentAccountId = () => localStorage.getItem(KEY)
export const storeCurrentAccountId = (id: string) => localStorage.setItem(KEY, id)
