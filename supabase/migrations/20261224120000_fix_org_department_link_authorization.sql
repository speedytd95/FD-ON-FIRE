-- Ensure an organization administrator can only request links for their own organization.
drop policy if exists "Organization admins request department links" on public.fd_organization_departments;

create policy "Organization admins request department links"
on public.fd_organization_departments
for insert
to authenticated
with check (
  requested_by = (select auth.uid())
  and exists (
    select 1
    from public.fd_organization_members m
    where m.organization_id = fd_organization_departments.organization_id
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'admin')
  )
);
