create table if not exists public.fd_org_incidents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.fd_organizations(id) on delete cascade,
  origin_department_id uuid not null references public.departments(id) on delete restrict,
  incident_number text,
  incident_type text not null,
  address text,
  status text not null default 'active' check (status in ('active','closed','cancelled')),
  notes text,
  created_by uuid not null references auth.users(id) on delete restrict,
  dispatched_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);

create index if not exists fd_org_incidents_org_status_idx
  on public.fd_org_incidents (organization_id, status, dispatched_at desc);

create table if not exists public.fd_org_incident_responses (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.fd_org_incidents(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  unit_number text not null,
  status text not null default 'responding' check (status in ('responding','on_scene','cleared','cancelled')),
  notes text,
  responded_at timestamptz not null default now(),
  cleared_at timestamptz,
  unique (incident_id, department_id, user_id, unit_number)
);

create index if not exists fd_org_incident_responses_incident_idx
  on public.fd_org_incident_responses (incident_id, department_id);

alter table public.fd_org_incidents enable row level security;
alter table public.fd_org_incident_responses enable row level security;

drop policy if exists "Connected department members view regional incidents" on public.fd_org_incidents;
create policy "Connected department members view regional incidents"
on public.fd_org_incidents for select to authenticated
using (
  exists (
    select 1
    from public.fd_organization_departments od
    join public.department_members dm on dm.department_id = od.department_id
    where od.organization_id = fd_org_incidents.organization_id
      and od.status = 'active'
      and dm.user_id = (select auth.uid())
  )
);

drop policy if exists "Connected department members create regional incidents" on public.fd_org_incidents;
create policy "Connected department members create regional incidents"
on public.fd_org_incidents for insert to authenticated
with check (
  created_by = (select auth.uid())
  and exists (
    select 1
    from public.fd_organization_departments od
    join public.department_members dm on dm.department_id = od.department_id
    where od.organization_id = fd_org_incidents.organization_id
      and od.department_id = fd_org_incidents.origin_department_id
      and od.status = 'active'
      and dm.user_id = (select auth.uid())
  )
);

drop policy if exists "Incident origin crew or chiefs update regional incidents" on public.fd_org_incidents;
create policy "Incident origin crew or chiefs update regional incidents"
on public.fd_org_incidents for update to authenticated
using (
  created_by = (select auth.uid())
  or exists (
    select 1 from public.department_members dm
    where dm.department_id = fd_org_incidents.origin_department_id
      and dm.user_id = (select auth.uid())
      and dm.role in ('chief','assistant_chief')
  )
)
with check (
  exists (
    select 1 from public.fd_organization_departments od
    where od.organization_id = fd_org_incidents.organization_id
      and od.department_id = fd_org_incidents.origin_department_id
      and od.status = 'active'
  )
);

drop policy if exists "Connected department members view regional responses" on public.fd_org_incident_responses;
create policy "Connected department members view regional responses"
on public.fd_org_incident_responses for select to authenticated
using (
  exists (
    select 1
    from public.fd_org_incidents i
    join public.fd_organization_departments od on od.organization_id = i.organization_id
    join public.department_members dm on dm.department_id = od.department_id
    where i.id = fd_org_incident_responses.incident_id
      and od.department_id = fd_org_incident_responses.department_id
      and od.status = 'active'
      and dm.user_id = (select auth.uid())
  )
);

drop policy if exists "Connected department members add own regional responses" on public.fd_org_incident_responses;
create policy "Connected department members add own regional responses"
on public.fd_org_incident_responses for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.fd_org_incidents i
    join public.fd_organization_departments od on od.organization_id = i.organization_id
    join public.department_members dm on dm.department_id = od.department_id
    where i.id = fd_org_incident_responses.incident_id
      and od.department_id = fd_org_incident_responses.department_id
      and od.status = 'active'
      and i.status = 'active'
      and dm.user_id = (select auth.uid())
  )
);

drop policy if exists "Members or department chiefs update regional responses" on public.fd_org_incident_responses;
create policy "Members or department chiefs update regional responses"
on public.fd_org_incident_responses for update to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1 from public.department_members dm
    where dm.department_id = fd_org_incident_responses.department_id
      and dm.user_id = (select auth.uid())
      and dm.role in ('chief','assistant_chief')
  )
)
with check (
  exists (
    select 1
    from public.fd_org_incidents i
    join public.fd_organization_departments od on od.organization_id = i.organization_id
    where i.id = fd_org_incident_responses.incident_id
      and od.department_id = fd_org_incident_responses.department_id
      and od.status = 'active'
  )
);

grant select, insert, update on public.fd_org_incidents to authenticated;
grant select, insert, update on public.fd_org_incident_responses to authenticated;
