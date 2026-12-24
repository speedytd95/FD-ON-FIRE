create or replace function private.fd_department_access_is_active(p_department_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    (select auth.uid()) is not null
    and (
      exists (
        select 1 from public.fd_owner_admins a
        where a.user_id = (select auth.uid()) and a.active
      )
      or exists (
        select 1
        from public.departments d
        left join public.fd_department_access a on a.department_id = d.id
        where d.id = p_department_id
          and (
            (a.department_id is not null and a.expires_at > now())
            or
            (a.department_id is null and d.created_at < timestamptz '2026-12-23 00:00:00+00')
            or
            exists (
              select 1
              from public.fd_organization_departments od
              join public.fd_organization_subscriptions s
                on s.organization_id = od.organization_id
              where od.department_id = d.id
                and od.status = 'active'
                and (
                  s.status in ('active','trialing')
                  or (s.status = 'past_due' and coalesce(s.current_period_end, now()) >= now() - interval '7 days')
                )
                and (s.current_period_end is null or s.current_period_end >= now() - interval '7 days')
            )
          )
      )
    );
$function$;
