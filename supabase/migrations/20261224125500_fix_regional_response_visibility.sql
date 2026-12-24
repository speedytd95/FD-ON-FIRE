drop policy if exists "Connected department members view regional responses" on public.fd_org_incident_responses;
create policy "Connected department members view regional responses"
on public.fd_org_incident_responses for select to authenticated
using (
  exists (
    select 1
    from public.fd_org_incidents i
    join public.fd_organization_departments response_link
      on response_link.organization_id = i.organization_id
     and response_link.department_id = fd_org_incident_responses.department_id
     and response_link.status = 'active'
    where i.id = fd_org_incident_responses.incident_id
      and exists (
        select 1
        from public.fd_organization_departments viewer_link
        join public.department_members dm on dm.department_id = viewer_link.department_id
        where viewer_link.organization_id = i.organization_id
          and viewer_link.status = 'active'
          and dm.user_id = (select auth.uid())
      )
  )
);
