# SOS Hospital Ticket Management System

A ticketing platform for hospital staff to report IT/HMIS problems instead of
walking to or calling the IT department — built with React (Vite), Tailwind
CSS v4, Framer Motion, and Supabase (Postgres + Auth + Realtime + Storage).

## Roles

- **Employee** — reports issues, tracks progress on a visual timeline, chats
  with the assigned technician, uploads attachments, gets notified on updates.
- **Technician** — sees an unassigned queue + their assigned tickets, updates
  status (`New -> Assigned -> Diagnosing -> Repairing -> Testing -> Resolved ->
  Closed`), chats with the reporter, and can leave internal notes hidden from
  employees.
- **Admin** — manages users & roles, departments/sections, issue categories,
  equipment inventory (with per-item ticket history), views analytics
  dashboards, and reads the audit log. Admins see and can act on every ticket.

## Stack

- React 19 + Vite, React Router 7
- Tailwind CSS v4 (CSS-first theme, see `src/index.css`) + Framer Motion
- Supabase: Postgres with Row Level Security, Realtime subscriptions
  (tickets, chat, notifications, status history), and Storage for
  attachments
- recharts for the admin analytics dashboard

## Getting started

1. **Create a Supabase project** at supabase.com.
2. **Run the schema**: open the SQL editor in your Supabase project and run
   `supabase/schema.sql`. This creates every table, enum, trigger, RLS
   policy, the `ticket-attachments` storage bucket, and seeds the
   departments/sections/issue-categories from your org chart. **This one
   file is already fully up to date** — a brand-new project only needs
   this step, nothing else from `supabase/`.
3. **Configure env vars**: copy `.env.example` to `.env` and fill in your
   project URL and anon key (Project Settings -> API).
4. **Install & run**:
   ```bash
   npm install
   npm run dev
   ```
5. **Create your first admin**: sign up normally through the app (new
   accounts default to `employee`), then in the Supabase table editor open
   `profiles` and change that row's `role` to `admin`. From then on you can
   manage roles from **Admin -> Users** in the app.

## How the pieces fit together

- `supabase/schema.sql` — the entire backend: tables, enums, RLS, triggers
  (auto ticket numbering, status-change history + notifications, assignment
  notifications, 30-day recurrence detection), realtime publication, storage
  bucket + policies, and a trigger that creates a `profiles` row whenever
  someone signs up.
- `src/context/AuthContext.jsx` — session + profile + role, used everywhere
  via `useAuth()`.
- `src/routes/ProtectedRoute.jsx` / `RoleRoute.jsx` — gate pages by auth
  state and by role.
- `src/hooks/useTickets.js`, `useTicketChat.js`, `useTicketHistory.js`,
  `useNotifications.js` — data + realtime subscriptions, so any component
  using them stays live without manual refresh.
- `src/components/tickets/TicketTimeline.jsx` — the signature "vitals" pulse
  line that charts a ticket's progress through its lifecycle like a heart
  monitor; the current stage pulses live.
- `src/pages/{employee,technician,admin}` — role dashboards; `pages/shared`
  holds the ticket list/detail/create flows every role shares (rendered
  differently per role via the `mode` prop).

## Design system

Palette, type, and the pulse-line motif are defined as CSS variables in
`src/index.css` (`@theme` block) so light/dark mode and Tailwind utilities
stay in sync — see `--color-scrub-*` (primary), `--color-ink-*`
(neutrals/dark mode), `--color-amber-*` / `--color-crit-*` (priority/status
accents), and the `--font-display` / `--font-body` / `--font-mono` stack.

## If you already have a running project (not a fresh install)

`schema.sql` is the single source of truth and already includes every fix
below — but if your Supabase project was set up before a fix landed, its
live database won't have it until you run the matching migration. Run
whichever of these apply, in order (each is safe to re-run):

- `002_chat_notifications.sql` — adds the `notifications.type` column and
  notifies the other party when a chat message is sent.
- `003_attachment_crud.sql` — lets an attachment's uploader (or staff)
  replace/delete it, not just upload.
- `004_broaden_notifications.sql` — notifies all technicians/admins on a
  new ticket, and all admins on a new signup.
- `005_fix_signup_trigger.sql` — makes every notification trigger
  exception-safe, so a notification problem can never again block signup,
  ticket creation, chat, assignment, or status changes. **Run this one if
  signup ever 500s.**
- `006_restore_departments.sql` — re-seeds the original departments and
  sections if they were accidentally deleted (safe to re-run; only adds
  what's missing).

If in doubt, just run all five in numeric order — they're all idempotent.

## Extending

- Recurring-problem detection is a Postgres trigger
  (`detect_recurrence`) — same equipment + category reopened within 30 days
  flags `is_recurring`.
- Equipment history is just `tickets` filtered by `equipment_id` (see
  `pages/admin/Equipment.jsx`).
- Search/filters live client-side in `pages/shared/TicketList.jsx`; for
  large datasets, move `search` to a Postgres full-text query.
# sos-ticketing-system
