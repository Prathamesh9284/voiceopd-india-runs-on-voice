# Dashboards, metrics, follow-ups & homepage — design

Date: 29 Nov 2026 · Hackathon: India Runs on Voice (Healthcare track)

## 1. Goal

Add judge-impressing, genuinely useful surfaces to VoiceOPD without faking data or
breaking safety rules:

1. **Real metrics/charts** on the doctor dashboard and patient portal.
2. **Upcoming follow-ups** on the doctor dashboard (and a status badge on patient detail).
3. A **public marketing homepage** at `/` with a "Get started" path into the app.
4. Three extra features: **global patient search**, **follow-up status badges**, and a
   **dashboard date-range toggle**.

Every metric is computed from data the app already stores. No faked numbers, no fake
progress, no new backend concepts beyond read-only aggregation.

## 2. Principles & constraints

- **Honest metrics only.** Sources: `consultations`, `alerts`, `questions`,
  `diary_entries`, `explanations`, `patients`, `approvedNote.followUpDate`.
- **No schema change.** `followUpDate` already lives in the approved note JSON; nothing
  read it until now.
- **shadcn + Recharts** for charts (the standard shadcn chart stack). One new dependency,
  `recharts`, plus the shadcn `chart` primitive, themed to the teal/amber/mint tokens.
- Routes stay thin (validate → query → respond); aggregation lives in the data layer.
- Safety untouched: metrics are read-only; the homepage is public by design and shows no
  patient data; search is scoped to the signed-in doctor.

## 3. Data layer — `lib/db/metrics.js` (new)

A separate module from `lib/db/queries.js` (already large). It holds read-only aggregation
queries, a different shape and lifecycle from the row-level CRUD in `queries.js`.

- `doctorMetrics(doctorId, days)` → one batched read returning:
  - `totals`: `{ patients, consultationsThisWeek, pendingReviews, openAlerts }`
  - `consultationsSeries`: `[{ date, count }]` for the last `days` days (zero-filled)
  - `noteStatus`: `{ draft, approved, sent }`
  - `languageMix`: `[{ code, name, count }]` (from patients, newest first, top ~6)
  - `questionOutcomes`: `{ answered, saved, warning }`
- `upcomingFollowUps(doctorId)` → approved consultations with a `followUpDate`, each
  `{ consultationId, patientId, patientName, followUpDate, status }` where status is
  `overdue | today | upcoming`; overdue and today first, then soonest upcoming. Includes
  overdue so the doctor never misses one.
- `patientMetrics(patientId)` → `{ diaryDates: [date], diaryCount, questionCount,
  daysSinceVisit, nextFollowUp: { date, status } | null }`.

**Follow-up status rule (pure, tested):** `followUpStatus(followUpDate, today)` →
`null` if `followUpDate` is empty/missing (the field is an optional `<input type="date">`,
so empty string is common), else `overdue` if date < today, `today` if equal, `upcoming`
if future. Lives in `lib/domain/followup.js` so it is unit-testable without a DB. Dates
are `YYYY-MM-DD` strings (what `<input type="date">` stores), compared lexically — valid
because ISO date strings sort chronologically.

## 4. Doctor dashboard (layout A)

Four calm bands inside the existing `(doctor)/dashboard` page:

1. **Headline tiles** (reusable `StatTile`): Total patients · Consultations this week ·
   Pending reviews · Open alerts (amber variant).
2. **Two charts:** `ConsultationsChart` (area, the series) + `NoteStatusChart` (donut).
3. **Two compact charts:** `LanguageMixChart` (horizontal bars) + `QuestionsChart`
   (answered vs saved vs warning bars).
4. **Work cards:** existing Pending reviews + Patient alerts, plus a new **Upcoming
   follow-ups** card (name · date · status badge; empty state "No follow-ups scheduled").

**Date-range toggle:** a segmented `Last 7 / 14 / 30 days` control above the charts.
Default 14. Changing it refetches via `GET /api/metrics?days=N` (zod-validated to
`7 | 14 | 30`) and shows chart skeletons while loading. The initial render is server-side
with the default range, so the page is useful with JS disabled / before hydration.

## 5. Patient portal metrics

Two modules, kept simple for elderly users, Devanagari-safe, large text:

- **Next follow-up card** — prominent teal card: "Your next visit: in N days (D MMM)" or
  "No follow-up scheduled". From `patientMetrics.nextFollowUp`.
- **Recovery check-ins** — three `StatTile`s (diary entries · questions asked · days since
  visit) with a 14-dot streak strip (filled = a day with a diary entry) inside the card.
  Framed as gentle activity, never a medical/clinical claim.

`portalView` gains a `metrics` field from `patientMetrics`. No change to the safety
boundary (still approved-only).

## 6. Homepage (direction A) — public `/`

- New public landing page (Server Component, no auth) at `/`:
  centered serif hero + animated waveform, headline "From the doctor's voice to the
  patient's understanding", **Get started** → `/login`, **See how it works** → scrolls.
  Sections: 4-step how-it-works → features → safety story → languages → final CTA. Top nav
  with a Sign in link. `prefers-reduced-motion` respected (waveform freezes).
- **Routing change:** today `/` redirects to `/dashboard`. New behavior: `/` renders the
  public homepage. A signed-in doctor hitting `/` is redirected to `/dashboard` (auth
  check in the page); everyone else sees the homepage. The authed dashboard stays at
  `(doctor)/dashboard`. No patient data on the homepage.
- Reuses the waveform motif/components where sensible; marketing copy is new and written
  for patients + clinics + judges, not lifted from app strings.

## 7. Global patient search (extra #1)

- `GET /api/patients/search?q=` → doctor-scoped `searchPatients(doctorId, q)` in
  `queries.js` (name/phone ILIKE, limit ~8). Thin route.
- A search control in `SiteHeader` (shadcn command/popover or input + results list),
  debounced, keyboard-accessible; selecting a result navigates to `/patients/[id]`.

## 8. Follow-up badge on patient detail (extra #2)

On `(doctor)/patients/[id]`, show the patient's next follow-up with a status badge
(`overdue` red · `today` amber · `upcoming` teal) near the next-visit panel, from
`patientMetrics.nextFollowUp`. Reuses `followUpStatus` + a shared badge mapping.

## 9. Demo seed enrichment

So charts tell a story in the demo, enrich the seed (still only into an empty DB):
consultations spread across ~14 days with varied `status`, a few patient languages, some
answered/saved questions, diary entries on several days, and a couple of `followUpDate`s
(one upcoming, one today, one overdue). Keep the existing demo accounts/links stable so
existing tests and the smoke test still pass.

## 10. Components (new, reusable — no duplication)

- `lib/db/metrics.js`, `lib/domain/followup.js` (pure status helper)
- `components/ui/chart.jsx` (shadcn chart primitive)
- `components/StatTile.js` (shared by doctor + patient)
- `components/doctor/metrics/`: `ConsultationsChart.js`, `NoteStatusChart.js`,
  `LanguageMixChart.js`, `QuestionsChart.js`, `MetricsSection.js` (owns the range toggle +
  fetch), `UpcomingFollowUps.js`
- `components/doctor/PatientSearch.js`
- `components/patient/PatientMetrics.js`
- `app/page.js` becomes the homepage; homepage sections as small components under
  `components/home/`.
- New routes: `app/api/metrics/route.js`, `app/api/patients/search/route.js`.

## 11. Testing & verification

- Unit: `followUpStatus` (overdue/today/upcoming, boundary = today); `doctorMetrics` shape
  + zero-filled series length; `upcomingFollowUps` ordering and status; `patientMetrics`
  counts. Existing safety + pipeline tests stay green.
- Before done: `npm test`, `npm run lint`, `npm run build`; drive dashboard (range toggle,
  follow-ups, search), homepage, and patient portal; check console for hydration/React
  warnings.
- Honest limitation to note: charts need real keys only for *content*; the numbers render
  from the DB in any mode. Patient language mix is richer with a real ElevenLabs key but
  works in English-only mode too.

## 12. Out of scope

Printable patient summary (deferred), any schema change, new auth, real-time/websocket
updates, exporting metrics.
