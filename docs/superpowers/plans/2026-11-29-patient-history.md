# Patient Visit History Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Patients see all their approved visits on `/p`, grouped by doctor, and open any of them without re-entering digits.

**Architecture:** The patient session cookie holds a normalised phone number instead of a single link token. The patient pipeline checks that a link belongs to the session phone. A new history query and pipeline function feed a shadcn Accordion page.

**Tech Stack:** Next.js 16 App Router (JS), Drizzle (Postgres/PGlite), jose, shadcn/ui, Vitest.

## Global Constraints

- JavaScript only, Tailwind, shadcn/ui components only (no custom UI primitives), green theme.
- No duplicate logic; all UI text in `locales/*.json`.
- The 4-digit phone check and per-link lockout are unchanged.
- Only approved consultations are ever shown to a patient.
- No Claude attribution in commit messages.

---

### Task 1: Phone-based patient access (TDD)

**Files:**
- Create: `lib/domain/phone.js`
- Modify: `lib/http/errors.js`, `lib/auth/patient.js`, `lib/pipeline/patient.js`, `lib/db/queries.js`, `app/api/p/[token]/{route,verify/route,ask/route,diary/route}.js`
- Create: `app/api/p/history/route.js`
- Test: `tests/pipeline/patient.test.js`

**Interfaces:**
- `phoneKey(phone: string) => string`: the last 10 digits.
- `verifyRequired() => AppError('verify_required', 401)`.
- `startPatientSession(phone, secure)`, `requirePatientSession() => Promise<phone>`.
- `verifyPhone(token, digits) => Promise<phone>`.
- `portalView(token, phone)`, `askQuestion(token, phone, input)`, `addDiaryEntry(token, phone, input)`.
- `visitHistory(phone) => { patientName, language, doctors: [{ doctorName, visits: [{ token, visitedAt, diagnosis }] }] }`.
- `q.listApprovedVisitsByPhone(phone)`: rows `{ token, visitedAt, note, doctorId, doctorName, patientName, language }`, newest first.

- [ ] **Step 1: Write failing tests.**
  - Pass `PHONE = phoneKey(<diabetes patient phone>)` to every existing pipeline call.
  - Expect `verifyPhone` to resolve to `PHONE`.
  - Add a test that `portalView(TOKEN, phoneKey('9123456789'))` rejects with `verify_required`.
  - Add a history test (after Task 2's seed): doctors in order `['Dr. Asha Rao', 'Dr. Vikram Shah']`, Asha's tokens `[DEMO.patientLinkToken, 'demo-history-asha']`, and no draft tokens.
- [ ] **Step 2:** Run `npx vitest run tests/pipeline/patient.test.js`. Expect them to fail.
- [ ] **Step 3: Implement.**
  - `phoneKey`.
  - `verifyRequired` in `errors.js`.
  - The cookie payload becomes `{ kind: 'patient', phone }`.
  - `approvedContext(token, phone)` throws `verifyRequired()` when `phoneKey(patient.phone) !== phone`.
  - `visitHistory` groups rows by `doctorId` in first-seen (newest) order.
  - The query matches on `right(regexp_replace(phone, '[^0-9]', '', 'g'), 10)` where `approved_note is not null`.
  - Routes call `requirePatientSession()` and pass the phone through. `GET /api/p/history` returns `visitHistory(phone)`.
- [ ] **Step 4:** Run `npm test`. Expect all tests to pass.
- [ ] **Step 5:** Commit: `feat: patient session covers every visit for the verified phone`.

### Task 2: Demo history seed

**Files:** `seed/demo-data.js`, `lib/db/seed.js`, `README.md`

- [ ] **Step 1:** Add to `DEMO`:
  - a `secondDoctor` (Dr. Vikram Shah, `doctor2@demo.voiceopd` / `demo1234`)
  - `pastVisits`: Asha, 30 days ago, token `demo-history-asha`, new diabetes diagnosis; Vikram, 75 days ago, token `demo-history-vikram`, allergic rhinitis
- [ ] **Step 2:** In `seed.js`, add one `insertApprovedVisit(db, { doctorId, patient, note, transcript, linkToken, createdAt })` helper. Use it for the existing approved visit and for the past visits. Vikram gets his own Sunita Devi patient row with the same phone.
- [ ] **Step 3:** Update the README demo section with the second doctor and `/p`.
- [ ] **Step 4:** Run `npm test` (the history test from Task 1 now passes). Commit: `feat: demo visits across two doctors`.

### Task 3: History page UI

**Files:**
- Create: `components/ui/accordion.jsx` (shadcn add), `components/patient/PatientShell.js`, `components/patient/PatientHistory.js`, `app/p/page.js`
- Modify: `components/patient/PatientPortal.js`, `locales/en.json`, `locales/hi.json`, `scripts/smoke.mjs`

- [ ] **Step 1:** Run `npx shadcn@latest add accordion < /dev/null`, then fix any `from "cn"` import to `@/lib/utils`.
- [ ] **Step 2:** Move `Shell` from `PatientPortal` into `PatientShell` (with an optional `action` slot on the right of the header). `PatientPortal` uses it, with a "My visits" outline button linking to `/p`.
- [ ] **Step 3:** Build `PatientHistory`:
  - It fetches `/api/p/history`.
  - On 401 it shows the "open a link" card; otherwise a Card with an Accordion (`type="multiple"`, first doctor open).
  - Each trigger shows the doctor name and a Badge with the count. Each row is a `Link` to `/p/<token>` showing date and time (en-IN) plus diagnosis.
- [ ] **Step 4:** Add locale keys `patient.myVisits`, `patient.myVisitsHint`, `patient.noVisits` and `patient.openLinkFirst` (en and hi).
- [ ] **Step 5:** Smoke-test: after verify, `GET /api/p/history` includes the new token.
- [ ] **Step 6:** Run `npm run lint && npm test && npm run build`, the smoke test and screenshots at 390 px and 1280 px. Commit: `feat: My visits page for patients`.
