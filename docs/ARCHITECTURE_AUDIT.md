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
