# FD ON FIRE Architecture Audit

Status: PRELIMINARY AUDIT — NO PRODUCTION CODE OR DATABASE CHANGES AUTHORIZED BY THIS DOCUMENT
Audit branch: audit/fd-on-fire-architecture
Base branch: main

## Safety rules

1. Do not delete modules, tables, columns, functions, policies, triggers, or records as part of this audit.
2. Do not modify authentication, login, password recovery, session handling, department membership, RLS, owner access, or billing while resolving module overlap.
3. Treat the production deployment as read-only until a separate test plan passes.
4. Back up database schema and data before any migration. Preserve rollback scripts.
5. A dashboard shortcut is not a duplicate data system. Multiple screens may read the same authoritative records.
6. A table with zero rows is not proof that it is unused. Check foreign keys, views, functions, triggers, policies, scheduled jobs, and historical migrations first.

## 1. Module ownership standard

| Module | Authoritative responsibility |
|---|---|
| Fire & EMS Runs | Incident records, run identifiers, narrative, disposition, run history |
| Who Is Responding | Availability, responding state, unit number and live response presence |
| Apparatus | Fleet registry and vehicle identity |
| Apparatus Checks | Daily vehicle readiness, inspection results, defects, out-of-service state |
| Equipment & Compliance Center | Durable equipment lifecycle, inventory, SCBA packs/cylinders/batteries, PPE, inspections, tests, expirations, compliance documents, grant readiness |
| EMS Select | Consumable medical supplies, usage, restocking, stock levels and expirations |
| Training & Certifications | Formal training, hours, credentials, renewals and expiration |
| Personnel Development Center | Practical skills, sign-offs, onboarding, probation, recruitment and development plans |
| FD ON FIRE Quiz | Educational quiz content, attempts, scores and progress; not official certification |
| Announcements | Official department notices, reminders and acknowledgments |
| Department Chat | Conversations and group discussion |
| Department Photos | Department photo gallery |
| Event Calendar | Meetings, training, events and reminders |
| Members | Official member directory and membership status |
| Firefighter Management | Restricted personnel administration; not a second roster |
| Chief's Section | Leadership, department permissions, handover and governance |
| Department Treasury | Department-level income, expenses, donations and fundraising |
| Organization Billing | FD ON FIRE subscription and organization billing |
| Reports | Read-only summaries and exports from authoritative modules |
| Command Center | Read-only operational/readiness overview over authoritative modules |
| Settings | Individual preferences and device settings |
| Feedback & Support | Support requests and feedback |
| Operator Manual | End-user instructions |
| Administration Manual | Department administration instructions |
| Owner Control Center | Separate owner-only platform administration; not a department module |

## 2. Confirmed source observations

- index.html contains module routing for Fire & EMS Runs, Who Is Responding, Apparatus Checks, Training & Certifications, Personnel Development Center, FD ON FIRE Quiz, Announcements, Department Photos, Department Chat, Settings, Command Center, Equipment & Compliance Center, Organization Billing, Apparatus, EMS Select, Members, Reports, Chief's Section, Department Treasury, Firefighter Management, and Feedback & Support.
- The same source contains a Department Messages page/entry point and daily reminder functionality associated with announcements.
- The header calendar entry point and Event Calendar should be checked to ensure they use the same event records and not separate event stores.
- The dashboard customization constant fdDashboardModules does not currently list every module surfaced elsewhere in the dashboard/navigation. A single module registry is recommended.
- Equipment & Compliance is split between equipment-compliance.js and equipment-compliance-enhancements.js. The second file extends the first with additional editing, retirement, export, expiry, document, grant, and inspection functionality. Preserve all of it; consolidate only after function-level dependency mapping.
- Apparatus Checks describes daily vehicle/equipment inspections while Equipment & Compliance owns individual equipment lifecycle and testing. Define a strict boundary: vehicle readiness belongs to Apparatus Checks; standalone equipment asset inspections/testing belong to Equipment & Compliance.
- Training & Certifications and Personnel Development overlap in vocabulary but can remain separate: formal credentials in Training; practical skills and onboarding in Personnel Development.
- Command Center and Reports should read authoritative records rather than create competing records.

## 3. Database table inventory observations

The connected public schema contains both generic legacy-looking tables and newer fd-prefixed tables. A read-only row-count query returned:

| Table | Rows |
|---|---:|
| incidents | 0 |
| fd_incidents | 0 |
| apparatus | 0 |
| fd_apparatus | 0 |
| incident_responses | 0 |
| fd_response_status | 1 |
| ems_items | 0 |
| fd_ems_items | 0 |
| ems_usage | 0 |
| fd_ems_usage | 0 |
| chief_notes | 0 |
| fd_chief_notes | 0 |
| department_members | 1 |
| fd_member_directory | 0 |
| fd_department_events | 0 |
| fd_department_chat | 0 |
| fd_announcements | 0 |
| fd_apparatus_checks | 0 |
| fd_training_records | 0 |
| fd_maintenance_requests | 0 |
| fd_equipment_assets | 0 |
| fd_equipment_inspections | 0 |

The application source references the fd-prefixed tables for several current modules. This is not sufficient evidence to drop the older tables. Before any retirement decision, inspect:
- Foreign-key relationships and constraints.
- RLS policies and grants.
- Views and materialized views.
- SQL functions and triggers.
- Edge functions, scheduled jobs and webhook handlers.
- All repository references, including migrations and scripts.
- Authentication and department-membership dependencies.
- Existing backups and any production data outside the sampled tables.

## 4. Proposed communication and navigation cleanup

- Keep Department Chat for conversations.
- Keep Announcements for official notices and reminders.
- Inspect Department Messages page behavior. Move any unique inbox/reminder capability into the appropriate existing owner module without losing history or recipient behavior.
- Keep header calendar shortcut, but route it to the same Event Calendar records.
- Keep appearance shortcut, but route it to Settings.
- Make dashboard tiles, module visibility controls, and navigation routes derive from one module registry.
- Hiding a tile must never revoke permissions or delete data.

## 5. Source-of-truth map

| Data domain | Write owner | Read-only consumers |
|---|---|---|
| Incident records | Fire & EMS Runs | Command Center, Reports, authorized run views |
| Response state | Who Is Responding | Command Center, Runs |
| Fleet identity | Apparatus | Apparatus Checks, Runs |
| Vehicle inspections | Apparatus Checks | Command Center, Reports |
| Durable equipment and SCBA inspections | Equipment & Compliance | Command Center, Reports |
| Medical consumable stock/usage | EMS Select | Reports |
| Formal credentials | Training & Certifications | Personnel Development, Command Center |
| Practical skill sign-offs | Personnel Development | Command Center, authorized personnel views |
| Member roster | Members | Authorized modules |
| Personnel actions | Firefighter Management | Authorized leadership views |
| Department funds | Department Treasury | Authorized financial reports |
| SaaS subscriptions | Organization Billing | Organization administration |
| Events | Event Calendar | Header calendar shortcut, dashboard |
| Official notices | Announcements | Dashboard and authorized member views |
| Conversations | Department Chat | Chat UI |

## 6. Work plan and gates

### Gate A — Snapshot and dependency audit
- Record current main commit and deployed Worker version.
- Record all repository files and script load order.
- Export database schema, policies, functions, triggers, and constraints.
- Confirm backup integrity and restore procedure.
- Compare live deployment source with GitHub main.

### Gate B — Function-level module map
For every dashboard entry, document:
- Route and loader.
- JavaScript files and functions.
- Tables read and written.
- Storage buckets and paths.
- RLS policies and role requirements.
- Create/edit/delete/export actions.
- Links to other modules.
- Manual coverage.

### Gate C — Safe design changes
- Introduce one module registry only after all current routes and role gates are mapped.
- Fix dashboard/settings list drift without changing access policy.
- Re-route duplicate shortcuts only after confirming they target the same records.
- Keep unique Department Messages functionality until proven redundant.

### Gate D — Database retirement assessment
- Mark suspected legacy tables as candidates only.
- Do not drop tables in the first migration.
- If confirmed unused, first revoke no access and preserve data; use a reversible deprecation process.
- Any later data migration requires explicit source/target mapping, row-count reconciliation, foreign-key validation, and rollback plan.

### Gate E — Test and release
- Test login, logout, password recovery, session persistence and account creation.
- Test department isolation and RLS for each role.
- Test all module create/edit/read/export paths.
- Test mobile navigation, dashboard visibility and deep links.
- Test owner portal separately.
- Deploy to a non-production test target first; production only after verification and rollback readiness.

## 7. Explicitly out of scope for this audit branch

- No production deployment.
- No Supabase schema changes.
- No table deletion or data migration.
- No authentication or login changes.
- No changes to Stripe, subscription state, owner controls, or access codes.
- No feature removals.

## 8. Audit status

This is an initial architecture and inventory audit, not a complete dependency proof. The next technical task is a read-only repository-wide reference scan plus database metadata inspection (constraints, policies, triggers, functions, views, and storage). No cleanup migration should be written until those results are documented.


## 9. Expanded read-only dependency findings

### Repository inventory
The current main tree contains:
- Main department application: index.html.
- Separate owner portal: owner/index.html and its own service worker/manifest.
- Equipment module: equipment-compliance.js and equipment-compliance-enhancements.js.
- Personnel Development module: personnel-development.js.
- Quiz question bank: academy-question-bank.js.
- Handbook: handbook.html.
- Five SQL migration files checked into the repository tree.

The main application directly references these data tables:
department_members, departments, profiles, fd_incidents, fd_apparatus, fd_response_status, fd_ems_items, fd_ems_usage, fd_chief_notes, fd_member_directory, fd_department_events, fd_department_chat, fd_announcements, fd_apparatus_checks, fd_training_records, fd_maintenance_requests, fd_equipment_assets, fd_equipment_inspections (through the equipment module), fd_department_documents, fd_grant_projects, fd_organizations, fd_organization_members, fd_organization_departments, fd_organization_subscriptions, fd_treasury_entries, fd_feedback, fd_department_access, fd_live_response_locations, fd_academy_quizzes, fd_academy_attempts, and fd_academy_practice_sessions.

The separate owner portal directly references departments, fd_feedback, fd_owner_access_codes, fd_owner_admins, fd_owner_audit_logs, fd_owner_issue_library, and fd_owner_support_sessions. Keep this portal's responsibilities and authorization separate from department-facing modules.

Main application RPC calls include chief handover, department join/chief code, treasurer code, organization creation, owner access-code redemption, and firefighter-management access helpers. These are authorization-sensitive and must not be changed during a UI/module cleanup.

### Migration history mismatch — release blocker
The connected Supabase project reports 34 applied migration records, including operations, treasury, firefighter-management, events, quiz, owner control center, maintenance, live response location, Stripe webhook tracking, regional incidents, organization subscription enforcement, personnel development, and equipment/compliance migrations.

The current GitHub main tree contains only five SQL migration files. Therefore, the repository's checked-in migration history does not currently provide a complete record of the live database's applied migration history.

This is a major source-control and rollback risk. Before any schema cleanup:
- Reconcile the full applied migration history with the SQL files in GitHub.
- Recover or safely reconstruct missing migration source files from authoritative migration history and project state.
- Do not create a new migration that assumes the repository folder is a complete representation of production.
- Do not reset, rebase, or merge a Supabase database branch as part of this audit.
- Do not drop or rename tables until schema state and migration provenance are reconciled.

### Supabase advisory findings
The Supabase project health checks returned warning-level findings that require review, not blind changes:
- Leaked-password protection is disabled in Auth.
- 20 SECURITY DEFINER functions are callable by the authenticated role. Some may be intentionally exposed RPCs; each must be checked for caller authorization, search_path safety, and whether authenticated execution is actually required.
- 17 tables have multiple permissive RLS policies for the same role/action. PostgreSQL combines permissive policies with OR semantics, so each combination must be reviewed for unintended access widening. Some combinations may be deliberate (for example, requester plus owner access).
- Three RLS policies have auth-function initialization-plan performance warnings, involving live response locations and maintenance requests.

Do not fix these warnings as part of module deduplication. They require a separate security review and role-by-role tests. In particular, do not revoke RPC execution or alter RLS based only on a linter title.

### Operational database objects
The connected project has active Edge Functions:
- fd-billing (JWT verification enabled)
- fd-stripe-webhook (JWT verification disabled, as expected for a webhook endpoint only if its signature verification is correctly implemented)
- fd-academy-generate (JWT verification enabled)

The database also has a scheduled 15-minute cleanup job for fd_incidents, and a trigger/function maintaining fd_department_run_totals. The 72-hour incident retention policy is operational behavior, not a duplicate incident module; preserve it unless the product retention policy is deliberately changed.

### Confirmed scope refinements
- Equipment & Compliance and Command Center both surface maintenance. Treat fd_maintenance_requests as one shared maintenance record source. The Command Center can create a request, but the same request must appear in the Equipment & Compliance maintenance queue; avoid parallel maintenance tables.
- Equipment module files use fd_equipment_assets, fd_equipment_inspections, fd_department_documents, fd_grant_projects, and fd_maintenance_requests. The enhancements file extends the main module; it is not proven to be a duplicate implementation.
- Personnel Development uses fd_recruitment_candidates, fd_onboarding_tasks, fd_skill_signoffs, profiles, department_members, and fd_training_records. The last table is shared with Training & Certifications, supporting the proposed split between formal credential records and practical development workflows.
- Main app calendar code uses fd_department_events. The header calendar is a second UI entry point; keep one event store.
- Department Messages has separate page functions (loadMessagesPage, publishDailyMessage, deleteMessagePagePost) while Announcements has loadAnnouncements/saveAnnouncement/deleteAnnouncement. The exact message table and recipient model must be inspected before deciding whether any records can be merged. No message data should be moved or deleted in this phase.

## 10. Current audit conclusion

The most important risk is not simply duplicated modules. It is that live database migrations, application code, and module boundaries are not yet represented by one complete source-controlled architecture map.

Priority order:
1. Reconcile the 34 live migration records against the five SQL migration files in GitHub.
2. Complete table/function/policy/trigger dependency mapping and determine the actual backing table for Department Messages.
3. Compare GitHub main with the currently deployed Worker source/version.
4. Resolve module registry drift in a test-only code change.
5. Only then consider reversible legacy-table retirement.

No production code, database schema, authentication settings, RLS policies, billing behavior, or user records were changed by this audit.


## 11. Verified overlap details from function-level source inspection

- Department Messages is not a separate message database. loadMessagesPage, publishDailyMessage, and deleteMessagePagePost all read/write/delete rows in public.fd_announcements. The Announcements module also reads/writes/deletes public.fd_announcements. The Messages page is therefore a second interface over the same announcement records, with a specialized "Daily Reminder" composer. Safe future cleanup: move the daily-reminder composer/label/expiry workflow into Announcements, then retire only the duplicate page entry point after verifying the user flow. Do not migrate or delete announcement rows.
- The header calendar popover reads public.fd_department_events. It is a shortcut/view over the Event Calendar's event store, not a second event table. Keep it as a convenient entry point.
- Command Center reads and updates public.fd_maintenance_requests. Equipment & Compliance also uses public.fd_maintenance_requests. This is a shared record system; preserve one maintenance request table and show the same request in both appropriate views.
- Personnel Development reads public.fd_training_records for credential context while maintaining its separate candidate, onboarding, and skill-signoff tables. Keep the formal training record as the single credential source.
- The dashboard Settings list is explicitly a manually maintained array and its labels map. It is incomplete relative to the broader dashboard. Replace with a shared module registry in a later test-only change, not a one-off set of duplicate arrays.
- The Equipment enhancement file adds behavior around the same four main tables as the primary equipment file (assets, inspections, documents, grants). This is an extension layer, not evidence of duplicate records. Both files must be considered together when mapping the module.

These findings upgrade Department Messages, header Calendar, Command Center maintenance, and shared training data from "suspected overlap" to "confirmed shared-source behavior".
