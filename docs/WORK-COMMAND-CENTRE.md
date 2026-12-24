# AXIVESTRA Work Command Center

## What this branch adds

The Work Command Center is a first-party AXIVESTRA workspace over the existing task records. It adds:

- Board and list views.
- All, Today, Overdue, Upcoming and Completed filters.
- Search across task title, type, linked property, contact, notes and next action.
- Due-date and priority visibility.
- Completion, reopening, edit and delete actions routed through AXIVESTRA's existing task handlers.
- Links back to the existing domain workspace for a linked property.
- Responsive layout and read-only awareness.

It does not create a second task database. Existing local persistence, company/personal scope, cloud sync, backup and task IDs remain authoritative.

## Why Vikunja is not copied into the React bundle

Vikunja is a separate AGPL-3.0-or-later product with a Go API and Vue frontend. Its official installation documentation describes an API/frontend deployment and supported database configuration. It is not a React component that can be safely pasted into this application.

A production Vikunja integration would require a separately hosted API service, database, authentication/identity mapping, CORS/reverse-proxy configuration, data ownership rules, backup/restore, and an explicit decision about whether AXIVESTRA tasks are mirrored or migrated. A blind iframe or second independent task store would create confusing duplicate records and security boundaries.

## Integration decision

This branch delivers the AXIVESTRA-native command centre first, reusing the task model and record links already present. It does not claim that the Vikunja API, server, or frontend has been deployed or embedded.

A later Vikunja service integration should be a separately reviewed phase. Before enabling it, define:
1. Identity mapping between AXIVESTRA personal/company users and Vikunja users/teams.
2. A single source of truth and conflict-resolution policy for tasks.
3. API credentials held server-side only.
4. Database hosting, backups, migrations and recovery.
5. AGPL source-notice and corresponding-source obligations for any modified/combined distribution.
6. End-to-end tests across web, Windows and Android.

## Release boundary

This branch is development-only. Do not merge to `main`, publish artifacts, change DNS, or deploy the live Cloudflare Pages site without Owner approval.
