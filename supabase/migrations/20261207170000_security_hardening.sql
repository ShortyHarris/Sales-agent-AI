-- Security pass on the advisor findings. No behaviour change for the app.

-- 1. Trigger functions are not meant to be called through the API. Triggers still fire without this grant.
revoke execute on function public.kb_conflicts_on_delete() from public, anon, authenticated;
revoke execute on function public.kb_conflicts_on_relearn() from public, anon, authenticated;
revoke execute on function public.kb_gap_answered_activity() from public, anon, authenticated;

-- 2. Fixed search path (the body already uses schema-qualified names).
alter function public.accounts_protect_columns() set search_path = '';

-- 3. Member-only policies apply to signed-in users only, like the other tables. Visitors who are not signed in
--    were already refused by is_member(); this makes it explicit.
alter policy kb_gaps_member on public.kb_gaps to authenticated;
alter policy kb_exam_member on public.kb_exam_questions to authenticated;
alter policy kb_activity_select on public.kb_activity to authenticated;
alter policy page_nudges_member on public.page_nudges to authenticated;

-- Left as is on purpose: create_account (sign-up), is_member, is_platform_admin and kb_path_is_member are called by
-- signed-in users and by row and storage policies. They only answer for the caller's own account.
