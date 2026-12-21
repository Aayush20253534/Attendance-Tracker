# Attendance Tracker

A mobile-first, installable attendance tracker. Students create private accounts, organize classes by semester and subject, and record Present or Absent. This is a personal tracking tool, not an official university register.

## Run locally

Requires Node.js 24 and a PostgreSQL database. The UI is served by Next.js; Express handles the API, cookies, passwords, and admin controls; Supabase provides PostgreSQL only. No Supabase Auth, frontend database keys, or browser database access are used.

```sh
npm ci
cp .env.example .env.local
# Fill DATABASE_URL and any required certificate in .env.local.
npm run dev
npm run check
npm test
```

Open http://localhost:3000. Student signup needs an email and a password of at least 10 characters. It signs the student in immediately. No mail service, verification email or email-based password recovery is enabled. An email address on a profile is **not** proof of ownership.

### First administrator

Before opening the app to students, set **ADMIN_EMAIL** and **ADMIN_PASSWORD** as private environment variables and start the server against the intended database. Use a new, unique address and a long unique password. Once the admin is created, you can remove the bootstrap variables. Changing them does not reset the existing admin's password. A normal account cannot be promoted through signup, and bootstrap will not take over an existing member account.

Sign in normally, then open **Settings → Admin**. The console lists registered accounts and allows admins to suspend and reactivate members; suspension revokes their existing sessions. It does not show students' individual attendance records or passwords.

### Deploy

- Deploy as a **Node web service** (for example, on Render), not a static export. Build command: `npm ci && npm run build`. Start command: `npm start`. Use Node 24.
- Create a **dedicated Supabase project**. Under **Connect**, select **Session pooler** and set the resulting connection string as the server-only **DATABASE_URL**. Replace the password placeholder entirely and percent-encode special characters within the password when composing a URL.
- The Express server uses verified TLS. If your deployment needs the database CA, download it from the project's database connection settings, Base64-encode the PEM contents, and supply **SUPABASE_CA_BASE64** as a server secret. Do not disable certificate checks.
- Set **APP_ORIGIN** to the exact public HTTPS origin (no trailing slash); the platform may supply **PORT**. Set the private bootstrap admin variables before first public signup. Health check: `/api/health`.
- On startup Express runs the checked-in idempotent SQL setup for the private `attendance_private` schema. Use a connection with permission to create and own that schema. Do not expose the schema to Supabase's Data API. Backups are managed at the database level.
- HTTPS is required for the installed PWA outside localhost. Bump the service-worker cache version when shipping incompatible shell changes. Tests use an isolated local PostgreSQL engine (PGlite), not a live Supabase project.

### Optional: Vercel frontend with Render API

1. Keep the Render service running with Supabase and verify its `/api/health` endpoint first.
2. Import the repository in Vercel as Next.js with Node 24. In Production, add `ATTENDANCE_API_ORIGIN` with the Render HTTPS origin (no path) and redeploy. The checked-in Next.js rewrite forwards `/api/*` to Express without changing the browser URL.
3. Set Render’s `APP_ORIGIN` to the exact public Vercel production origin and redeploy Render. Use that Vercel origin for sign-in; the backend permits a single sign-in origin. Leave database and admin secrets on Render only.
4. Verify `/api/health` through Vercel, then sign in, refresh, and check that the session remains active. Do not add this proxy variable to Render for an all-in-one deployment.

## Semesters and history

- Only one semester can be active per account. New subjects and attendance belong only to that semester. Select **Close semester** on the Semesters page before creating the next one. Closing is manual, not triggered by the end month.
- Choose a start and end month when creating a semester. A one-month semester is allowed. Edit semester details to correct an older semester's dates without reopening it. Closed semesters and their existing attendance remain available to view, but attendance can no longer be changed.
- For existing accounts with multiple semesters, the most recently created semester becomes active the first time this update runs. The others stay in History; no data is removed. Sync pending offline attendance before closing a semester.
- On **History**, choose a semester and subject above the calendar. The calendar and attendance records use those filters, and mixed days show both Present and Absent indicators. The entered period helps choose the initial month without hiding previously recorded classes.
- If deploying the optional Vercel frontend separately, bring Render’s Express service up to the same commit. The dated semester form and the active-semester controls need the new API.

## Attendance rules

- No recorded classes: **0%**, labeled *No classes yet*.
- One Present: **100%**. One Absent: **0%**. One of each: **50%**.
- Only recorded Present and Absent sessions count. Missing or cancelled classes are not automatically marked absent. Each subject gets one regular attendance entry per calendar day. Select **Extra class** to record another class on the same date. Other subjects can still be marked separately that day.
- Attendance can be recorded only within the semester’s configured start and end months, inclusive. Previously saved attendance remains visible even if it falls outside the new period. The upgrade keeps the oldest existing record per subject and date as regular and labels other existing records as extra; it does not delete data.
- A semester snapshot uses total attended divided by total recorded, not an average of subject percentages. Default target: **75%**. Target advice uses the underlying counts, not the rounded percentage. For example, 8 of 10 is 80%, but another absence would yield 8 of 11 (about 72.73%), so there is no class to spare.

## Install and sync

On supported browsers use **Settings → Install app**; on iPhone use Safari's **Share → Add to Home Screen**. Offline marking is for a previously signed-in student who opts in under Settings → Offline attendance on a trusted device. Initial signup/login, administration and list changes need a connection; pending attendance marks sync when the app has a connection again. A device can retain offline data until the app reconnects to check session status, so avoid offline saving on shared devices.
