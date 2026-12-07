import { supabase } from "@/lib/supabase"

/** Saves a PNG as the account's logo and returns its public address. */
export async function uploadLogo(accountId: string, png: Blob) {
  const bucket = supabase.storage.from("logos")
  const path = `${accountId}/logo.png`
  // Overwrites the account's logo in place. Needs the members' read rule on the logos bucket (logos_member_select).
  const up = await bucket.upload(path, png, { contentType: "image/png", cacheControl: "60", upsert: true })
  if (up.error) throw new Error(`Could not save the logo: ${up.error.message}`)
  // The path never changes, so a version stamp stops browsers showing the old file.
  return `${bucket.getPublicUrl(path).data.publicUrl}?v=${Date.now()}`
}
