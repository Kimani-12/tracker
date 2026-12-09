# MarkTrial Site Operations Report

## 1. Purpose and scope

MarkTrial is a demonstration platform for tracking academic assessment records
from their creation through publication. It gives students a longitudinal view
of assessment progress and gives institutional users a way to monitor queues,
investigate missing or delayed marks, and inspect event history.

This is an innovation-event prototype, not a production student information
system. Every student, institution, mark, registration, and incoming university
event shown in the site is fictional. No live university systems are connected.
The prototype does not provide real authentication, marks entry, course
registration, or a deployed blockchain.

## 2. Starting the site

Requirements: Node.js 20.9 or later, npm, and a Neon Postgres database.

1. Create a Neon project and run [`db/neon-schema.sql`](./db/neon-schema.sql)
   in its SQL editor.
2. Add the database connection string as `DATABASE_URL` in a root-level
   `.env.local` file. Keep it secret; do not commit it or use a
   `NEXT_PUBLIC_` prefix.
3. Install dependencies and start the app:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The `/login` page is a
demo entry screen; selecting **Enter demo workspace** opens the overview. No
account is needed. See [`VERCEL_DEPLOYMENT.md`](./VERCEL_DEPLOYMENT.md) for
deployment steps.

## 3. Workspace navigation

The workspace navigation provides these areas:

| Area | What it is for |
| --- | --- |
| **Overview** (`/`) | High-level counts, recent event activity, integration status, and a recent-record snapshot. |
| **Student portal** (`/student-portal`) | A fictional student's four-year assessment journey, including year, unit, assessment, unresolved marks, and notifications. |
| **Institutional dashboard** (`/institutional-dashboard`) | Institution-wide summaries, queue metrics, filters, event activity, and assessment investigation. |
| **Integration centre** (`/integration-centre`) | Proposed integration concepts and boundaries. It is informational; no connectors are live. |
| **Simulation control** (`/simulation-centre`) | Creates and processes demo events, advances the demo clock, and resets or prepares a scenario. |
| **Verification centre** (`/verification-centre`) | Reviews the local hash-linked evidence, retries eligible submissions, and runs a disposable integrity demonstration. |

The student portal is scoped to the sample student profile. The institutional
view uses the wider fictional sample, including six students across three
departments and four academic years.

## 4. Recommended operator walkthrough

The prepared scenario is the easiest way to demonstrate the complete lifecycle.
It resets the existing demo state, so use it only when you are ready to start
fresh.

1. Open **Overview** and explain that the counts and recent activity reflect
   the shared demo tracking state. Point out that the integration status is
   simulated.
2. Open **Simulation control** (`/simulation-centre`). Read the simulation-mode
   notice and demo clock.
3. Select **Load prepared scenario**. This resets prior simulated events and
   ledger entries, restores the initial fictional fixtures and demo clock, then
   creates a Year 3 Database Systems demonstration assessment through the
   normal event-processing route.
4. Select **Trigger next event · confirm participation**. The record moves to
   **Pending** while MarkTrial waits for marks submission.
5. Select **Advance demo clock · 30 days**. The demo clock advances; the
   deadline detector identifies a **Missing** mark and creates a notification
   and activity-log entry.
6. Use **Open affected student record** to show the student-facing assessment
   history. Use **Open institutional record** to inspect the same record in the
   institutional dashboard.
7. Return to Simulation control. Select the next lifecycle action in order:
   **Submit marks**, **Department receipt**, then **Publish result**. The
   demonstration publishes a 78% mark. The record becomes **Published**.
8. Select **Inspect publication evidence**. In the Verification centre, review
   the selected event and its evidence status. If eligible, **Run disposable
   tamper test** demonstrates detection on a temporary copy; it does not alter
   the working ledger.

The **Latest event**, **MarkTrial tracking**, and **Ledger evidence** indicators
describe separate outcomes. An event being processed does not by itself mean
its evidence was recorded or verified.

## 5. Operating Simulation control

### Prepared scenario controls

- **Load prepared scenario** resets the shared demo state and creates the
  prepared assessment.
- **Trigger next event** processes the next valid lifecycle event. The label
  changes to indicate the next step.
- **Advance demo clock · 30 days** becomes available after participation is
  confirmed and before marks are submitted. For the prepared scenario, this
  demonstrates the missing-mark deadline.
- **Reset demonstration** clears simulated events and ledger entries and
  restores the initial fictional fixture dataset and deterministic demo clock.

### General event controls

The **Event control** panel lets an operator choose a student, academic year,
registered unit, and assessment. **Generate assessment** creates a simulation
record for the selected registration. Lifecycle actions are enabled only when
the selected record is a generated simulation record and the required previous
events have been processed.

The normal order is:

1. Generate assessment.
2. Confirm participation.
3. Submit marks.
4. Confirm department receipt.
5. Publish the simulated mark.

Deadline scenario actions can demonstrate either a missing mark (participation
confirmed, marks not submitted) or a processing delay (marks submitted, result
not published). **Replay last event · duplicate check** resends the most recent
accepted event ID so the operator can observe duplicate handling.

The event activity log lists recent processing attempts and their outcomes.
Validation failures and duplicates are logged; they do not count as successful
state transitions.

## 6. Assessment lifecycle and tracking logic

The simulated connector sends an event to the tracking processor. The processor
checks the connector, event type, student, unit, registration, assessment,
event order, and relevant values. If an event is accepted, the tracking state
and activity history are updated.

| Accepted event | Typical resulting status | What it means |
| --- | --- | --- |
| Assessment created | Pending | An assessment record has been scheduled. |
| Participation confirmed | Pending | The simulated source confirms participation; marks are expected. |
| Marks submitted | Processing | Marks have been submitted and department processing is expected. |
| Department receipt confirmed | Processing | The department has received the submission; publication is expected. |
| Mark published | Published | A simulated mark is available. |
| Deadline passed without marks submission | Missing | Participation was confirmed but no marks submission arrived by the expected deadline. |
| Deadline passed after marks submission without publication | Delayed | Marks were submitted but publication did not occur by the expected deadline. |

The configured demonstration intervals are 14 days from participation to marks
submission, 7 days from submission to department receipt, and 14 days from
department receipt to publication. The simulation can advance its clock to
exercise overdue detection without waiting in real time. Advancing years in the
student portal does not remove unresolved historical records.

The tracking processor rejects out-of-order events and events for fixture
records. The general controls operate on generated simulation records; the
prepared presenter scenario uses the same event API and processing logic.

## 7. Student portal operation

1. Open **Student portal** to see the sample profile, totals, and four academic
   year cards.
2. Open a year to review its registered units, then open a unit or assessment
   for record details and tracking history.
3. Choose **Review unresolved marks** to see missing or delayed records,
   including historical ones.
4. On an unresolved record, **Report This Missing Mark** creates a reference
   in the current browser's local storage. This is a demonstration action only:
   it is not sent to a university or added to an institutional case-management
   queue.
5. Open **Notifications** to review fictional status updates for the sample
   student.

Student assessment records are read-only in this prototype. The student portal
does not submit or change marks.

## 8. Institutional dashboard operation

The dashboard combines summary metrics, processing queues, department coverage,
assessment records, unresolved investigations, and incoming event activity.
Use the Department, Academic year, Semester, Unit, and Status filters to narrow
the assessment list. Department coverage cards can also select a department.
Choose **Inspect record** to open the record's event timeline. The event
activity filter separates processed, rejected, duplicate, and failed attempts.

The dashboard reads the same persisted tracking state as Simulation control;
it is not a separate administrative dataset. While open, its demo-state
snapshot refreshes automatically every five seconds.

## 9. Verification centre operation

The verification centre displays accepted event evidence and its submission
and verification status. Select an event to inspect its reference, pseudonymous
assessment reference, event type, timestamp, processing status, hashes, and
transaction reference when available.

- Use **Retry pending submissions** when pending or failed submissions are
  present. Retries reuse the original event reference.
- Use **Run disposable tamper test** on an eligible recorded event to check
  whether changes to a temporary copy of the chain are detected. The site
  reports whether the working ledger remained unchanged.

This is a local, single-instance SHA-256 hash chain, not a distributed
blockchain or Hyperledger Fabric deployment. Its evidence is privacy-minimized:
it records event metadata and references, not marks or source payloads. A
matching hash can indicate that recorded evidence has not changed; it cannot
prove that the original source event was truthful.

## 10. State, refresh, and reset behavior

- Simulated tracking events and ledger state are stored in the shared Neon
  Postgres database configured through the server-only `DATABASE_URL` setting.
  The state is stored as a versioned JSON row. Concurrent writes use version
  checks and retry rather than silently replacing newer state.
- The database is shared by all app instances configured with the same
  connection string. A reset therefore affects all visitors to that deployment.
- The institutional dashboard refreshes its tracking snapshot every five
  seconds. The Verification centre also refreshes verification state every
  five seconds.
- Missing-mark report references are separate from server tracking state and
  are stored in the user's browser local storage.
- Resetting or loading the prepared scenario clears prior simulation and
  ledger state in the shared database, so other visitors also see the reset.
- The integrity demonstration uses a disposable copy and should leave the
  working ledger unchanged.
- The app has no authentication or authorization. Anyone who can reach the
  deployed demo can change or reset the shared fictional state. Do not use it
  for real student records.

## 11. Troubleshooting

| Symptom | Operator action |
| --- | --- |
| Simulation state does not load | Refresh the page. If the saved state is unsupported or remains unavailable, use **Reset demonstration** to restore the initial supported state. |
| An event action is disabled | Confirm that a simulation assessment is selected and complete the preceding lifecycle step. Fixture records are read-only. |
| An event is rejected | Read the feedback message and the activity log. Check that events are being triggered in order and the selected student, unit, year, and assessment match. |
| A mark is not flagged missing or delayed | Confirm the required earlier event was processed, then advance the demo clock using the appropriate deadline scenario. |
| Ledger evidence is pending or unavailable | Tracking can continue independently. Retry eligible submissions in the Verification centre and distinguish processing status from ledger status. |
| A local missing-mark report is not saved | Check browser storage availability. The report action only stores a local demo reference. |
| The demo is in an unexpected state | Select **Reset demonstration** or **Load prepared scenario**. Both reset shared simulation state. |

## 12. Production considerations

Before any real institutional use, the prototype would need, at minimum,
institution-approved connectors, authentication and role-based authorization,
a shared transactional database, deployment-safe event processing, privacy and
retention policies, operational monitoring, and institution-specific security
controls. The local demo ledger must not be presented as a distributed
blockchain or as proof of source-data accuracy.
