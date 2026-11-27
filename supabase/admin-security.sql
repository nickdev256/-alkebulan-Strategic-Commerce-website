-- ============================================================
-- Alkebulan Global: lock down the database tables
-- ============================================================
--
-- WHY
-- The website ships Supabase's public (anon) key in the browser, which is
-- normal. But it means anyone can talk to the database directly. Without
-- the rules below, a stranger could sign up and add themselves to
-- admin_users as an "owner", or read the contact enquiries and the
-- newsletter list.
--
-- WHAT THIS DOES
--   * admin_users: a signed-in user can READ ONLY THEIR OWN row (that is all
--     the admin login page needs). Nobody can add, change or delete rows
--     from the browser.
--   * contact_enquiries and newsletter_subscribers: no browser access at
--     all.
--   The backend uses the service role key, which is not affected by these
--     rules, so the forms and the invite system keep working.
--
-- HOW TO RUN
--   Supabase dashboard -> SQL Editor -> New query -> paste this -> Run.
--   It is safe to run more than once.
--
-- ALSO DO THIS (dashboard, not SQL)
--   Authentication -> Sign In / Providers -> turn OFF "Allow new users to
--   sign up". Administrators are added through the invite system, so
--   public sign-up is not needed.
-- ============================================================

-- Remove any existing policies on these tables, so no old rule that is
-- too permissive stays in place.
do $$
declare
  p record;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('admin_users', 'contact_enquiries', 'newsletter_subscribers')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- Turn on Row Level Security (with no policy, access is denied).
alter table public.admin_users            enable row level security;
alter table public.contact_enquiries      enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Signed-in users may read only their own administrator row.
create policy "Admins read own row"
  on public.admin_users
  for select
  to authenticated
  using (id = auth.uid());

-- Belt and braces: remove direct write permissions from browser roles.
revoke insert, update, delete on public.admin_users            from anon, authenticated;
revoke all                    on public.contact_enquiries      from anon, authenticated;
revoke all                    on public.newsletter_subscribers from anon, authenticated;

-- Check: this should list exactly one policy, "Admins read own row".
select tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public'
  and tablename in ('admin_users', 'contact_enquiries', 'newsletter_subscribers');
