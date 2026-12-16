
create table if not exists public.fd_apparatus_checks (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  apparatus_id uuid not null references public.fd_apparatus(id) on delete cascade,
  checked_by uuid not null references auth.users(id) on delete restrict,
  overall_status text not null check (overall_status in ('passed','needs_attention','out_of_service')),
  checklist jsonb not null default '{}'::jsonb,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists fd_apparatus_checks_dept_created_idx on public.fd_apparatus_checks(department_id, created_at desc);
create index if not exists fd_apparatus_checks_apparatus_created_idx on public.fd_apparatus_checks(apparatus_id, created_at desc);
alter table public.fd_apparatus_checks enable row level security;
revoke all on public.fd_apparatus_checks from anon;
grant select, insert, update, delete on public.fd_apparatus_checks to authenticated;
create policy fd_apparatus_checks_read on public.fd_apparatus_checks for select to authenticated using (public.fd_is_member(department_id));
create policy fd_apparatus_checks_add on public.fd_apparatus_checks for insert to authenticated with check (
 public.fd_is_member(department_id) and checked_by=(select auth.uid())
 and exists(select 1 from public.fd_apparatus a where a.id=apparatus_id and a.department_id=fd_apparatus_checks.department_id)
);
create policy fd_apparatus_checks_edit on public.fd_apparatus_checks for update to authenticated using (public.fd_is_chief(department_id)) with check (public.fd_is_chief(department_id));
create policy fd_apparatus_checks_delete on public.fd_apparatus_checks for delete to authenticated using (public.fd_is_chief(department_id));

create table if not exists public.fd_training_records (
 id uuid primary key default gen_random_uuid(),
 department_id uuid not null references public.departments(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 course_name text not null,
 completed_on date not null default current_date,
 hours numeric(6,2) not null default 0 check (hours >= 0),
 expires_on date,
 certificate_number text,
 notes text,
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now()
);
create index if not exists fd_training_records_dept_user_idx on public.fd_training_records(department_id,user_id,completed_on desc);
create index if not exists fd_training_records_expiry_idx on public.fd_training_records(department_id,expires_on) where expires_on is not null;
alter table public.fd_training_records enable row level security;
revoke all on public.fd_training_records from anon;
grant select,insert,update,delete on public.fd_training_records to authenticated;
create policy fd_training_records_read on public.fd_training_records for select to authenticated using (
 public.fd_is_chief(department_id) or (public.fd_is_member(department_id) and user_id=(select auth.uid()))
);
create policy fd_training_records_add on public.fd_training_records for insert to authenticated with check (
 public.fd_is_member(department_id) and created_by=(select auth.uid())
 and (user_id=(select auth.uid()) or public.fd_is_chief(department_id))
);
create policy fd_training_records_edit on public.fd_training_records for update to authenticated using (public.fd_is_chief(department_id)) with check (public.fd_is_chief(department_id));
create policy fd_training_records_delete on public.fd_training_records for delete to authenticated using (public.fd_is_chief(department_id));

create table if not exists public.fd_announcements (
 id uuid primary key default gen_random_uuid(),
 department_id uuid not null references public.departments(id) on delete cascade,
 title text not null,
 body text not null,
 created_by uuid not null references auth.users(id) on delete restrict,
 pinned boolean not null default false,
 created_at timestamptz not null default now(),
 expires_at timestamptz
);
create index if not exists fd_announcements_dept_created_idx on public.fd_announcements(department_id,pinned desc,created_at desc);
alter table public.fd_announcements enable row level security;
revoke all on public.fd_announcements from anon;
grant select,insert,update,delete on public.fd_announcements to authenticated;
create policy fd_announcements_read on public.fd_announcements for select to authenticated using (
 public.fd_is_member(department_id) and (expires_at is null or expires_at>now())
);
create policy fd_announcements_add on public.fd_announcements for insert to authenticated with check (
 public.fd_is_chief(department_id) and created_by=(select auth.uid())
);
create policy fd_announcements_edit on public.fd_announcements for update to authenticated using (public.fd_is_chief(department_id)) with check (public.fd_is_chief(department_id));
create policy fd_announcements_delete on public.fd_announcements for delete to authenticated using (public.fd_is_chief(department_id));
