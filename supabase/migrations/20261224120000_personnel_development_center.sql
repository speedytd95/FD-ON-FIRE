-- Personnel Development Center: recruitment, onboarding, and skill sign-offs.
create table if not exists public.fd_recruitment_candidates (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  full_name text not null,
  phone text,
  email text,
  applied_on date not null default current_date,
  stage text not null default 'applicant' check (stage in ('applicant','interview','background','academy','probationary','accepted','declined','withdrawn')),
  notes text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists fd_recruitment_candidates_dept_idx on public.fd_recruitment_candidates(department_id, applied_on desc);

create table if not exists public.fd_onboarding_tasks (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  assigned_user_id uuid references auth.users(id) on delete set null,
  task_title text not null,
  category text not null default 'Orientation',
  due_on date,
  status text not null default 'not_started' check (status in ('not_started','in_progress','completed','waived')),
  completed_at timestamptz,
  notes text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists fd_onboarding_tasks_dept_idx on public.fd_onboarding_tasks(department_id, assigned_user_id, status);

create table if not exists public.fd_skill_signoffs (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_name text not null,
  category text not null default 'Fireground',
  evidence_notes text,
  status text not null default 'pending' check (status in ('pending','approved','needs_review')),
  requested_at timestamptz not null default now(),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  chief_notes text
);
create index if not exists fd_skill_signoffs_dept_user_idx on public.fd_skill_signoffs(department_id, user_id, status);

alter table public.fd_recruitment_candidates enable row level security;
alter table public.fd_onboarding_tasks enable row level security;
alter table public.fd_skill_signoffs enable row level security;

revoke all on public.fd_recruitment_candidates, public.fd_onboarding_tasks, public.fd_skill_signoffs from anon, authenticated;
grant select, insert, update, delete on public.fd_recruitment_candidates, public.fd_onboarding_tasks, public.fd_skill_signoffs to authenticated;

create policy "active department access for recruitment" on public.fd_recruitment_candidates
  for all to authenticated
  using ((select private.fd_department_access_is_active(department_id)) and (select fd_is_chief(department_id)))
  with check ((select private.fd_department_access_is_active(department_id)) and (select fd_is_chief(department_id)) and created_by = (select auth.uid()));

create policy "department members view onboarding tasks" on public.fd_onboarding_tasks
  for select to authenticated
  using ((select private.fd_department_access_is_active(department_id)) and ((select fd_is_chief(department_id)) or ((select fd_is_member(department_id)) and (assigned_user_id = (select auth.uid())))));

create policy "chiefs manage onboarding tasks" on public.fd_onboarding_tasks
  for insert to authenticated
  with check ((select private.fd_department_access_is_active(department_id)) and (select fd_is_chief(department_id)) and created_by = (select auth.uid()));
create policy "chiefs update onboarding tasks" on public.fd_onboarding_tasks
  for update to authenticated
  using ((select private.fd_department_access_is_active(department_id)) and (select fd_is_chief(department_id)))
  with check ((select private.fd_department_access_is_active(department_id)) and (select fd_is_chief(department_id)));
create policy "chiefs delete onboarding tasks" on public.fd_onboarding_tasks
  for delete to authenticated
  using ((select private.fd_department_access_is_active(department_id)) and (select fd_is_chief(department_id)));

create policy "members view own skill passport" on public.fd_skill_signoffs
  for select to authenticated
  using ((select private.fd_department_access_is_active(department_id)) and ((select fd_is_chief(department_id)) or ((select fd_is_member(department_id)) and user_id = (select auth.uid()))));
create policy "members request own skill signoff" on public.fd_skill_signoffs
  for insert to authenticated
  with check ((select private.fd_department_access_is_active(department_id)) and (select fd_is_member(department_id)) and user_id = (select auth.uid()) and status = 'pending' and approved_by is null and approved_at is null);
create policy "chiefs review skill signoffs" on public.fd_skill_signoffs
  for update to authenticated
  using ((select private.fd_department_access_is_active(department_id)) and (select fd_is_chief(department_id)))
  with check ((select private.fd_department_access_is_active(department_id)) and (select fd_is_chief(department_id)));
create policy "chiefs remove skill signoffs" on public.fd_skill_signoffs
  for delete to authenticated
  using ((select private.fd_department_access_is_active(department_id)) and (select fd_is_chief(department_id)));
