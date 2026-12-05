import { unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"

export type CreatedAccount = { id: string; widgetKey: string; websiteSaved: boolean }

export async function createAccount(name: string, website: string): Promise<CreatedAccount> {
  const account = unwrap(await supabase.rpc("create_account", { p_name: name, p_website: website }))
  if (!account) throw new Error("The account was not created.")
  // The RPC accepts the website but does not store it, so save it here.
  const { error } = await supabase.from("accounts").update({ website_url: website }).eq("id", account.id)
  return { id: account.id, widgetKey: account.widget_key, websiteSaved: !error }
}
