# VoiceOPD visual redesign & polish — design

Date: 29 Nov 2026 · Hackathon: India Runs on Voice (Healthcare track)

## 1. Context and framing

VoiceOPD already has a complete, safety-correct, fully-wired product: doctor auth,
patient list, consult workspace (record → transcribe → draft → voice-edit → approve →
share), patient portal (phone check → explanation player → ask → diary), cross-doctor
patient history, alerts, status. Architecture is sound (thin routes → `lib/pipeline`
→ provider chains) and the safety invariants hold.

This is therefore a **design-and-polish pass, not a rebuild**. We elevate the visual
identity, fill the real product gaps (dashboard, rich recorder, patient language
choice), and preserve every working system and safety rule. No backend rewrite, no
TypeScript migration, no new heavy dependencies.

Goal chosen by the team: **visual wow + polish** that reads as a production-quality
healthcare SaaS and shows the voice story unmistakably in a 3-minute demo.

## 2. Design foundation (the identity)

**Signature motif: the voice waveform.** The one honest visual of what the product is —
speech made legible. It recurs with restraint: live bars while recording, patient audio
progress, a small glyph in the logo lockup, and the loading pulse. One memorable element;
everything around it stays quiet.

**Palette** — redefined shadcn tokens in `app/globals.css` (oklch). Light mode is the
primary experience; dark mode is preserved (already supported). Warning/critical are
never conveyed by color alone — always icon + label + color.

| Role | Hex (reference) | Use |
|---|---|---|
| Background | `#FAFAF7` warm off-white | app canvas |
| Ink | `#0F2E2A` deep slate-teal | primary text |
| Primary | `#0D7D6B` teal | actions, active waveform, logo |
| Mint surface | `#C9EDE4` + tints | selected/active fills, accent cards |
| Warning | `#E8A33D` amber | warning-sign alerts |
| Critical | `#D64545` red | emergency / locked / destructive |
| Success | distinct green | approved, confirmations |

**Typography** — two deliberate roles plus one correctness requirement:
- Display: **Fraunces** (soft humane serif), page titles and the patient hero only, used
  with restraint. A deliberate break from the anonymous all-sans default.
- Body/UI: **Geist** (already installed via `next/font`).
- **Devanagari correctness:** Geist and Fraunces do not cover Devanagari, so Hindi/Marathi
  patient text would render as tofu or an ugly fallback. Load **Noto Sans Devanagari**
  via `next/font` and apply it to patient-facing localized text. This is a correctness
  requirement for an Indian-language product, not decoration.

**Motion:** subtle, purposeful — recording pulse, waveform reacting to real audio levels,
skeleton→content fades, audio progress. All gated behind `prefers-reduced-motion`. No
decorative animation.

## 3. Doctor experience

- **Dashboard (`/`)** — new page replacing the bare redirect to `/patients`. A focused
  command center built only from existing queries:
  - greeting + today's date; prominent **Start consultation** action;
  - **Pending reviews** (consultations in `draft`/`ready`), **Unacknowledged alerts**,
    **Recent patients**.
  - Honest empty states ("No consultations yet — add your first patient"). No fake charts
    or vanity statistics. Nav gains a Home item.
- **App shell** — reuse `SiteHeader`, re-skinned: waveform-glyph logo lockup, teal active
  states, tightened spacing. `(doctor)/layout.js` structurally unchanged.
- **Consult workspace** — same component and flow, visually elevated:
  - a **processing stepper** (Uploading → Transcribing → Drafting → Ready) driven by the
    real `processing` field — never faked progress;
  - the note rendered as a structured review document; prescription as a clean medicine
    list (name, dose, timing, duration), with missing values shown as "Not specified"
    rather than invented;
  - approval behind a confirmation `AlertDialog`; refined share section.
- **Note editor, alerts, status** — restyled to the system. Alerts get severity treatment
  (warning vs. acknowledged) via icon + label + color, newest/unacknowledged first.

## 4. Patient experience

- **Portal** — the audio player becomes the hero: a large play/replay control with a
  **waveform progress** visual (the signature motif), generous type, Devanagari-correct
  rendering. Instructions stay as calm sections (reuse `ExplanationSections`).
- **Language selector** — new, prominent, native scripts ("हिंदी", "मराठी"). Switching
  requests the explanation (text + audio) in that language; falls back to English-only with
  the existing banner when TTS cannot speak it. Only the ElevenLabs-supported set
  (`speechLanguages()`) is offered.
  - *Honest limitation:* the AI-generated explanation and its audio are produced per
    language, so Marathi/Hindi/etc. content plays correctly. But the portal's own UI
    chrome strings live only in `locales/en.json` and `locales/hi.json` (via `t()`, which
    falls back to English for missing keys). So selecting Marathi speaks Marathi but leaves
    surrounding buttons in English until an `mr` locale is added. We do not fake a full UI
    translation. Adding `mr.json` is a cheap future step, out of scope here.
- **Ask + Diary** — same pipeline, restyled with explicit voice states
  (Ready → Listening → Processing → Answer). Warning answers keep their distinct critical
  treatment. History timeline refined.
- **`/p` history** — restyled to match; accordion kept.

## 5. New backend surface (minimal, within existing boundaries)

**Patient-chosen language explanation.** The `explain` pipeline already accepts a
`language` and `explanations` already stores one row per language per approval (schema
unchanged). Add:

- New query `explanationFor(consultationId, language, approvedAt)` → the explanation row
  matching all three (so it is tied to the current approved version), else null. This is a
  genuinely new query; the existing `latestExplanation` ignores language and cannot serve
  this.
- Pipeline `explainInLanguage(token, language)` in `lib/pipeline/patient.js`:
  1. load `approvedContext(token)` (throws if not approved — boundary preserved);
  2. validate `language` is in `speechLanguages()`; otherwise fall back to the effective
     language;
  3. return the cached explanation for that `(consultation, language, approvedAt)` if
     present; else `generateJson('explain', …)` + `toSpeech(...)`, insert an explanation
     row tagged with the current `approvedAt`, and return it.
- Route `POST /api/p/[token]/explain` → `{ language }`, thin: validate → pipeline →
  respond. Reuses the shared response/error helpers.

This never explains an unapproved note, never changes the note, and caches per approved
version so re-approval naturally invalidates old-language audio.

## 6. Shared UI primitives (no duplication)

- **`VoiceWaveform`** — one small presentational component (SVG/canvas + Web Audio
  `AnalyserNode`), two modes: *live* (reacts to a `MediaStream` while recording) and
  *progress* (static bars tracking audio playback position). Used by both `Recorder` and
  the patient player. No animation library.
- **`Recorder`** — enhanced in place (it is the single seam every voice interaction already
  flows through): live waveform, running duration, mic-permission/level states, clearer
  "type instead" affordance. Enhancing this one component upgrades consult recording,
  voice-edit, patient ask, and diary simultaneously.
- **`SpeakButton` / player** — gains the waveform progress visual and replay/loading/error
  states.

## 7. Engineering discipline

- **No duplication / redundancy:** one `Recorder`, one `VoiceWaveform`; reuse existing
  pipeline, queries, schemas, i18n, and HTTP helpers. Routes stay thin.
- **No misleading flow or comments:** the processing stepper reflects real `processing`
  state; comments describe actual behavior.
- **Safety preserved (non-negotiable):** consent gate, approval gate, warning-first,
  answer-only-from-approved-note, phone verification/lockout — all unchanged. The new
  language endpoint operates strictly on approved notes.
- **Minimal footprint:** redefine tokens in `globals.css`; add fonts in `layout.js`; new
  files only where genuinely new (`app/page.js` dashboard, `VoiceWaveform`, explain route +
  pipeline fn + query). No new runtime dependencies.

## 8. Scope

In scope: palette/type/motion foundation; doctor dashboard; recorder + waveform;
consult/note/alerts/status/portal/history restyle; patient language choice.

Stretch (designed, deferred, built only if the core lands cleanly): **spoken follow-up
reminders** — a short generated daily check-in prompt tied to the note's follow-up date.
Would need a new pipeline + patient surface; intentionally last.

Out of scope (unchanged from round 2): ABDM/ABHA integration, WhatsApp Business API,
payments/booking, native apps, offline recording, TypeScript migration, backend rewrite.

## 9. Testing & verification

- Preserve all existing safety tests.
- Add: language-endpoint test (refuses unapproved; caches per approved version; falls back
  when language unsupported).
- Before "done": `npm test`, `npm run lint`, `npm run build`; verify core journeys at
  desktop/tablet/mobile widths; check console for hydration/React warnings. Report honestly
  any step that cannot run without external credentials.

## 10. End-to-end demo this must support

Doctor opens dashboard → starts consultation (consent) → speaks (live waveform) →
real processing stepper → reviews/edits structured note → approves (confirm) → shares link
→ patient opens on mobile → picks Marathi/Hindi → listens (waveform hero) → asks a voice
question (answered from approved note) → records a diary concern → doctor sees the alert.
Connected, intuitive, polished.
