create table if not exists public.fd_stripe_webhook_events (
  event_id text primary key,
  event_type text not null,
  stripe_object_id text,
  organization_id uuid references public.fd_organizations(id) on delete set null,
  processing_status text not null default 'received',
  error_message text,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

alter table public.fd_stripe_webhook_events enable row level security;
revoke all on public.fd_stripe_webhook_events from anon, authenticated;
grant all on public.fd_stripe_webhook_events to service_role;

drop policy if exists "owner admins view Stripe webhook events" on public.fd_stripe_webhook_events;
create policy "owner admins view Stripe webhook events"
on public.fd_stripe_webhook_events
for select to authenticated
using (
  exists (
    select 1 from public.fd_owner_admins a
    where a.user_id = (select auth.uid()) and a.active
  )
);

drop policy if exists "Organization admins request department links" on public.fd_organization_departments;
create policy "Organization admins request department links"
on public.fd_organization_departments
for insert to authenticated
with check (
  requested_by = (select auth.uid())
  and exists (
    select 1 from public.fd_organization_members m
    where m.organization_id = fd_organization_departments.organization_id
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'admin')
  )
);

drop policy if exists "owner admins view organizations" on public.fd_organizations;
create policy "owner admins view organizations"
on public.fd_organizations for select to authenticated
using (exists (select 1 from public.fd_owner_admins a where a.user_id=(select auth.uid()) and a.active));

drop policy if exists "owner admins view organization members" on public.fd_organization_members;
create policy "owner admins view organization members"
on public.fd_organization_members for select to authenticated
using (exists (select 1 from public.fd_owner_admins a where a.user_id=(select auth.uid()) and a.active));

drop policy if exists "owner admins view organization links" on public.fd_organization_departments;
create policy "owner admins view organization links"
on public.fd_organization_departments for select to authenticated
using (exists (select 1 from public.fd_owner_admins a where a.user_id=(select auth.uid()) and a.active));

drop policy if exists "owner admins view organization subscriptions" on public.fd_organization_subscriptions;
create policy "owner admins view organization subscriptions"
on public.fd_organization_subscriptions for select to authenticated
using (exists (select 1 from public.fd_owner_admins a where a.user_id=(select auth.uid()) and a.active));
