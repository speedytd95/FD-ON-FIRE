alter table public.fd_org_incident_responses
  add column if not exists responder_name text not null default 'Department member',
  add column if not exists department_name text not null default 'Department';
