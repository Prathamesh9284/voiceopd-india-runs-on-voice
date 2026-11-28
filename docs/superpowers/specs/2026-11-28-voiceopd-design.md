# VoiceOPD: Round 2 build design

Date: 28 Nov 2026 · Deadline: submit by 30 Nov 2026, 11:59 pm IST (one submission only)
Source of product scope: the Round 1 prompt (research/2-prompt-FINAL.txt). This design keeps that product and changes the stack where noted.

## 1. Product in one line
The doctor talks normally and approves an AI-drafted note. The patient opens a private link, hears the prescription explained in their own language, asks questions by voice and can keep a voice diary. Warning signs alert the clinic.

## 2. Hackathon rules this build must pass (official Round 2 requirements)
1. Public GitHub repo with `docker-compose.yml`. `docker compose up` starts the app on port 3000 and shows the app (not a default page).
2. The app starts and shows its main screen with **no `.env` file and no keys**. Features that need a key show "key not set".
3. `.env.example` lists every variable with placeholder values. No real keys are committed.
4. At least about 300 lines of our own code, not a lightly modified template.
5. The product is voice-first: end users give input by voice. One core flow works end to end.
6. Outside the code (team tasks): a YouTube demo of 3 minutes or less, and a text-based PDF deck (problem and solution, users and market size, dependencies with cost and outage risk, launch plan). The live link is optional.

## 3. Stack and why
| Layer | Choice | Reason |
|---|---|---|
| App | Next.js (App Router), **JavaScript** | One codebase for screens and API routes; team preference for JS |
| Styling | **Tailwind CSS** | Fast, consistent mobile UI |
| Validation | **Zod** | JS has no type checks; validate every boundary (API input, note JSON, AI output) |
| Installable app | PWA (manifest, standalone display) | Opens from the home screen with no browser bar; no app store |
| Database | **Postgres via Drizzle ORM**: Supabase (Mumbai) when `DATABASE_URL` is set, otherwise the local Postgres container | Same SQL and migrations in both places |
| Files | **Cloudinary** (private, authenticated delivery, signed expiring URLs); fallback is a local Docker volume | Hosted media storage; local fallback for keyless runs |
| Speech-to-text | **ElevenLabs Scribe**; fallback is **local Whisper** container; last resort is mock | Real transcription even without keys |
| Text-to-speech | **ElevenLabs**; fallback is **Piper** container (**English only**); last resort is the browser's voice | Keyless voice output |
| AI | **OpenAI** (small model); fallback is **Ollama Cloud** with a 5-key rotating pool; last resort is mock | The demo never breaks |
| Hosting | **Vercel** for the live link; Docker Compose for judges | Stable HTTPS link; keyless judge runs |
| Auth | Built-in doctor login (seeded accounts, bcrypt hashes, signed session cookie) | Works with no external keys |

Note: the Round 1 prompt said TypeScript, SQLite, local audio and OpenAI only. These were upgraded for deployment and resilience. The product, flows and safety rules are unchanged.

## 4. Architecture
Three layers. Each knows only the interface of the next one.

```
voiceopd/
├── app/
│   ├── (doctor)/login, patients, patients/[id], consult/[id], alerts, status
│   ├── p/[token]/                 patient page (no login; token + phone check)
│   └── api/                       thin route handlers: validate → call pipeline → respond
├── lib/
│   ├── config/                    app.config.js + env.js (the only place env is read)
│   ├── providers/
│   │   ├── registry.js            builds ordered provider chains from config + available keys
│   │   ├── ai/        openai.js, ollama.js (key pool), mock.js
│   │   ├── stt/       elevenlabs.js, whisperLocal.js, mock.js
│   │   ├── tts/       elevenlabs.js, piperLocal.js, browser.js (client-side marker)
│   │   └── storage/   cloudinary.js, local.js
│   ├── pipeline/                  business and safety rules (only place they live)
│   │   ├── consultation.js        transcribe → draft → voice edit → approve → send
│   │   ├── patientQuery.js        warning check → answer from note or save for doctor
│   │   ├── diary.js               warning check → summary and flags
│   │   └── warnings.js            shared warning-sign check (note signs + config emergencies)
│   ├── db/                        Drizzle schema, migrations, queries (one file per table group)
│   ├── auth/                      doctor session; patient token and phone-check lock
│   ├── schemas/                   Zod schemas (note, API inputs, AI outputs)
│   └── http/                      one error format and one response helper for all routes
├── prompts/                       AI instructions as .txt files
├── locales/                       all UI text (en + patient-page languages)
├── seed/demo-data.js              demo doctor, patients, consultations, diary, question
├── docker-compose.yml, Dockerfile, .env.example
└── tests/
```

**Provider chain rule (one shared implementation):** for each capability, try the providers in configured order. A provider is used only if its required env vars exist. On failure (network, 401, 429, quota) it moves to the next. The active chain is shown on `/status` and logged at startup.

**Ollama key pool:** `OLLAMA_API_KEYS` (comma-separated). Round-robin. A key that returns 401, 429 or a quota error is benched for `ai.ollama.keyCooldownMs`. If all keys are benched, the chain moves on to the next provider.

## 5. Configuration (`lib/config/app.config.js`, values overridable by env)
- `ai`: providers order, model per provider, timeout, retries, Ollama cooldown.
- `stt` / `tts`: providers order, ElevenLabs voice per language, Whisper model size, Piper voice, accepted audio MIME types (webm, mp4, mpeg, wav).
- `languages`: full list (ElevenLabs codes) and `fallbackLanguages: ["en"]`.
- `safety`: `phoneCheckMaxAttempts: 3`, `phoneCheckDigits: 4`, `linkTokenBytes: 32`, `generalEmergencies: [...]`, `signedUrlTtlSeconds`.
- `features`: `diary`, `voiceEdit`, `icd10`, `whatsappShare` (booleans).
- `clinic`: name, WhatsApp message template.
- `demo`: `showCredentials` (true when keys are missing), demo accounts.
- `limits`: max audio size and length, `maxDuration` for the Vercel functions that process audio.

Secrets come from env only: `DATABASE_URL`, `SESSION_SECRET`, `OPENAI_API_KEY`, `OLLAMA_API_KEYS`, `ELEVENLABS_API_KEY`, `CLOUDINARY_URL`, `WHISPER_URL`, `PIPER_URL`. If `SESSION_SECRET` is missing in a keyless run, a random one is generated at startup and a notice is logged.

## 6. Data model (Postgres)
- **doctors**: id, name, email, password_hash.
- **patients**: id, doctor_id, name, phone, language, abha_number?, consent_at.
- **consultations**: id, patient_id, doctor_id, audio_ref, audio_mime, transcript, draft_note (jsonb), approved_note (jsonb), status (`draft|approved|sent`), processing (`recorded|transcribing|drafting|ready|failed`), last_error, approved_at, sent_at, link_token (unique), phone_fail_count, locked_at.
- **explanations**: id, consultation_id, language, text, audio_ref, approved_at (which approved version it belongs to).
- **questions**: id, consultation_id, patient_id, audio_ref, text, outcome (`answered|saved|warning`), answer_text, answer_audio_ref, created_at, seen_by_doctor_at.
- **diary_entries**: id, patient_id, audio_ref, transcript, summary, flags (jsonb), is_warning, created_at.
- **alerts**: id, patient_id, source (`question|diary`), source_id, reason, created_at, acknowledged_at.

Note JSON (Zod): `{ diagnosis, icd10: string[], medicines: [{ name, dose, timing, duration }], advice, warningSigns: string[], followUpDate }`.

Status rules: approve copies draft to approved_note, builds the explanation and audio, and activates the link. Any edit after approval sets status back to `draft`, and the patient page keeps serving the last approved explanation until re-approval.

## 7. Pipelines (all in `lib/pipeline`)
1. **Consultation:** upload audio → store (storage chain) → `processing=transcribing` → STT chain → `drafting` → AI builds the note from `prompts/note.txt` → validate with Zod (one repair attempt, then fail) → save draft, `ready`. On failure: `failed` with the error saved; Retry resumes from the failed step (the audio is never lost).
2. **Voice edit:** spoken instruction → STT → AI(`prompts/voice-edit.txt`, current note) → validate → save draft.
3. **Approve:** AI(`prompts/explain.txt`, approved note, patient language) → TTS chain → store audio → explanation row → status `approved`, link active. In fallback mode the language is English and the patient page says so.
4. **Patient question / diary entry:** audio → STT → **warnings.check FIRST** (the note's warningSigns plus `safety.generalEmergencies`, checked by AI with a keyword backstop) → if warning: create an alert, return the fixed seek-care message (spoken) → else for questions: AI(`prompts/answer.txt`) answers only from the approved note, returning `{answer}` or `{saved:true}`; for diary entries: AI(`prompts/diary.txt`) returns a summary and flags.
5. **Mock AI** (no AI keys): deterministic. The seeded transcript maps to its canned note. For new recordings it returns a draft with the transcript in `advice` and the banner "AI key not set: please fill fields manually". Answers come from simple matching against the note's medicine names, otherwise "saved for doctor". The warning check uses the keyword list only.

## 8. Screens
Doctor (mobile-first): Login (demo credentials shown when keys are missing) → Patients (search, "No patients yet", Add Patient with a consent tick and a **Fill sample patient** button) → Patient detail (consultations, next-visit panel: alerts, missed doses, unanswered questions first, then diary progress; Unlock link) → Consult (one big Start/Stop, wake lock while recording, "Transcribing…", "Drafting note…", Retry) → Review (editable fields, Edit by voice, Approve, Send on WhatsApp, Copy link) → Alerts (Acknowledge) → Status (active providers, "key not set" per service).
Patient (`/p/[token]`): phone check (lock after 3 wrong tries) → play and replay the explanation with its text → Ask a question (mic) → Health diary (mic and past entries) → fixed notice: "VoiceOPD does not monitor emergencies." A fallback banner says English only.

## 9. Errors and safety
- One JSON error shape `{ error: { code, message } }` from every route, via `lib/http`.
- Nothing reaches the patient before approval (enforced in the pipeline and in the patient-page query: it only reads approved explanations).
- Warning check runs before any answer or save, with no exceptions.
- API keys never reach the browser; Cloudinary access is by signed, expiring URLs only.
- Consent is required before recording (server-side check, not just the UI).

## 10. Docker and demo mode
`docker-compose.yml`: `app` (port 3000), `db` (postgres:16), `whisper` (local STT), `piper` (local TTS). Multi-arch images. The app does not wait on whisper or piper; if they are unreachable, the chain falls to mock. Migrations and seed run automatically at app start when the database is empty. With no `.env`, a judge runs `docker compose up`, opens http://localhost:3000, signs in with the shown demo account, and walks the full flow in English.

## 11. Testing
- Unit tests (Vitest) for the pipeline safety rules: warning first, answer only from the note, save when unclear, approval gate, re-approval keeps the last approved version, phone-check lock, Ollama key rotation, provider chain skip on a missing key.
- One end-to-end script that drives the seeded flow in mock mode.
- Release check: fresh clone → `docker compose up` with no `.env` → main screen on :3000 (the "ask a friend" rule).

## 12. Out of scope for Round 2
ABDM/ABHA integration (the field only), WhatsApp Business API, payments and booking, native mobile apps, Doppler or remote env fetching, offline recording.

## 13. Team deliverables outside the code
YouTube demo (3 minutes or less) and the deck PDF. Use research/reference/round1-evidence.md for the numbers; the provider fallback chain answers "what if they get costly or stop working".
