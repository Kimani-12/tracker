# MarkTrial demo guide

## Start the app

Use Node.js 20.9 or later:

```bash
npm install
npm run dev
```

Before starting the app, configure `DATABASE_URL` in a root-level `.env.local`
with your Neon Postgres connection string and apply [`db/neon-schema.sql`](./db/neon-schema.sql)
to that Neon database. See [`VERCEL_DEPLOYMENT.md`](./VERCEL_DEPLOYMENT.md)
for setup details. Open `http://localhost:3000`. All university records and
incoming events are fictional and simulated.

## Suggested 3–5 minute sequence

1. **Overview** (`/`) — introduce the longitudinal tracking idea and show counts derived from the shared six-student demo dataset. Point out that no live university system is connected.
2. **Simulation Control** (`/simulation-centre`) — choose **Reset demonstration**, then **Load prepared scenario**. This creates a Year 3 assessment using the real event API and resets any previous simulation activity.
3. Choose **Trigger next event · confirm participation**. Open the affected student record and show the source-confirmed processing stage while no mark is published.
4. Choose **Advance demo clock · 30 days**. MarkTrial processes the deadline event and detects the overdue mark. Use the student and institutional record links to show the same Missing status in both views.
5. Return to Simulation Control. Trigger **Submit marks**, then **Department receipt**, then **Publish result**. Open the student and institutional views again to show the updated lifecycle and the published demo result.
6. Choose **Inspect publication evidence**. In the Verification Centre, inspect the event metadata and hash-chain verification status. Select **Run disposable tamper test** to show that an altered copy fails verification while the working ledger stays unchanged.

The **Latest event**, **MarkTrial tracking**, and **Ledger evidence** indicators are separate: successful processing is not itself proof of ledger recording or verification.

## Reset and restore

- **Reset demonstration** clears simulated events and ledger entries and restores the original fictional fixture dataset and deterministic demo clock.
- **Load prepared scenario** also resets first, then creates the scenario assessment through MarkTrial's normal event-processing route.
- After the tamper test, use **Reset demonstration** if you want to restore the initial fixture-only state. The integrity test itself never modifies the working ledger.

The state is stored as one versioned JSON row in Neon Postgres and is shared
across app instances that use the same database. The site has no authentication:
any visitor can change or reset the fictional shared demo state. Do not use it
for real student records.
