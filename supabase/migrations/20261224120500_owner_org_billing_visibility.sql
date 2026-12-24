-- Allow explicitly authorized FD ON FIRE owners to review regional billing records.
create policy "owner admins view organizations"
on public.fd_organizations for select to authenticated
using (exists (select 1 from public.fd_owner_admins a where a.user_id=(select auth.uid()) and a.active));

create policy "owner admins view organization members"
on public.fd_organization_members for select to authenticated
using (exists (select 1 from public.fd_owner_admins a where a.user_id=(select auth.uid()) and a.active));

create policy "owner admins view organization links"
on public.fd_organization_departments for select to authenticated
using (exists (select 1 from public.fd_owner_admins a where a.user_id=(select auth.uid()) and a.active));

create policy "owner admins view organization subscriptions"
on public.fd_organization_subscriptions for select to authenticated
using (exists (select 1 from public.fd_owner_admins a where a.user_id=(select auth.uid()) and a.active));
