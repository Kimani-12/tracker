# MarkTrial

MarkTrial is a demo of an academic marks tracking and accountability platform. It illustrates how a university could monitor assessment records alongside its existing academic systems. It is an innovation-event prototype, not a production marks-management or university ERP system.

**Track. Verify. Trust.**

## Run locally

Requirements: Node.js 20.9 or later, npm, and a Neon Postgres database.

1. Create a Neon project and run [`db/neon-schema.sql`](./db/neon-schema.sql)
   in its SQL editor.
2. Create a root-level `.env.local` containing the database connection string:

   ```text
   DATABASE_URL="postgresql://..."
   ```

   Keep this secret out of Git and do not prefix it with `NEXT_PUBLIC_`.
3. Install dependencies and start the app:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use `/login` for the demo entry screen.
See [`VERCEL_DEPLOYMENT.md`](./VERCEL_DEPLOYMENT.md) for Neon and Vercel setup.

## Sections

- Overview: live demo-state totals, recent event activity and a clear statement of the prototype's purpose and integration limits.
- Student portal: a four-year marks journey with year, unit, assessment, unresolved marks and notification views.
- Institutional dashboard: persisted tracking-state summaries, department/year/semester/unit/status filters, unresolved-mark investigation, simulated connector activity, and assessment event timelines.
- Integration centre: future connector concepts; no live systems are connected.
- Simulation control centre: presenter-ready overdue-mark scenario, event-driven assessment lifecycle simulation and persisted local demo state.
- Verification centre: a local SHA-256 hash-linked demonstration ledger for accepted tracking events, with chain verification, safe retries, and a disposable tamper test. No Hyperledger Fabric network is configured.

Every record and institution in the app is fictional. Student assessment records are read-only; marks entry, course registration, authentication, live university connectors, and a deployed permissioned blockchain are intentionally out of scope. Simulated tracking events are persisted in the configured Neon database; missing-mark reports are saved to browser local storage as demo references only.

See [DEMO_GUIDE.md](./DEMO_GUIDE.md) for the suggested three-to-five-minute presentation sequence, reset steps and safe tamper demonstration.

## Project structure

- `src/app`: App Router pages and route-group layout.
- `src/components`: shared workspace layout and reusable UI components.
- `src/components/student`: student journey timeline, notification feed and local report action.
- `src/components/simulation`: event simulation controls.
- `src/components/institutional`: institutional monitoring dashboard and live demo-state refresh.
- `src/components/verification`: verification centre and student/institutional evidence presentation.
- `src/components/ui`: shadcn/ui components.
- `src/data/demo-data.ts`: fictional institution and sample directory data.
- `src/data/student-journey.ts`: four-year registrations, assessment tracking records, workflow and notification fixtures.
- `src/lib/tracking`: connector contract, event processor, simulated connector and local state store.
- `src/lib/verification`: ledger adapter contract, privacy-minimized SHA-256 evidence, local hash-chain adapter and verification service.
- `src/lib/institutional-monitoring.ts`: institution-level aggregates and assessment rows derived from the shared tracking state.
- `tests/verification-ledger.test.ts`: focused hash-chain and integrity tests.
- `src/config/tracking-deadlines.ts`: configurable demonstration deadlines.
- `src/types`: academic domain types.
- `src/lib`: formatting and data lookup utilities.

Student portal routes include `/student-portal/year/[year]`, `/student-portal/unit/[unitId]`, `/student-portal/assessment/[assessmentId]`, `/student-portal/missing-marks`, and `/student-portal/notifications`. The institutional dashboard is at `/institutional-dashboard`, with event-level assessment history at `/institutional-dashboard/assessment/[assessmentId]`.

The simulation centre persists a single versioned JSON state row in Neon Postgres. Updates use version checks to avoid silently overwriting concurrent requests. The fictional institution sample includes six students across three departments and four academic years; the student portal remains scoped to Avery's four-year journey. The institutional dashboard reads the same persisted state and refreshes it every five seconds while open; it does not maintain a separate administrative dataset. The dashboard distinguishes accepted participation events from registrations and fixture snapshots. The Neon database keeps demo state across serverless invocations; the app remains a public, unauthenticated prototype and must not be used for real student records.

The verification adapter records only a unique event reference, a one-way pseudonymous assessment reference, event type and timestamp, their SHA-256 evidence hash, and hash-chain/transaction references. The evidence hash covers those minimal metadata fields, not the event payload or mark. Student identifiers, marks, and payloads remain in the tracking store and are not written to the ledger. A hash can reveal later changes to the recorded evidence; it does not establish that the source event was truthful. The local adapter is a single-instance demonstration, not a distributed blockchain or a Hyperledger Fabric deployment. `MARKTRIAL_DEMO_LEDGER_UNAVAILABLE=1` can be set in the server environment to demonstrate that tracking still accepts events while ledger submissions remain pending.

Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` to validate the project.
