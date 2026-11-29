# VoiceOPD

The doctor talks normally and approves an AI-drafted note. The patient opens a private link, hears the prescription explained in their own language, asks questions by voice and can keep a voice diary. Warning signs alert the clinic.

Built for **India Runs on Voice** (Scaler × Wispr Flow), Healthcare track.

## Run it (no keys needed)

```bash
docker compose up --build
```

Open http://localhost:3000 and sign in with the demo account shown on the sign-in page:

- Doctor: `doctor@demo.voiceopd` / `demo1234` (a second doctor: `doctor2@demo.voiceopd` / `demo1234`)
- Patient view: http://localhost:3000/p/demo-patient-link, digits `3210`
- Patient's visits across both doctors: http://localhost:3000/p (after entering the digits once)

Without keys the app runs in **demo mode**: local Postgres, local Whisper (speech-to-text) and local Piper (English voice), with a template note builder in place of AI. A banner lists what is limited. The Whisper and Piper containers download their models on first start; until then, speech uses sample input and the phone's own voice. Every voice step also has **Type instead**.

## Add real services

Copy `.env.example` to `.env` and fill in the keys you have. Each service is optional and has a fallback:

| Capability | Order tried (configurable) |
|---|---|
| AI (notes, translation, answers) | Google Gemini → OpenAI → template |
| Speech-to-text | ElevenLabs Scribe → local Whisper → sample input |
| Text-to-speech | ElevenLabs → local Piper (English) → phone's built-in voice |
| Files | Cloudinary (private, expiring links) → local disk |
| Database | `DATABASE_URL` (for example Supabase) → built-in PGlite |

The **Status** page shows which services are active.

## How it is built

- `lib/pipeline`: every business and safety rule (approval gate, warning check first, answers only from the approved note, consent before recording).
- `lib/providers`: one interface per capability, with providers chained in the order set in `lib/config/app.config.js`.
- `prompts/*.txt`: the AI instructions. `locales/*.json`: all on-screen text.
- Next.js (App Router, JavaScript), Tailwind CSS, Zod, Drizzle ORM with Postgres.

## Develop

```bash
npm install
docker compose up -d whisper piper   # local speech-to-text (:9100) and voice (:8100)
npm run dev      # http://localhost:3000, uses PGlite in ./data when DATABASE_URL is unset
npm test         # unit tests for the safety pipeline and providers
npm run smoke    # end-to-end check against a running server
```

VoiceOPD does not monitor emergencies; it tells patients to seek care and alerts the clinic.
