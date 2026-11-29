# Dashboards, Metrics, Follow-ups & Homepage — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add honest metrics/charts to the doctor dashboard and patient portal, an "upcoming follow-ups" list, a public marketing homepage at `/`, plus global patient search, follow-up status badges, and a dashboard date-range toggle — all from existing data, no schema change.

**Architecture:** A new read-only aggregation module (`lib/db/metrics.js`) and a pure status helper (`lib/domain/followup.js`) feed thin API routes and server components. Charts use the shadcn chart primitive over Recharts, themed to existing tokens. The homepage replaces the `/`→`/dashboard` redirect; signed-in doctors are still bounced to the dashboard.

**Tech Stack:** Next.js 16 App Router (JS), React 19, Tailwind v4, shadcn/ui, Recharts, Drizzle ORM, Zod, Vitest.

**Conventions (hold throughout):** Reuse existing queries/pipeline/i18n/HTTP helpers. Routes stay thin. One `StatTile`, one `followUpStatus`. Comments match behavior. No safety bypass. Run `npm run lint` before each commit; fix warnings you introduce.

**Baseline check before starting:** `npm test` and `npm run lint`. Expected: pass / clean. Record any pre-existing failures.

---

## Phase 1 — Pure follow-up status helper (TDD)

### Task 1: `followUpStatus` helper

**Files:**
- Create: `lib/domain/followup.js`
- Test: `tests/domain/followup.test.js`

- [ ] **Step 1: Write the failing test.**

```js
import { describe, expect, it } from 'vitest';
import { followUpStatus } from '@/lib/domain/followup';

const TODAY = '2026-11-29';

describe('followUpStatus', () => {
  it('returns null for empty or missing dates', () => {
    expect(followUpStatus('', TODAY)).toBeNull();
    expect(followUpStatus(null, TODAY)).toBeNull();
    expect(followUpStatus(undefined, TODAY)).toBeNull();
  });
  it('flags past dates as overdue', () => {
    expect(followUpStatus('2026-11-28', TODAY)).toBe('overdue');
  });
  it('flags the same day as today', () => {
    expect(followUpStatus('2026-11-29', TODAY)).toBe('today');
  });
  it('flags future dates as upcoming', () => {
    expect(followUpStatus('2026-12-02', TODAY)).toBe('upcoming');
  });
});
```

- [ ] **Step 2: Run to verify it fails.** `npm test -- followup`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement.**

```js
// Pure follow-up classification. Dates are YYYY-MM-DD strings (what <input type="date">
// stores), compared lexically — valid because ISO date strings sort chronologically.
// `today` defaults to the local date so callers can omit it; pass it in tests.
export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function followUpStatus(date, today = todayIso()) {
  if (!date) return null;
  if (date < today) return 'overdue';
  if (date === today) return 'today';
  return 'upcoming';
}
```

- [ ] **Step 4: Run to verify it passes.** `npm test -- followup`. Expected: PASS (4).

- [ ] **Step 5: Commit.**

```bash
git add lib/domain/followup.js tests/domain/followup.test.js
git commit -m "feat(followup): pure follow-up status helper with tests"
```

---

## Phase 2 — Metrics data layer (TDD)

### Task 2: `doctorMetrics` + `upcomingFollowUps` + `patientMetrics`

**Files:**
- Create: `lib/db/metrics.js`
- Test: `tests/db/metrics.test.js`

- [ ] **Step 1: Read `lib/db/queries.js` lines 1-5 and 160-200** to match the drizzle import style and the `getDb`/`doctorsPatientIds` patterns. The shared test DB is seeded in `tests/setup.js`; get the doctor via `q.findDoctorByEmail(DEMO.doctor.email)` (see `tests/pipeline/patient.test.js`).

- [ ] **Step 2: Write the failing test.**

```js
import { describe, expect, it } from 'vitest';
import * as q from '@/lib/db/queries';
import { doctorMetrics, upcomingFollowUps, patientMetrics } from '@/lib/db/metrics';
import { DEMO } from '@/seed/demo-data';

describe('metrics', () => {
  it('doctorMetrics returns totals, a zero-filled series and breakdowns', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const m = await doctorMetrics(doctor.id, 14);
    expect(m.totals).toMatchObject({ patients: expect.any(Number), pendingReviews: expect.any(Number), openAlerts: expect.any(Number) });
    expect(m.consultationsSeries).toHaveLength(14);
    expect(m.consultationsSeries.every((d) => typeof d.date === 'string' && typeof d.count === 'number')).toBe(true);
    expect(m.noteStatus).toMatchObject({ draft: expect.any(Number), approved: expect.any(Number), sent: expect.any(Number) });
    expect(Array.isArray(m.languageMix)).toBe(true);
    expect(m.questionOutcomes).toMatchObject({ answered: expect.any(Number), saved: expect.any(Number) });
  });

  it('upcomingFollowUps returns rows with a status, soonest/overdue first', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const rows = await upcomingFollowUps(doctor.id);
    expect(Array.isArray(rows)).toBe(true);
    for (const r of rows) {
      expect(r).toMatchObject({ patientName: expect.any(String), followUpDate: expect.any(String) });
      expect(['overdue', 'today', 'upcoming']).toContain(r.status);
    }
  });

  it('patientMetrics returns counts and next follow-up', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const [patient] = await q.listPatients(doctor.id);
    const m = await patientMetrics(patient.id);
    expect(m).toMatchObject({ diaryCount: expect.any(Number), questionCount: expect.any(Number) });
    expect(Array.isArray(m.diaryDates)).toBe(true);
  });
});
```

- [ ] **Step 3: Run to verify it fails.** `npm test -- metrics`. Expected: FAIL (module not found).

- [ ] **Step 4: Implement `lib/db/metrics.js`.**

```js
import { and, desc, eq, gte, inArray, isNull, sql } from 'drizzle-orm';
import { getDb } from './client';
import { alerts, consultations, diaryEntries, patients, questions } from './schema';
import { followUpStatus, todayIso } from '@/lib/domain/followup';
import { languageNameMap } from '@/lib/providers/capabilities';

const isoDaysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

// A zero-filled [{ date, count }] series of length `days`, oldest first.
function zeroFilledSeries(rows, days) {
  const counts = new Map(rows.map((r) => [r.date, Number(r.count)]));
  return Array.from({ length: days }, (_, i) => {
    const date = isoDaysAgo(days - 1 - i);
    return { date, count: counts.get(date) ?? 0 };
  });
}

// One batched read for the doctor dashboard charts + headline tiles.
export async function doctorMetrics(doctorId, days = 14) {
  const db = await getDb();
  const since = isoDaysAgo(days - 1);
  const [rows, statusRows, langRows, qRows, totalsRow, weekRow, pendingRow, alertRow] = await Promise.all([
    db
      .select({ date: sql`to_char(${consultations.createdAt}, 'YYYY-MM-DD')`, count: sql`count(*)` })
      .from(consultations)
      .where(and(eq(consultations.doctorId, doctorId), gte(sql`to_char(${consultations.createdAt}, 'YYYY-MM-DD')`, since)))
      .groupBy(sql`to_char(${consultations.createdAt}, 'YYYY-MM-DD')`),
    db.select({ status: consultations.status, count: sql`count(*)` }).from(consultations).where(eq(consultations.doctorId, doctorId)).groupBy(consultations.status),
    db.select({ code: patients.language, count: sql`count(*)` }).from(patients).where(eq(patients.doctorId, doctorId)).groupBy(patients.language),
    db
      .select({ outcome: questions.outcome, count: sql`count(*)` })
      .from(questions)
      .innerJoin(patients, eq(questions.patientId, patients.id))
      .where(eq(patients.doctorId, doctorId))
      .groupBy(questions.outcome),
    db.select({ count: sql`count(*)` }).from(patients).where(eq(patients.doctorId, doctorId)),
    db.select({ count: sql`count(*)` }).from(consultations).where(and(eq(consultations.doctorId, doctorId), gte(sql`to_char(${consultations.createdAt}, 'YYYY-MM-DD')`, isoDaysAgo(6)))),
    db.select({ count: sql`count(*)` }).from(consultations).where(and(eq(consultations.doctorId, doctorId), eq(consultations.status, 'draft'))),
    db.select({ count: sql`count(*)` }).from(alerts).innerJoin(patients, eq(alerts.patientId, patients.id)).where(and(eq(patients.doctorId, doctorId), isNull(alerts.acknowledgedAt))),
  ]);

  const statusOf = (s) => Number(statusRows.find((r) => r.status === s)?.count ?? 0);
  const outcomeOf = (o) => Number(qRows.find((r) => r.outcome === o)?.count ?? 0);
  const names = await languageNameMap();

  return {
    totals: {
      patients: Number(totalsRow[0]?.count ?? 0),
      consultationsThisWeek: Number(weekRow[0]?.count ?? 0),
      pendingReviews: Number(pendingRow[0]?.count ?? 0),
      openAlerts: Number(alertRow[0]?.count ?? 0),
    },
    consultationsSeries: zeroFilledSeries(rows, days),
    noteStatus: { draft: statusOf('draft'), approved: statusOf('approved'), sent: statusOf('sent') },
    languageMix: langRows
      .map((r) => ({ code: r.code, name: names[r.code] ?? r.code, count: Number(r.count) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    questionOutcomes: { answered: outcomeOf('answered'), saved: outcomeOf('saved'), warning: outcomeOf('warning') },
  };
}

const STATUS_ORDER = { overdue: 0, today: 1, upcoming: 2 };

// Approved consultations with a follow-up date, overdue/today first then soonest upcoming.
export async function upcomingFollowUps(doctorId) {
  const db = await getDb();
  const rows = await db
    .select({ consultationId: consultations.id, patientId: consultations.patientId, patientName: patients.name, note: consultations.approvedNote })
    .from(consultations)
    .innerJoin(patients, eq(consultations.patientId, patients.id))
    .where(and(eq(consultations.doctorId, doctorId), sql`${consultations.approvedNote} is not null`));

  const today = todayIso();
  return rows
    .map((r) => ({ ...r, followUpDate: r.note?.followUpDate || '', status: followUpStatus(r.note?.followUpDate || '', today) }))
    .filter((r) => r.status)
    .map(({ note, ...rest }) => rest)
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.followUpDate.localeCompare(b.followUpDate));
}

// Patient-side activity for the portal (read-only, no clinical claims).
export async function patientMetrics(patientId) {
  const db = await getDb();
  const [diaryRows, qCountRow, lastVisitRow] = await Promise.all([
    db.select({ date: sql`to_char(${diaryEntries.createdAt}, 'YYYY-MM-DD')` }).from(diaryEntries).where(eq(diaryEntries.patientId, patientId)).orderBy(desc(diaryEntries.createdAt)),
    db.select({ count: sql`count(*)` }).from(questions).where(eq(questions.patientId, patientId)),
    db
      .select({ note: consultations.approvedNote, approvedAt: consultations.approvedAt })
      .from(consultations)
      .where(and(eq(consultations.patientId, patientId), sql`${consultations.approvedNote} is not null`))
      .orderBy(desc(consultations.approvedAt))
      .limit(1),
  ]);

  const last = lastVisitRow[0];
  const nextDate = last?.note?.followUpDate || '';
  const daysSinceVisit = last?.approvedAt ? Math.floor((Date.now() - new Date(last.approvedAt).getTime()) / 86400000) : null;
  return {
    diaryDates: diaryRows.map((r) => r.date),
    diaryCount: diaryRows.length,
    questionCount: Number(qCountRow[0]?.count ?? 0),
    daysSinceVisit,
    nextFollowUp: nextDate ? { date: nextDate, status: followUpStatus(nextDate) } : null,
  };
}
```

- [ ] **Step 5: Run to verify it passes.** `npm test -- metrics`. Expected: PASS (3). If the `to_char` SQL differs on PGlite, check `listApprovedVisitsByPhone` in queries.js (it already uses `regexp_replace`/`right` on PGlite) and adjust; PGlite supports `to_char`.

- [ ] **Step 6: Commit.**

```bash
git add lib/db/metrics.js tests/db/metrics.test.js
git commit -m "feat(metrics): doctor + patient aggregation queries with tests"
```

---

## Phase 3 — Demo seed enrichment

### Task 3: richer demo history + an overdue follow-up

**Files:**
- Modify: `seed/demo-data.js`
- Reference: `lib/db/seed.js` (how the seed inserts; don't change its empty-DB guard)

- [ ] **Step 1: Read `seed/demo-data.js` and `lib/db/seed.js` fully** to see how `pastVisits()`, `diary`, and consultations are inserted, and how `inDays` works (`inDays(-N)` = overdue).

- [ ] **Step 2: Add an overdue follow-up and spread consultation dates.** In `seed/demo-data.js`, add one approved past visit whose note `followUpDate` is `inDays(-2)` (overdue), and ensure `pastVisits()` entries use `visitedAt` spread across the last ~14 days (e.g. `inDays(-1)`, `-3`, `-6`, `-10`, `-13`). Keep `DEMO.patientLinkToken`, demo accounts, and digits unchanged. Add a couple more diary entries on distinct recent days to make the streak visible. Do not alter existing exported field names.

- [ ] **Step 3: Verify seed still loads + tests pass.** Run `npm test`. Expected: all pass (existing tests rely on stable tokens/first-patient; keep them intact — if a test breaks, you changed a stable value, revert that part).

- [ ] **Step 4: Commit.**

```bash
git add seed/demo-data.js
git commit -m "feat(seed): richer demo history, languages and an overdue follow-up for charts"
```

---

## Phase 4 — shadcn chart primitive + StatTile

### Task 4: install Recharts + chart primitive

**Files:**
- Modify: `package.json` (via npm)
- Create: `components/ui/chart.jsx`

- [ ] **Step 1: Install Recharts.** Run: `npm install recharts@2.15.0`. Expected: added to dependencies. (Pinned; any 2.x ≥ 2 weeks old is fine.)

- [ ] **Step 2: Add the shadcn chart primitive.** Create `components/ui/chart.jsx` with the standard shadcn chart implementation (ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend) adapted to this repo's style (JS not TS, `cn` from `@/lib/utils`, `radix-ui` conventions). Use the official shadcn `chart.jsx` source; it renders CSS variables `--color-<key>` from a `config` map onto a wrapper so Recharts series can reference `var(--color-key)`. Keep it a client component (`'use client'`).

- [ ] **Step 3: Verify it compiles.** Run `npm run build`. Expected: compiles (chart primitive unused yet is fine). Fix any import error.

- [ ] **Step 4: Commit.**

```bash
git add package.json package-lock.json components/ui/chart.jsx
git commit -m "feat(ui): Recharts + shadcn chart primitive"
```

### Task 5: `StatTile` shared component

**Files:**
- Create: `components/StatTile.js`

- [ ] **Step 1: Implement.**

```js
import { Card, CardContent } from '@/components/ui/card';

// One headline number + label. `variant="warning"` tints the number amber.
export default function StatTile({ value, label, variant }) {
  return (
    <Card className="py-4">
      <CardContent className="px-4">
        <p className={`text-2xl font-semibold leading-none ${variant === 'warning' ? 'text-[color:var(--warning)]' : 'text-foreground'}`}>{value}</p>
        <p className="mt-1.5 text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Lint.** `npx eslint components/StatTile.js`. Expected: clean.

- [ ] **Step 3: Commit.**

```bash
git add components/StatTile.js
git commit -m "feat(ui): shared StatTile component"
```

---

## Phase 5 — Doctor dashboard metrics UI

### Task 6: chart components

**Files:**
- Create: `components/doctor/metrics/ConsultationsChart.js`, `NoteStatusChart.js`, `LanguageMixChart.js`, `QuestionsChart.js`

- [ ] **Step 1: Implement the four charts** as client components using `components/ui/chart.jsx` + Recharts. Each takes its slice of `doctorMetrics` as a prop. Theme via the chart `config` map using token colors: primary `var(--primary)` (teal), warning `var(--warning)` (amber), accent `var(--accent)` (mint). Examples:
  - `ConsultationsChart({ series })` → Recharts `AreaChart` of `series` ([{date,count}]), teal fill, x-axis short dates, small height (~180px), `ChartTooltip`.
  - `NoteStatusChart({ status })` → `PieChart` donut of draft/approved/sent (amber/teal/mint), centered legend.
  - `LanguageMixChart({ mix })` → horizontal `BarChart` of `[{name,count}]`, teal bars.
  - `QuestionsChart({ outcomes })` → `BarChart` of answered/saved/warning (teal/amber/red).
  Each renders a muted "No data yet" line when its input is empty/all-zero.

- [ ] **Step 2: Lint.** `npx eslint components/doctor/metrics/`. Expected: clean.

- [ ] **Step 3: Commit.**

```bash
git add components/doctor/metrics/
git commit -m "feat(dashboard): consultation, status, language and question charts"
```

### Task 7: metrics API route + MetricsSection (range toggle)

**Files:**
- Create: `app/api/metrics/route.js`, `components/doctor/metrics/MetricsSection.js`
- Modify: `lib/schemas/index.js` (add `metricsQuerySchema`)

- [ ] **Step 1: Add the schema.** In `lib/schemas/index.js`:

```js
export const metricsRangeSchema = z.object({ days: z.coerce.number().refine((n) => [7, 14, 30].includes(n), 'days must be 7, 14 or 30') });
```

- [ ] **Step 2: Add the route** `app/api/metrics/route.js` (thin; doctor-scoped; mirrors existing GET routes):

```js
import { requireDoctorApi } from '@/lib/auth/doctor';
import { doctorMetrics } from '@/lib/db/metrics';
import { handle, ok } from '@/lib/http/respond';
import { metricsRangeSchema } from '@/lib/schemas';

export const GET = handle(async (req) => {
  const doctorId = await requireDoctorApi();
  const { searchParams } = new URL(req.url);
  const { days } = metricsRangeSchema.parse({ days: searchParams.get('days') ?? '14' });
  return ok(await doctorMetrics(doctorId, days));
});
```

(Confirm `handle`/`ok` signatures match other GET routes like `app/api/status/route.js`.)

- [ ] **Step 3: Build `MetricsSection.js`** (`'use client'`): receives `initial` metrics + `initialDays`, renders the segmented `7 / 14 / 30` toggle (shadcn Button group), the four charts (Task 6) and the stat tiles. On toggle change, `GET /api/metrics?days=N` via the `api` client, show chart `Skeleton`s while loading, keep the last data on error with a toast. The tiles come from `metrics.totals`.

- [ ] **Step 4: Lint + build.** `npx eslint` the new files; `npm run build`. Expected: clean/compiles.

- [ ] **Step 5: Commit.**

```bash
git add app/api/metrics/route.js components/doctor/metrics/MetricsSection.js lib/schemas/index.js
git commit -m "feat(dashboard): metrics API route and range-toggle section"
```

### Task 8: UpcomingFollowUps card + follow-up badge mapping

**Files:**
- Create: `components/doctor/UpcomingFollowUps.js`, `lib/domain/followupBadge.js`
- Modify: `locales/en.json`

- [ ] **Step 1: Shared badge mapping** `lib/domain/followupBadge.js` (so dashboard + patient detail agree):

```js
// Maps a follow-up status to a badge style + i18n key. Shared by the dashboard list and
// the patient-detail badge so the two never drift.
export const FOLLOWUP_BADGE = {
  overdue: { className: 'bg-destructive text-white', label: 'followup.overdue' },
  today: { className: 'bg-[color:var(--warning)] text-[color:var(--warning-foreground)]', label: 'followup.today' },
  upcoming: { className: 'bg-secondary text-secondary-foreground', label: 'followup.upcoming' },
};
```

- [ ] **Step 2: Add locale strings** to `locales/en.json`:

```json
  "followup.overdue": "Overdue",
  "followup.today": "Today",
  "followup.upcoming": "Upcoming",
  "dashboard.followUps": "Upcoming follow-ups",
  "dashboard.noFollowUps": "No follow-ups scheduled.",
  "dashboard.range7": "7 days",
  "dashboard.range14": "14 days",
  "dashboard.range30": "30 days",
  "dashboard.metrics": "Overview"
```

- [ ] **Step 3: Build `UpcomingFollowUps.js`** (server component): takes `rows` (from `upcomingFollowUps`), renders a Card with each row → patient name (link to `/patients/[id]`), formatted date, and a Badge from `FOLLOWUP_BADGE[status]` with `t('en', label)`. Empty state uses `dashboard.noFollowUps`.

- [ ] **Step 4: Lint.** Expected: clean.

- [ ] **Step 5: Commit.**

```bash
git add components/doctor/UpcomingFollowUps.js lib/domain/followupBadge.js locales/en.json
git commit -m "feat(dashboard): upcoming follow-ups card with status badges"
```

### Task 9: wire the dashboard page

**Files:**
- Modify: `app/(doctor)/dashboard/page.js`

- [ ] **Step 1: Fetch metrics + follow-ups and render the bands.** In the dashboard page, add `doctorMetrics(doctorId, 14)` and `upcomingFollowUps(doctorId)` to the existing `Promise.all`. Render in band order: `MetricsSection` (tiles + range toggle + 4 charts) under the greeting, then the existing Pending reviews + Patient alerts cards, then `UpcomingFollowUps`. Keep the existing `dashboardSummary` for the work cards (or replace its totals with `metrics.totals` to avoid double queries — prefer reusing `metrics.totals` and drop the overlapping parts of `dashboardSummary`; if you drop fields, update `tests/db/dashboard.test.js`).

- [ ] **Step 2: Build + manual check.** `npm run build`; then `npm run dev`, log in (`doctor@demo.voiceopd` / `demo1234`), open `/dashboard`: tiles, charts, range toggle (7/14/30 refetch), follow-ups with badges. Stop server.

- [ ] **Step 3: Commit.**

```bash
git add "app/(doctor)/dashboard/page.js" lib/db/queries.js tests/db/dashboard.test.js
git commit -m "feat(dashboard): assemble metrics, charts and follow-ups"
```

---

## Phase 6 — Patient portal metrics

### Task 10: PatientMetrics component + portalView field

**Files:**
- Create: `components/patient/PatientMetrics.js`
- Modify: `lib/pipeline/patient.js` (add `metrics` to `portalView`), `components/patient/PatientPortal.js`, `locales/en.json`, `locales/hi.json`

- [ ] **Step 1: Add `metrics` to `portalView`.** In `lib/pipeline/patient.js`, import `patientMetrics` from `@/lib/db/metrics` and add `metrics: await patientMetrics(patient.id)` to the `portalView` return object.

- [ ] **Step 2: Build `PatientMetrics.js`** (presentational): a prominent teal "next follow-up" card ("Your next visit: in N days (D MMM)" computed from `nextFollowUp.date`, or `patient.noFollowUp` when null), and a check-ins card with three `StatTile`s (diary entries · questions · days since visit) plus a 14-dot streak strip (dot filled when that day is in `diaryDates`). Devanagari-safe (`font-deva` on localized labels). Uses locale strings.

- [ ] **Step 3: Add locale strings** (en + hi, patient-facing): `patient.nextVisit` ("Your next visit"), `patient.inDays` ("in {n} days"), `patient.noFollowUp` ("No follow-up scheduled"), `patient.checkIns` ("Your check-ins"), `patient.entries` ("Diary entries"), `patient.questionsAsked` ("Questions asked"), `patient.daysSinceVisit` ("Days since visit").

- [ ] **Step 4: Render it** in `PatientPortal.js` below the explanation card, before Ask. Pass `view.metrics`.

- [ ] **Step 5: Build + manual check.** Patient link + digits `3210`; verify the follow-up card + check-ins render. Stop server.

- [ ] **Step 6: Commit.**

```bash
git add components/patient/PatientMetrics.js lib/pipeline/patient.js components/patient/PatientPortal.js locales/en.json locales/hi.json
git commit -m "feat(patient): follow-up countdown and recovery check-ins"
```

---

## Phase 7 — Homepage

### Task 11: public homepage at `/`

**Files:**
- Modify: `app/page.js` (replace redirect with homepage), `lib/auth/doctor.js` (export an optional session check)
- Create: `components/home/HomeHero.js`, `components/home/HomeSteps.js`, `components/home/HomeFeatures.js`, `components/home/HomeSafety.js`, `components/home/HomeLanguages.js`, `components/home/HomeNav.js`

- [ ] **Step 1: Export a non-redirecting session check.** In `lib/auth/doctor.js`, add:

```js
// Returns the signed-in doctor id or null, without redirecting (for public pages).
export async function optionalDoctorId() {
  return currentDoctorId();
}
```

- [ ] **Step 2: Replace `app/page.js`** with the homepage (Server Component, no auth wrapper). If `optionalDoctorId()` is truthy, `redirect('/dashboard')`; otherwise render the homepage sections:

```js
import { redirect } from 'next/navigation';
import HomeNav from '@/components/home/HomeNav';
import HomeHero from '@/components/home/HomeHero';
import HomeSteps from '@/components/home/HomeSteps';
import HomeFeatures from '@/components/home/HomeFeatures';
import HomeSafety from '@/components/home/HomeSafety';
import HomeLanguages from '@/components/home/HomeLanguages';
import { optionalDoctorId } from '@/lib/auth/doctor';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  if (await optionalDoctorId()) redirect('/dashboard');
  return (
    <div className="min-h-dvh bg-background">
      <HomeNav />
      <main>
        <HomeHero />
        <HomeSteps />
        <HomeFeatures />
        <HomeSafety />
        <HomeLanguages />
      </main>
    </div>
  );
}
```

- [ ] **Step 3: Build the section components** per the approved "direction A" design:
  - `HomeNav`: logo lockup + "Sign in" (`/login`), sticky, teal.
  - `HomeHero`: centered serif headline "From the doctor's voice to the patient's understanding", subcopy, **Get started** (`/login`) + **See how it works** (anchor `#how`), and the waveform motif (reuse `VoiceWaveform` with `progress={null}` placeholder bars, or a static decorative strip; respect reduced motion). Written-for-patients-and-clinics copy, new (not app strings).
  - `HomeSteps` (`id="how"`): 4 steps Speak → Approve → Listen → Ask.
  - `HomeFeatures`: 3-4 feature cards (voice-first, any language, warning signs to clinic, no app install).
  - `HomeSafety`: the honest safety statement ("Nothing reaches a patient before the doctor approves it. VoiceOPD does not monitor emergencies; it tells patients to seek urgent care and alerts the clinic.").
  - `HomeLanguages`: a row of native-script language names (reuse the native-names idea) telling the multilingual story.
  Keep copy in the components (marketing copy, not i18n — doctor-facing English like the rest of the doctor UI). Mobile-first, 16px gutters, no horizontal scroll.

- [ ] **Step 4: Build + manual check.** `npm run build`; `npm run dev`; open `/` logged OUT → homepage; log in → `/` redirects to `/dashboard`. Check mobile width (375px). Stop server.

- [ ] **Step 5: Commit.**

```bash
git add app/page.js lib/auth/doctor.js components/home/
git commit -m "feat(home): public marketing homepage at / with get-started path"
```

---

## Phase 8 — Global patient search + follow-up badge on patient detail

### Task 12: patient search query + route + header UI

**Files:**
- Modify: `lib/db/queries.js` (add `searchPatients`), `components/doctor/SiteHeader.js`
- Create: `app/api/patients/search/route.js`, `components/doctor/PatientSearch.js`
- Test: `tests/db/patient-search.test.js`

- [ ] **Step 1: Write the failing test.**

```js
import { describe, expect, it } from 'vitest';
import * as q from '@/lib/db/queries';
import { DEMO } from '@/seed/demo-data';

describe('searchPatients', () => {
  it('finds a doctor\'s patient by partial name, scoped to that doctor', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const all = await q.listPatients(doctor.id);
    const name = all[0].name.split(' ')[0];
    const hits = await q.searchPatients(doctor.id, name.slice(0, 3));
    expect(hits.some((p) => p.id === all[0].id)).toBe(true);
  });
  it('returns nothing for a blank query', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    expect(await q.searchPatients(doctor.id, '  ')).toEqual([]);
  });
});
```

- [ ] **Step 2: Run to verify fail.** `npm test -- patient-search`. Expected: FAIL.

- [ ] **Step 3: Implement `searchPatients`** in `lib/db/queries.js`:

```js
// Doctor-scoped patient lookup by name or phone, for the header search. Blank -> [].
export async function searchPatients(doctorId, query) {
  const term = query.trim();
  if (!term) return [];
  const db = await getDb();
  return db
    .select({ id: patients.id, name: patients.name, phone: patients.phone })
    .from(patients)
    .where(and(eq(patients.doctorId, doctorId), sql`(${patients.name} ilike ${'%' + term + '%'} or ${patients.phone} ilike ${'%' + term + '%'})`))
    .orderBy(desc(patients.createdAt))
    .limit(8);
}
```

- [ ] **Step 4: Run to verify pass.** `npm test -- patient-search`. Expected: PASS.

- [ ] **Step 5: Add the route** `app/api/patients/search/route.js`:

```js
import { requireDoctorApi } from '@/lib/auth/doctor';
import { searchPatients } from '@/lib/db/queries';
import { handle, ok } from '@/lib/http/respond';

export const GET = handle(async (req) => {
  const doctorId = await requireDoctorApi();
  const q = new URL(req.url).searchParams.get('q') ?? '';
  return ok(await searchPatients(doctorId, q));
});
```

- [ ] **Step 6: Build `PatientSearch.js`** (`'use client'`): an input in the header; debounce (~250ms) → `GET /api/patients/search?q=`; show a results dropdown (name + phone); click/Enter navigates to `/patients/[id]` via `useRouter`. Keyboard accessible (Esc clears, arrow-free minimal is fine). Hidden on very small screens behind an icon if needed.

- [ ] **Step 7: Mount it in `SiteHeader.js`** between the nav and the avatar.

- [ ] **Step 8: Lint + build + manual check.** Search a seeded patient name → navigates. Stop server.

- [ ] **Step 9: Commit.**

```bash
git add lib/db/queries.js app/api/patients/search/route.js components/doctor/PatientSearch.js components/doctor/SiteHeader.js tests/db/patient-search.test.js
git commit -m "feat(doctor): global patient search in the header"
```

### Task 13: follow-up badge on patient detail

**Files:**
- Modify: `app/(doctor)/patients/[id]/page.js`

- [ ] **Step 1: Compute + show the badge.** In the patient detail page, call `patientMetrics(id)` (already imported from metrics) or reuse `nextVisitSummary`; derive `nextFollowUp` and, when present, render a Badge near the name/next-visit panel using `FOLLOWUP_BADGE[status]` + `t('en', label)` and the formatted date. When null, render nothing (or a muted "No follow-up set").

- [ ] **Step 2: Lint + build + manual check.** Open a patient with an upcoming follow-up → badge shows; one overdue → red. Stop server.

- [ ] **Step 3: Commit.**

```bash
git add "app/(doctor)/patients/[id]/page.js"
git commit -m "feat(doctor): follow-up status badge on patient detail"
```

---

## Phase 9 — Verification

### Task 14: full verification pass

- [ ] **Step 1: Tests.** `npm test`. Expected: all pass (new: followup, metrics, patient-search; existing stay green). Fix regressions you introduced.
- [ ] **Step 2: Lint.** `npm run lint`. Clean.
- [ ] **Step 3: Build.** `npm run build`. Success, no chart/font errors.
- [ ] **Step 4: Manual journeys** at 375 / 768 / desktop:
  - Homepage logged out → Get started → login → dashboard.
  - Dashboard: tiles, 4 charts, range toggle 7/14/30, follow-ups badges, header search.
  - Patient detail: follow-up badge.
  - Patient portal: follow-up card + check-ins + streak.
- [ ] **Step 5: Console check.** No hydration/React warnings.
- [ ] **Step 6: Commit any fixes.**

```bash
git add -A && git commit -m "chore: verification fixes for dashboards/metrics/homepage"
```

### Task 15: final report
- [ ] Summarize implemented features, files, reused backend, the one new dependency (recharts), no schema change, test/build results, and any limitation (charts sparse without the enriched seed; language mix richer with ElevenLabs key).

---

## Self-review notes (coverage vs spec)
- §3 data layer → Tasks 1, 2. §4 doctor dashboard (tiles/charts/range/follow-ups) → Tasks 4-9. §5 patient metrics → Task 10. §6 homepage → Task 11. §7 search → Task 12. §8 follow-up badge → Task 13. §9 seed → Task 3. §10 components → spread across tasks. §11 testing → Task 14.
- TDD on pure + data logic (Tasks 1, 2, 12). Charts/UI verified by build + manual (visual, not unit — correct altitude).
- No schema change; one new dep (recharts) justified in Task 4. Safety untouched (read-only metrics, public homepage has no patient data, search doctor-scoped).
