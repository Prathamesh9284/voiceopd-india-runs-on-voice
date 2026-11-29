# VoiceOPD Visual Redesign & Polish — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Elevate the existing, working VoiceOPD product into a polished, production-quality, voice-first healthcare app with a distinctive "warm clinical teal + waveform" identity, a doctor dashboard, a rich recorder, and patient-chosen explanation language — without rewriting backend or breaking any safety rule.

**Architecture:** Design-and-polish pass. Redefine shadcn design tokens and fonts globally; add one shared `VoiceWaveform` primitive used by both the recorder and the patient player; add a doctor dashboard page; add a thin patient-language endpoint that reuses the existing `explain` pipeline on approved notes only. All routes stay thin (validate → pipeline → respond); no schema change.

**Tech Stack:** Next.js 16 App Router (JS), React 19, Tailwind v4, shadcn/ui, Web Audio API, Drizzle ORM, Zod, Vitest.

**Conventions (hold throughout):** Reuse existing pipeline/queries/schemas/i18n/HTTP helpers. One `Recorder`, one `VoiceWaveform` — no duplicated voice UI. Comments must match real behavior. Never bypass consent/approval/warning-first. Run `npm run lint` before each commit; fix warnings you introduce.

**Baseline check before starting:** Run `npm test` and `npm run lint`. Expected: tests pass, lint clean. Record any pre-existing failures so they are not attributed to this work.

---

## Phase 1 — Design foundation

Goal: the whole app adopts the new identity in one coherent move, so nothing looks half-reskinned at any commit.

### Task 1: Redefine design tokens (palette)

**Files:**
- Modify: `app/globals.css:31-73` (the `:root` and `.dark` token blocks)

- [ ] **Step 1: Replace the `:root` token block** with the warm clinical teal palette. Keep every existing variable name (shadcn contract); change only values. Replace lines in `:root` (currently the "green theme") with:

```css
:root {
  --radius: 0.75rem;
  --background: oklch(0.985 0.006 95);        /* warm off-white #FAFAF7 */
  --foreground: oklch(0.27 0.03 175);          /* deep slate-teal ink */
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.27 0.03 175);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.27 0.03 175);
  --primary: oklch(0.56 0.09 182);             /* teal #0D7D6B */
  --primary-foreground: oklch(0.985 0.01 180);
  --secondary: oklch(0.95 0.03 175);           /* mint tint */
  --secondary-foreground: oklch(0.32 0.04 182);
  --muted: oklch(0.96 0.01 150);
  --muted-foreground: oklch(0.52 0.02 175);
  --accent: oklch(0.9 0.05 178);               /* mint surface */
  --accent-foreground: oklch(0.3 0.04 182);
  --destructive: oklch(0.58 0.2 20);           /* red #D64545 */
  --border: oklch(0.9 0.01 160);
  --input: oklch(0.9 0.01 160);
  --ring: oklch(0.56 0.09 182);
  --warning: oklch(0.75 0.13 70);              /* amber #E8A33D */
  --warning-foreground: oklch(0.3 0.05 60);
  --success: oklch(0.62 0.14 155);
}
```

- [ ] **Step 2: Replace the `.dark` block** keeping dark mode coherent with teal:

```css
.dark {
  --background: oklch(0.2 0.02 185);
  --foreground: oklch(0.96 0.01 180);
  --card: oklch(0.24 0.02 185);
  --card-foreground: oklch(0.96 0.01 180);
  --popover: oklch(0.24 0.02 185);
  --popover-foreground: oklch(0.96 0.01 180);
  --primary: oklch(0.7 0.11 180);
  --primary-foreground: oklch(0.2 0.03 185);
  --secondary: oklch(0.3 0.03 185);
  --secondary-foreground: oklch(0.96 0.01 180);
  --muted: oklch(0.3 0.02 185);
  --muted-foreground: oklch(0.72 0.02 180);
  --accent: oklch(0.34 0.04 183);
  --accent-foreground: oklch(0.96 0.01 180);
  --destructive: oklch(0.68 0.19 22);
  --border: oklch(1 0 0 / 12%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.7 0.11 180);
  --warning: oklch(0.78 0.13 72);
  --warning-foreground: oklch(0.22 0.04 60);
  --success: oklch(0.68 0.14 158);
}
```

- [ ] **Step 3: Expose `--warning` / `--success` as Tailwind colors** in the `@theme inline` block (`app/globals.css:6-29`). Add inside that block:

```css
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
  --color-success: var(--success);
```

- [ ] **Step 4: Verify the app renders.** Run: `npm run dev` then open http://localhost:3000/login. Expected: teal/warm palette, no console errors. Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add app/globals.css
git commit -m "feat(design): warm clinical teal palette tokens"
```

### Task 2: Typography — display serif + Devanagari

**Files:**
- Modify: `app/layout.js`

- [ ] **Step 1: Load the fonts** via `next/font/google`. Replace the font import/const block at the top of `app/layout.js`:

```js
import { Fraunces, Geist, Noto_Sans_Devanagari } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-display', display: 'swap', weight: ['400', '500', '600'] });
const devanagari = Noto_Sans_Devanagari({ subsets: ['devanagari'], variable: '--font-deva', display: 'swap' });
```

- [ ] **Step 2: Apply the font variables** on `<body>`. Replace the body className so all three variables are present and Geist is the default:

```js
      <body className={`${geist.variable} ${fraunces.variable} ${devanagari.variable} font-sans min-h-dvh bg-background text-foreground antialiased`}>
```

- [ ] **Step 3: Wire the font families into Tailwind** in `app/globals.css` `@theme inline` block. Add:

```css
  --font-sans: var(--font-sans), ui-sans-serif, system-ui, 'Noto Sans Devanagari', sans-serif;
  --font-display: var(--font-display), Georgia, serif;
  --font-deva: var(--font-deva), 'Noto Sans Devanagari', sans-serif;
```

- [ ] **Step 4: Add a `.font-display` utility usage convention.** No code; note for later tasks: page titles use `className="font-display"`. Devanagari text uses `className="font-deva"` (applied in Task 14 on patient localized text).

- [ ] **Step 5: Update `themeColor`** in the `viewport` export of `app/layout.js` to the teal primary:

```js
export const viewport = { themeColor: '#0D7D6B', width: 'device-width', initialScale: 1 };
```

- [ ] **Step 6: Verify.** Run `npm run dev`, open /login, confirm no font 404s in console, titles will pick up serif once applied. Stop server.

- [ ] **Step 7: Commit**

```bash
git add app/layout.js app/globals.css
git commit -m "feat(design): Fraunces display + Noto Sans Devanagari fonts"
```

---

## Phase 2 — Shared waveform primitive

Goal: one reusable voice-visual component, consumed by recorder and player. Build and unit-test the pure helper first (TDD), then the component.

### Task 3: Waveform bar-height helper (pure, tested)

**Files:**
- Create: `lib/domain/waveform.js`
- Test: `tests/domain/waveform.test.js`

- [ ] **Step 1: Write the failing test.**

```js
import { describe, expect, it } from 'vitest';
import { barsFromLevels, PLACEHOLDER_BARS } from '@/lib/domain/waveform';

describe('barsFromLevels', () => {
  it('returns the requested number of bars', () => {
    expect(barsFromLevels([0.1, 0.9, 0.5], 24)).toHaveLength(24);
  });
  it('clamps every bar to the 0.08..1 range', () => {
    const bars = barsFromLevels([0, 2, -1], 12);
    for (const h of bars) {
      expect(h).toBeGreaterThanOrEqual(0.08);
      expect(h).toBeLessThanOrEqual(1);
    }
  });
  it('falls back to flat placeholder bars when there are no levels', () => {
    expect(barsFromLevels([], 16)).toEqual(PLACEHOLDER_BARS(16));
  });
});
```

- [ ] **Step 2: Run to verify it fails.** Run: `npm test -- waveform`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement the helper.**

```js
// Pure helpers for the voice waveform visual. No DOM or audio here so they are testable.
export const PLACEHOLDER_BARS = (count) => Array.from({ length: count }, () => 0.14);

// Maps recent amplitude levels (0..1-ish) to `count` bar heights clamped to a visible range.
// Resamples by picking evenly spaced source levels so any input length maps to `count` bars.
export function barsFromLevels(levels, count) {
  if (!levels.length) return PLACEHOLDER_BARS(count);
  return Array.from({ length: count }, (_, i) => {
    const level = levels[Math.floor((i / count) * levels.length)] ?? 0;
    return Math.min(1, Math.max(0.08, level));
  });
}
```

- [ ] **Step 4: Run to verify it passes.** Run: `npm test -- waveform`. Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add lib/domain/waveform.js tests/domain/waveform.test.js
git commit -m "feat(waveform): pure bar-height helper with tests"
```

### Task 4: `VoiceWaveform` component (live + progress modes)

**Files:**
- Create: `components/VoiceWaveform.js`

- [ ] **Step 1: Implement the component.** It renders SVG bars. In `live` mode it reads a `MediaStream` via Web Audio `AnalyserNode` and animates; in `progress` mode it renders static bars with a teal fill up to `progress` (0..1). Respects `prefers-reduced-motion` (skips rAF animation, shows placeholder bars).

```js
'use client';

import { useEffect, useRef, useState } from 'react';
import { barsFromLevels, PLACEHOLDER_BARS } from '@/lib/domain/waveform';

const BAR_COUNT = 28;
const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// The signature voice motif. `stream` drives live bars while recording; `progress` fills
// bars left-to-right during playback. Pure height maths live in lib/domain/waveform.js.
export default function VoiceWaveform({ stream = null, progress = null, className = '' }) {
  const [bars, setBars] = useState(() => PLACEHOLDER_BARS(BAR_COUNT));

  useEffect(() => {
    if (!stream || reduceMotion()) return undefined;
    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    analyser.fftSize = 64;
    audio.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let raf;
    const tick = () => {
      analyser.getByteFrequencyData(data);
      setBars(barsFromLevels(Array.from(data, (v) => v / 255), BAR_COUNT));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      audio.close().catch(() => {});
    };
  }, [stream]);

  const filledUpTo = progress == null ? bars.length : Math.round(progress * bars.length);
  return (
    <svg className={`h-12 w-full ${className}`} viewBox={`0 0 ${bars.length * 4} 48`} preserveAspectRatio="none" aria-hidden="true">
      {bars.map((h, i) => (
        <rect
          key={i}
          x={i * 4 + 1}
          y={24 - (h * 44) / 2}
          width="2"
          height={h * 44}
          rx="1"
          className={i < filledUpTo ? 'fill-primary' : 'fill-primary/25'}
        />
      ))}
    </svg>
  );
}
```

- [ ] **Step 2: Verify it compiles.** Run `npm run lint`. Expected: no errors for the new file.

- [ ] **Step 3: Commit**

```bash
git add components/VoiceWaveform.js
git commit -m "feat(waveform): VoiceWaveform component with live and progress modes"
```

### Task 5: Enhance `Recorder` with waveform + duration

**Files:**
- Modify: `components/Recorder.js`

- [ ] **Step 1: Hold the live stream and elapsed time in state.** Add to the component state (near existing `useState` calls):

```js
  const [stream, setStream] = useState(null);
  const [seconds, setSeconds] = useState(0);
```

- [ ] **Step 2: Track the stream and a 1s timer while recording.** In `start()`, after `setRecording(true)`, set the stream; and in `media.onstop` clear it. Replace the stream handling so:
  - after `const stream = await navigator.mediaDevices.getUserMedia(...)` store it: `setStream(stream);`
  - in `media.onstop`, add `setStream(null); setSeconds(0);`
  Add an effect for the timer:

```js
  useEffect(() => {
    if (!recording) return undefined;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);
```

Add the imports: `import { useEffect, useRef, useState } from 'react';` and `import VoiceWaveform from '@/components/VoiceWaveform';`.

- [ ] **Step 3: Render the waveform + mm:ss while recording.** Replace the existing recording indicator block (the `{recording && (<p>…recording</p>)}`) with:

```js
      {recording && (
        <div className="space-y-2 rounded-lg border bg-card p-3">
          <VoiceWaveform stream={stream} />
          <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <span className="size-2 animate-pulse rounded-full bg-destructive" />
            {t(lang, 'consult.recording')} · {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
          </p>
        </div>
      )}
```

- [ ] **Step 4: Verify.** Run `npm run dev`, open a consult page, start recording: waveform animates, timer counts, stop still submits. Stop server.

- [ ] **Step 5: Commit**

```bash
git add components/Recorder.js
git commit -m "feat(recorder): live waveform and running duration"
```

### Task 6: Player waveform + states in `SpeakButton`

**Files:**
- Modify: `components/SpeakButton.js`

- [ ] **Step 1: Convert to a stateful player with progress + loading/error.** Replace the whole file:

```js
'use client';

import { Loader2, Volume2 } from 'lucide-react';
import { useRef, useState } from 'react';
import VoiceWaveform from '@/components/VoiceWaveform';
import { Button } from '@/components/ui/button';

// Plays stored audio when there is some; otherwise the phone reads the text aloud.
// Shows a waveform-progress visual while audio plays (the signature motif).
export default function SpeakButton({ url, text, lang, label, variant = 'outline', showWave = false }) {
  const [state, setState] = useState('idle'); // idle | loading | playing | error
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);

  function speak() {
    if (url) {
      const audio = new Audio(url);
      audioRef.current = audio;
      setState('loading');
      audio.ontimeupdate = () => audio.duration && setProgress(audio.currentTime / audio.duration);
      audio.onplaying = () => setState('playing');
      audio.onended = () => { setState('idle'); setProgress(0); };
      audio.onerror = () => setState('error');
      audio.play().catch(() => setState('error'));
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = `${lang}-IN`;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="space-y-2">
      <Button variant={variant} onClick={speak} disabled={state === 'loading'}>
        {state === 'loading' ? <Loader2 className="animate-spin" /> : <Volume2 />}
        {label}
      </Button>
      {showWave && url && <VoiceWaveform progress={state === 'playing' ? progress : 0} />}
      {state === 'error' && <p className="text-sm text-destructive">{text}</p>}
    </div>
  );
}
```

Note: on audio error we surface the written text (the honest fallback), not a stack trace.

- [ ] **Step 2: Verify** `npm run lint` passes for the file.

- [ ] **Step 3: Commit**

```bash
git add components/SpeakButton.js
git commit -m "feat(player): waveform progress and loading/error states"
```

---

## Phase 3 — Doctor dashboard

### Task 7: Dashboard query

**Files:**
- Modify: `lib/db/queries.js` (append one function)
- Test: `tests/db/dashboard.test.js`

- [ ] **Step 1: Write the failing test.** The suite seeds a shared PGlite DB in `tests/setup.js`; tests get the doctor via `q.findDoctorByEmail(DEMO.doctor.email)` (see `tests/pipeline/patient.test.js`). Create `tests/db/dashboard.test.js`:

```js
import { describe, expect, it } from 'vitest';
import * as q from '@/lib/db/queries';
import { dashboardSummary } from '@/lib/db/queries';
import { DEMO } from '@/seed/demo-data';

describe('dashboardSummary', () => {
  it('returns pending reviews, open alerts and recent patients for the doctor', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const summary = await dashboardSummary(doctor.id);
    expect(Array.isArray(summary.pendingReviews)).toBe(true);
    expect(Array.isArray(summary.openAlerts)).toBe(true);
    expect(Array.isArray(summary.recentPatients)).toBe(true);
    // The seed has one draft consultation and one unacknowledged alert for this doctor.
    expect(summary.pendingReviews.length).toBeGreaterThan(0);
    expect(summary.openAlerts.length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run to verify it fails.** Run: `npm test -- dashboard`. Expected: FAIL (dashboardSummary not exported).

- [ ] **Step 3: Implement the query.** Append to `lib/db/queries.js`:

```js
// One read for the doctor dashboard: notes awaiting review, unacknowledged alerts, recent patients.
export async function dashboardSummary(doctorId) {
  const db = await getDb();
  const patientIds = doctorsPatientIds(db, doctorId);
  const [pendingReviews, openAlerts, recentPatients] = await Promise.all([
    db
      .select({ id: consultations.id, patientId: consultations.patientId, status: consultations.status, processing: consultations.processing, createdAt: consultations.createdAt })
      .from(consultations)
      .where(and(eq(consultations.doctorId, doctorId), inArray(consultations.status, ['draft'])))
      .orderBy(desc(consultations.createdAt))
      .limit(5),
    db
      .select({ alert: alerts, patientName: patients.name, patientId: patients.id })
      .from(alerts)
      .innerJoin(patients, eq(alerts.patientId, patients.id))
      .where(and(eq(patients.doctorId, doctorId), isNull(alerts.acknowledgedAt)))
      .orderBy(desc(alerts.createdAt))
      .limit(5),
    db.select().from(patients).where(eq(patients.doctorId, doctorId)).orderBy(desc(patients.createdAt)).limit(5),
  ]);
  return { pendingReviews, openAlerts, recentPatients };
}
```

- [ ] **Step 4: Run to verify it passes.** Run: `npm test -- dashboard`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/db/queries.js tests/db/dashboard.test.js
git commit -m "feat(dashboard): dashboardSummary query with test"
```

### Task 8: Dashboard page + nav + locale strings

**Files:**
- Modify: `app/page.js` (replace redirect with real dashboard)
- Modify: `components/doctor/SiteHeader.js` (add Home nav link)
- Modify: `locales/en.json`, `locales/hi.json` (dashboard strings)
- Reference: `app/(doctor)/layout.js` (the dashboard must render inside the doctor shell)

- [ ] **Step 1: Move the dashboard under the doctor group.** The doctor shell lives in `app/(doctor)/layout.js`. Create `app/(doctor)/dashboard/page.js` as the real page, and make `app/page.js` redirect to `/dashboard` (so the shell/header/auth wrap it). Replace `app/page.js`:

```js
import { redirect } from 'next/navigation';

export default function Home() {
  redirect('/dashboard');
}
```

- [ ] **Step 2: Create the dashboard page** `app/(doctor)/dashboard/page.js`:

```js
import { CalendarCheck, FilePenLine, TriangleAlert, Users } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { requireDoctorPage } from '@/lib/auth/doctor';
import { dashboardSummary, getDoctorById } from '@/lib/db/queries';
import { t } from '@/lib/i18n';

const today = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

export default async function DashboardPage() {
  const doctorId = await requireDoctorPage();
  const [doctor, summary] = await Promise.all([getDoctorById(doctorId), dashboardSummary(doctorId)]);
  const { pendingReviews, openAlerts, recentPatients } = summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{today()}</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">{t('en', 'dashboard.greeting', { name: doctor.name })}</h1>
        </div>
        <Button asChild size="lg">
          <Link href="/patients"><Users />{t('en', 'dashboard.startConsultation')}</Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><FilePenLine className="size-5 text-primary" />{t('en', 'dashboard.pendingReviews')}</CardTitle>
            <CardDescription>{t('en', 'dashboard.pendingReviewsHint')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingReviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('en', 'dashboard.noPending')}</p>
            ) : (
              pendingReviews.map((c) => (
                <Button key={c.id} asChild variant="secondary" className="w-full justify-between">
                  <Link href={`/consult/${c.id}`}>{t('en', 'dashboard.reviewNote')}<Badge>{c.status}</Badge></Link>
                </Button>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><TriangleAlert className="size-5 text-[color:var(--warning)]" />{t('en', 'dashboard.openAlerts')}</CardTitle>
            <CardDescription>{t('en', 'dashboard.openAlertsHint')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {openAlerts.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('en', 'dashboard.noAlerts')}</p>
            ) : (
              openAlerts.map(({ alert, patientName, patientId }) => (
                <Link key={alert.id} href={`/patients/${patientId}`} className="block rounded-md border p-3 text-sm hover:bg-muted/50">
                  <span className="font-medium">{patientName}</span>
                  <span className="block text-muted-foreground">{alert.reason}</span>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><CalendarCheck className="size-5 text-primary" />{t('en', 'dashboard.recentPatients')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {recentPatients.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('en', 'dashboard.noPatients')}</p>
          ) : (
            recentPatients.map((p) => (
              <Link key={p.id} href={`/patients/${p.id}`} className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-muted/50">
                <span className="font-medium">{p.name}</span>
                <span className="text-muted-foreground">{p.phone}</span>
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: Add the Home nav link** in `components/doctor/SiteHeader.js`. Import `LayoutDashboard` from lucide-react and prepend to `LINKS`:

```js
  { href: '/dashboard', label: 'nav.dashboard', icon: LayoutDashboard },
```

Also update the logo `Link href="/patients"` → `href="/dashboard"` in both the header lockup and anywhere it points home.

- [ ] **Step 4: Add locale strings.** In `locales/en.json` add:

```json
  "nav.dashboard": "Dashboard",
  "dashboard.greeting": "Welcome back, {name}",
  "dashboard.startConsultation": "Start consultation",
  "dashboard.pendingReviews": "Pending reviews",
  "dashboard.pendingReviewsHint": "Notes waiting for your approval",
  "dashboard.noPending": "No notes waiting. You're all caught up.",
  "dashboard.reviewNote": "Review note",
  "dashboard.openAlerts": "Patient alerts",
  "dashboard.openAlertsHint": "Concerns flagged for review",
  "dashboard.noAlerts": "No alerts right now.",
  "dashboard.recentPatients": "Recent patients",
  "dashboard.noPatients": "No patients yet. Add your first patient to begin."
```

In `locales/hi.json` add the same keys with Hindi values (translate: Dashboard→डैशबोर्ड, greeting→"वापसी पर स्वागत है, {name}", etc.). Keep keys identical.

- [ ] **Step 5: Verify.** `npm run dev`, open http://localhost:3000/ → redirects to /dashboard, renders within the doctor header, empty/non-empty states correct, nav highlights Dashboard. Stop server.

- [ ] **Step 6: Commit**

```bash
git add app/page.js "app/(doctor)/dashboard/page.js" components/doctor/SiteHeader.js locales/en.json locales/hi.json
git commit -m "feat(dashboard): doctor dashboard home with pending reviews, alerts, recent patients"
```

---

## Phase 4 — Doctor screens polish

### Task 9: Consult processing stepper

**Files:**
- Create: `components/doctor/ProcessingStepper.js`
- Modify: `components/doctor/ConsultWorkspace.js` (use it in the processing state)
- Modify: `locales/en.json`, `locales/hi.json` (step labels)

- [ ] **Step 1: Build the stepper** from the real `processing` field. The backend states are `awaiting_audio | recorded | transcribing | drafting | ready | failed` (see `lib/db/schema.js` and `lib/pipeline/consultation.js`). Create `components/doctor/ProcessingStepper.js`:

```js
import { Check, Loader2 } from 'lucide-react';
import { t } from '@/lib/i18n';

// Reflects the real consultation.processing value — never a faked timer.
const STEPS = [
  { key: 'recorded', label: 'stepper.uploading' },
  { key: 'transcribing', label: 'stepper.transcribing' },
  { key: 'drafting', label: 'stepper.drafting' },
  { key: 'ready', label: 'stepper.ready' },
];
const ORDER = ['recorded', 'transcribing', 'drafting', 'ready'];

export default function ProcessingStepper({ processing }) {
  const current = ORDER.indexOf(processing);
  return (
    <ol className="space-y-3">
      {STEPS.map((step, i) => {
        const done = current > i;
        const active = current === i;
        return (
          <li key={step.key} className="flex items-center gap-3">
            <span className={`flex size-6 items-center justify-center rounded-full border text-xs ${done ? 'bg-primary text-primary-foreground border-primary' : active ? 'border-primary text-primary' : 'text-muted-foreground'}`}>
              {done ? <Check className="size-3.5" /> : active ? <Loader2 className="size-3.5 animate-spin" /> : i + 1}
            </span>
            <span className={active ? 'font-medium' : done ? '' : 'text-muted-foreground'}>{t('en', step.label)}</span>
          </li>
        );
      })}
    </ol>
  );
}
```

- [ ] **Step 2: Use it in `ConsultWorkspace`.** Replace the `busy === 'processing'` skeleton card body (the three `<Skeleton>` lines at `components/doctor/ConsultWorkspace.js:61-65`) with the stepper driven by the live `processing` value:

```js
          <CardContent>
            <ProcessingStepper processing={processing === 'awaiting_audio' ? 'recorded' : processing} />
          </CardContent>
```

Add the import: `import ProcessingStepper from '@/components/doctor/ProcessingStepper';`. Remove the now-unused `Skeleton` import if nothing else uses it in the file (check first).

- [ ] **Step 3: Add locale strings** to `locales/en.json`:

```json
  "stepper.uploading": "Uploading recording",
  "stepper.transcribing": "Transcribing conversation",
  "stepper.drafting": "Drafting note",
  "stepper.ready": "Ready for review"
```

And the Hindi equivalents in `locales/hi.json` with the same keys.

- [ ] **Step 4: Verify.** `npm run dev`, record a consult, watch the stepper advance with the real backend state (mock mode is fast — reload mid-processing if needed). Stop server.

- [ ] **Step 5: Commit**

```bash
git add "components/doctor/ProcessingStepper.js" "components/doctor/ConsultWorkspace.js" locales/en.json locales/hi.json
git commit -m "feat(consult): real-state processing stepper"
```

### Task 10: Approval confirmation dialog

**Files:**
- Create: `components/ui/alert-dialog.jsx` (shadcn primitive — generate via CLI if available, else add the standard shadcn file)
- Modify: `components/doctor/ConsultWorkspace.js` (wrap the Approve action)
- Modify: `locales/en.json`, `locales/hi.json`

- [ ] **Step 1: Add the AlertDialog primitive.** Try `npx shadcn@latest add alert-dialog`. If the CLI is unavailable offline, create `components/ui/alert-dialog.jsx` using the standard shadcn Radix AlertDialog implementation (same structure as the existing `components/ui/dialog`/`sheet` files in this repo — match their import style and `cn` usage).

- [ ] **Step 2: Wrap the Approve button** in `ConsultWorkspace.js`. Replace the existing approve `<Button>` in the `CardFooter` with an AlertDialog whose action calls the same `run('approving', …)`:

```js
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="lg" className="w-full" disabled={Boolean(busy)}>
                  <ShieldCheck />{t('en', 'consult.approve')}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t('en', 'consult.approveConfirmTitle')}</AlertDialogTitle>
                  <AlertDialogDescription>{t('en', 'consult.approveConfirmBody')}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t('en', 'consult.cancel')}</AlertDialogCancel>
                  <AlertDialogAction onClick={() => run('approving', () => api(`${base}/approve`), t('en', 'consult.approved'))}>
                    {t('en', 'consult.approve')}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
```

Add the imports for the AlertDialog parts. Keep the `busy === 'approving'` label behavior by leaving the in-flight toast/label as-is (the dialog closes on action).

- [ ] **Step 3: Add locale strings** (`en.json` + `hi.json`, same keys):

```json
  "consult.approveConfirmTitle": "Share these instructions with the patient?",
  "consult.approveConfirmBody": "The patient will be able to listen to this approved note. You can edit and re-approve later.",
  "consult.cancel": "Cancel"
```

- [ ] **Step 4: Verify.** Approve now asks for confirmation; cancel aborts; confirm approves and reveals the share card. Stop server.

- [ ] **Step 5: Commit**

```bash
git add "components/ui/alert-dialog.jsx" "components/doctor/ConsultWorkspace.js" locales/en.json locales/hi.json
git commit -m "feat(consult): confirm before approving a note"
```

### Task 11: Note review document + alerts severity polish

**Files:**
- Modify: `components/doctor/NoteEditor.js` (missing values shown explicitly)
- Modify: `app/(doctor)/alerts/page.js` (severity treatment, serif title)

- [ ] **Step 1: Read `components/doctor/NoteEditor.js`** fully before editing (it is 104 lines; match its existing field patterns).

- [ ] **Step 2: Show "Not specified" for empty medicine fields** in the note's read context. Where a medicine `dose`/`timing`/`duration` is an empty string, render the muted placeholder `t('en', 'note.notSpecified')` instead of a blank — in display spots only, not inside editable inputs (inputs keep empty). Add locale key `"note.notSpecified": "Not specified"` to `en.json` and `hi.json`.

- [ ] **Step 3: Alerts page severity + title.** In `app/(doctor)/alerts/page.js`: give the `<h1>` `className="font-display text-2xl font-semibold tracking-tight"`; render unacknowledged alerts with an amber left accent and an explicit "Needs review" badge (icon + label + color, never color alone). Keep acknowledged ones muted with the existing "Acknowledged" badge. Example row shell:

```js
          <Card key={alert.id} className={`py-4 ${alert.acknowledgedAt ? '' : 'border-l-4 border-l-[color:var(--warning)]'}`}>
```

Add, for unacknowledged rows, a badge near the reason: `<Badge className="bg-[color:var(--warning)] text-[color:var(--warning-foreground)]">{t('en', 'alerts.needsReview')}</Badge>`. Add locale key `"alerts.needsReview": "Needs review"` (both locales).

- [ ] **Step 4: Verify** `npm run lint` and a visual check of /alerts and a ready note. Stop server.

- [ ] **Step 5: Commit**

```bash
git add "components/doctor/NoteEditor.js" "app/(doctor)/alerts/page.js" locales/en.json locales/hi.json
git commit -m "feat(doctor): explicit missing-value display and alert severity treatment"
```

### Task 12: Restyle remaining doctor titles + login + status

**Files:**
- Modify: `app/(doctor)/patients/page.js`, `app/(doctor)/status/page.js`, `components/LoginForm.js`, `app/(doctor)/patients/[id]/page.js`

- [ ] **Step 1: Apply the serif display to page `<h1>`s.** In each listed file, change the main title `className` to include `font-display`. Do not change layout or logic.

- [ ] **Step 2: Login polish.** In `components/LoginForm.js`, add the waveform-glyph logo lockup above the form (reuse the same teal rounded `Mic` badge used in `SiteHeader`/`PatientShell`) and set the heading to `font-display`. No auth logic changes.

- [ ] **Step 3: Verify** each page renders, titles are serif, login looks branded. Stop server.

- [ ] **Step 4: Commit**

```bash
git add "app/(doctor)/patients/page.js" "app/(doctor)/status/page.js" "components/LoginForm.js" "app/(doctor)/patients/[id]/page.js"
git commit -m "feat(doctor): serif display titles and branded login"
```

---

## Phase 5 — Patient language choice + portal polish

### Task 13: Language explanation query, pipeline, route (TDD)

**Files:**
- Modify: `lib/db/queries.js` (add `explanationFor`)
- Modify: `lib/pipeline/patient.js` (add `explainInLanguage`)
- Create: `app/api/p/[token]/explain/route.js`
- Modify: `lib/schemas/index.js` (add `explainLangSchema`)
- Test: `tests/pipeline/explain-language.test.js`

- [ ] **Step 1: Read `lib/pipeline/patient.js` and `tests/pipeline/patient.test.js`** to confirm the shared-seed test pattern. Key facts to honor: pipeline patient functions take `(token, phone, ...)`; the approved token is `DEMO.patientLinkToken`; the session phone is `phoneKey(DEMO.patients.find((p) => p.key === 'diabetes').phone)`; the seed also inserts a **draft** (unapproved) consultation whose token is `` `demo-draft-${doctor.id.slice(0, 8)}` `` — use it for the not-approved boundary test.

- [ ] **Step 2: Write the failing test** for the safety boundary and caching. Create `tests/pipeline/explain-language.test.js`:

```js
import { describe, expect, it } from 'vitest';
import * as q from '@/lib/db/queries';
import { phoneKey } from '@/lib/domain/phone';
import { explainInLanguage } from '@/lib/pipeline/patient';
import { DEMO } from '@/seed/demo-data';

const TOKEN = DEMO.patientLinkToken;
const PHONE = phoneKey(DEMO.patients.find((p) => p.key === 'diabetes').phone);

describe('explainInLanguage', () => {
  it('returns an explanation for an approved note in a supported language', async () => {
    const result = await explainInLanguage(TOKEN, PHONE, 'en');
    expect(result.text).toBeTruthy();
    expect(result.language).toBe('en');
  });

  it('refuses to explain a note that is not approved', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const draftToken = `demo-draft-${doctor.id.slice(0, 8)}`;
    const draftPatient = (await q.listPatients(doctor.id)).find((p) => p.language === DEMO.patients.find((d) => d.key === 'fever').language);
    await expect(explainInLanguage(draftToken, phoneKey(draftPatient.phone), 'en')).rejects.toMatchObject({ code: 'not_ready' });
  });
});
```

Note: the draft is the seeded fever patient's consultation; resolve its patient by matching the seed. If matching by language is ambiguous when you implement, instead look up the consultation by token (`q.getConsultationByToken(draftToken)`) and then `q.getPatientById(c.patientId)` to get the phone — use whichever is unambiguous against the real seed.

- [ ] **Step 3: Run to verify it fails.** Run `npm test -- explain-language`. Expected: FAIL (explainInLanguage not exported).

- [ ] **Step 4: Add the query** to `lib/db/queries.js`:

```js
// The cached explanation for a given approved version in a given language, or undefined.
export async function explanationFor(consultationId, language, approvedAt) {
  const db = await getDb();
  return first(
    await db
      .select()
      .from(explanations)
      .where(and(eq(explanations.consultationId, consultationId), eq(explanations.language, language), eq(explanations.approvedAt, approvedAt)))
      .limit(1),
  );
}
```

- [ ] **Step 5: Add the schema** to `lib/schemas/index.js`:

```js
export const explainLangSchema = z.object({ language: z.string().min(2) });
```

- [ ] **Step 6: Implement `explainInLanguage`** in `lib/pipeline/patient.js`. It reuses `approvedContext`, the `explain` prompt, and `toSpeech`, and caches per approved version. Add near the other exports:

```js
import { effectiveLanguage, speechLanguages } from '@/lib/providers/capabilities';
// (effectiveLanguage is already imported; add speechLanguages to that import)
import { explainSchema } from '@/lib/schemas';

// Explains an ALREADY-APPROVED note in a patient-chosen language. Caches one explanation
// row per (consultation, language, approvedAt) so re-approval invalidates stale audio.
// Arg order matches the other patient pipeline functions: (token, phone, ...).
export async function explainInLanguage(token, phone, requested) {
  const { consultation, patient } = await approvedContext(token, phone);
  const supported = speechLanguages();
  const language = supported.includes(requested) ? requested : effectiveLanguage(requested);

  const cached = await q.explanationFor(consultation.id, language, consultation.approvedAt);
  if (cached) {
    return { language, text: cached.text, sections: cached.sections, audioUrl: await fileUrl(cached.audioRef) };
  }
  const { data } = await generateJson(
    'explain',
    { note: consultation.approvedNote, language: getConfig().languageNames[language] ?? language, patientName: patient.name },
    explainSchema,
  );
  const row = await q.insertExplanation({
    consultationId: consultation.id,
    language,
    text: data.text,
    sections: data.sections,
    audioRef: await toSpeech(data.text, language),
    approvedAt: consultation.approvedAt,
  });
  return { language, text: row.text, sections: row.sections, audioUrl: await fileUrl(row.audioRef) };
}
```

Confirm `approvedContext` returns `consultation.approvedAt`; the consultation row includes it (schema has `approvedAt`). Ensure `generateJson`, `fileUrl`, `toSpeech`, `getConfig` are already imported in the file (they are — used by existing functions).

- [ ] **Step 7: Run to verify the test passes.** Run `npm test -- explain-language`. Expected: PASS.

- [ ] **Step 8: Add the route** `app/api/p/[token]/explain/route.js`. Mirror `app/api/p/[token]/verify/route.js`, which uses `readJson(req, schema)` (validates inline) and `requirePatientSession()`:

```js
import { requirePatientSession } from '@/lib/auth/patient';
import { readJson } from '@/lib/http/request';
import { handle, ok } from '@/lib/http/respond';
import { explainInLanguage } from '@/lib/pipeline/patient';
import { explainLangSchema } from '@/lib/schemas';

export const POST = handle(async (req, { params }) => {
  const { token } = await params;
  const { language } = await readJson(req, explainLangSchema);
  return ok(await explainInLanguage(token, await requirePatientSession(), language));
});
```

- [ ] **Step 9: Run the full suite** `npm test`. Expected: all pass (including existing safety tests).

- [ ] **Step 10: Commit**

```bash
git add lib/db/queries.js lib/pipeline/patient.js lib/schemas/index.js "app/api/p/[token]/explain/route.js" tests/pipeline/explain-language.test.js
git commit -m "feat(patient): explain approved note in a chosen language (cached per approval)"
```

### Task 14: Language selector + portal hero polish

**Files:**
- Modify: `components/patient/PatientPortal.js`
- Modify: `app/p/[token]/page.js` (pass supported languages) and/or `app/api/p/[token]/route.js` (include languages in portalView) — choose the smaller change after reading them
- Modify: `locales/en.json`, `locales/hi.json`

- [ ] **Step 1: Expose supported languages to the portal.** The server already knows them via `speechLanguages()`. Add `languages` to the `portalView` return in `lib/pipeline/patient.js` as `speechLanguages().map((code) => ({ code, name: getConfig().languageNames[code] ?? code }))`, plus a native-name map for the selector (hardcode native scripts for en/hi/mr/ta/bn in a small constant in the component — e.g. `{ en: 'English', hi: 'हिन्दी', mr: 'मराठी', ta: 'தமிழ்', bn: 'বাংলা' }`).

- [ ] **Step 2: Add the selector + switch handler** in `PatientPortal.js`. Above the explanation card, render a row of language buttons (or a shadcn `Select`) built from `view.languages`. On change, `POST ${base}/explain { language }`, then merge the returned `{ language, text, sections, audioUrl }` into `view.explanation` and set `lang`. Show a loading state on the player while switching. Reuse the existing `api()` client.

```js
  async function switchLanguage(code) {
    if (code === lang) return;
    setBusy('lang');
    try {
      const next = await api(`${base}/explain`, { json: { language: code } });
      setView((v) => ({ ...v, language: next.language, explanation: { text: next.text, sections: next.sections, audioUrl: next.audioUrl } }));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy('');
    }
  }
```

- [ ] **Step 3: Make the player the hero.** Wrap the explanation `SpeakButton` with `showWave` enabled and larger sizing; apply `font-deva` to localized explanation text containers so Devanagari renders correctly. Apply `font-display` to the patient's welcome title.

- [ ] **Step 4: Add locale strings** (`en.json` + `hi.json`): `"patient.chooseLanguage": "Listen in your language"`.

- [ ] **Step 5: Verify end-to-end.** `npm run dev`, open a patient link, verify phone-check still works, switch language (in mock mode text changes & audio regenerates via chain), waveform shows during playback, Devanagari renders cleanly. Stop server.

- [ ] **Step 6: Commit**

```bash
git add "components/patient/PatientPortal.js" lib/pipeline/patient.js "app/p/[token]/page.js" locales/en.json locales/hi.json
git commit -m "feat(patient): language selector with waveform player hero"
```

### Task 15: Patient portal voice states + history/shell polish

**Files:**
- Modify: `components/patient/PatientPortal.js` (Ask/Diary explicit states)
- Modify: `components/patient/PatientShell.js`, `components/patient/PatientHistory.js` (serif title, waveform glyph)

- [ ] **Step 1: Explicit voice states for Ask.** While `busy === 'ask'`, show a "Listening / Processing" status line with the pulsing dot; the answer card already renders after. Keep the warning (`outcome === 'warning'`) critical styling untouched (safety-visible). No pipeline change.

- [ ] **Step 2: Shell + history polish.** In `PatientShell.js` keep the teal logo lockup; in `PatientHistory.js` set the card title to `font-display`. Apply `font-deva` where visit text may be localized.

- [ ] **Step 3: Verify** the Ask flow shows clear states and a warning answer still reads as critical. Stop server.

- [ ] **Step 4: Commit**

```bash
git add "components/patient/PatientPortal.js" "components/patient/PatientShell.js" "components/patient/PatientHistory.js"
git commit -m "feat(patient): explicit voice states and portal polish"
```

---

## Phase 6 — Verification & handoff

### Task 16: Full verification pass

- [ ] **Step 1: Tests.** Run `npm test`. Expected: all pass. Fix any regression you introduced.
- [ ] **Step 2: Lint.** Run `npm run lint`. Expected: clean. Fix warnings you introduced.
- [ ] **Step 3: Production build.** Run `npm run build`. Expected: success, no font/type errors. Fix build errors from your changes.
- [ ] **Step 4: Manual journeys** at mobile (375px), tablet (768px), desktop widths:
  - Doctor: dashboard → patients → consult (record → stepper → note → approve-confirm → share).
  - Patient: open link → phone check → choose language → listen (waveform) → ask → diary.
  - Alerts: the diary/question warning appears, severity styled, acknowledge works.
- [ ] **Step 5: Console check.** No hydration or React warnings on the pages above.
- [ ] **Step 6: Commit any fixes.**

```bash
git add -A
git commit -m "chore: verification fixes for redesign"
```

### Task 17: Final report

- [ ] **Step 1:** Summarize: implemented features, files created/modified, backend reused, schema/API changes (the one new `/api/p/[token]/explain` route; no schema change), test & build results, and any limitation needing external credentials (real STT/TTS/AI keys; Marathi UI chrome strings deferred).

---

## Stretch (designed, build ONLY if all above lands cleanly): Spoken follow-up reminders

Not part of the core deliverable. If undertaken: add a pipeline fn that, for an approved note with a `followUpDate`, generates a short spoken check-in prompt (reusing `generateJson` + `toSpeech`) surfaced on the patient portal as a "Daily check-in" card. New locale strings; no new table (derive from the existing note). Must stay within the approval boundary and respect warning-first if it collects any patient voice input. Write tests mirroring Task 13. Keep it last.

---

## Self-review notes (coverage vs. spec)

- Palette/type/motion foundation → Tasks 1–2, waveform motion in 4 (reduced-motion respected).
- Waveform signature primitive, shared, no duplication → Tasks 3–6.
- Doctor dashboard → Tasks 7–8.
- Consult stepper (real state), approval confirm, note missing-values, alert severity → Tasks 9–11.
- Serif titles / branded login / status → Task 12.
- Patient language choice (approved-only, cached per approval, supported-set fallback) → Task 13; UI → Task 14.
- Patient voice states, history/shell polish, Devanagari → Tasks 14–15.
- Safety preserved; tests added for new boundary (Task 13) and pure helper (Task 3); existing tests kept.
- Verification (test/lint/build/responsive/console) → Task 16; honest limitations → Task 17.
