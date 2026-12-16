create schema if not exists private;
create table if not exists public.fd_department_run_totals (
 department_id uuid primary key references public.departments(id) on delete cascade,
 total_runs bigint not null default 0 check (total_runs >= 0),
 updated_at timestamptz not null default now()
);
alter table public.fd_department_run_totals enable row level security;
revoke all on public.fd_department_run_totals from anon, authenticated;
grant select on public.fd_department_run_totals to authenticated;
drop policy if exists "Members read department run totals" on public.fd_department_run_totals;
create policy "Members read department run totals" on public.fd_department_run_totals for select to authenticated using (public.is_department_member(department_id));
insert into public.fd_department_run_totals (department_id,total_runs)
select department_id,count(*)::bigint from public.fd_incidents group by department_id
on conflict (department_id) do update set total_runs=excluded.total_runs,updated_at=now();
create or replace function private.fd_count_new_incident()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 insert into public.fd_department_run_totals(department_id,total_runs,updated_at)
 values(new.department_id,1,now())
 on conflict(department_id) do update
 set total_runs=public.fd_department_run_totals.total_runs+1,updated_at=now();
 return new;
end;
$$;
revoke all on function private.fd_count_new_incident() from public,anon,authenticated;
drop trigger if exists fd_count_new_incident on public.fd_incidents;
create trigger fd_count_new_incident after insert on public.fd_incidents for each row execute function private.fd_count_new_incident();
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
select cron.schedule('fd-on-fire-expire-run-records','*/15 * * * *',$job$delete from public.fd_incidents where created_at < now() - interval '72 hours';$job$);