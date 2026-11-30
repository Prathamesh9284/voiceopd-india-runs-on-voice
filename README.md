# VoiceOPD

**The doctor's voice goes home with the patient. The patient's voice comes back to the doctor.**

VoiceOPD is an AI-powered voice companion for outpatient care in India. It helps doctors convert consultations into structured medical notes and helps patients understand and revisit their medical instructions through voice in their preferred language.

Built for the **India Runs on Voice Hackathon — Scaler × Wispr Flow**.

---

## Quick Start

VoiceOPD is designed to start without requiring external AI API keys or a `.env` file.

### Prerequisites

- Docker
- Docker Compose

### 1. Clone the repository

```bash
git clone https://github.com/Prathamesh9284/voiceopd-india-runs-on-voice.git

cd voiceopd-india-runs-on-voice
```

### 2. Start the application

```bash
docker compose up --build
```

### 3. Open VoiceOPD

Visit:

**http://localhost:3000**

The Docker Compose configuration exposes the application on port `3000`.

The application starts in demo mode without requiring paid API credentials. Features that depend on external services use the configured fallback or demo workflow.

---

## Demo Access

**Doctor account**

```text
Email: doctor@demo.voiceopd
Password: demo1234
```

**Second doctor account**

```text
Email: doctor2@demo.voiceopd
Password: demo1234
```

**Patient demo**

```text
http://localhost:3000/p/demo-patient-link
```

Verification digits:

```text
3210
```

These are demonstration credentials only. Do not use demo accounts for real patient information.

---

## The Problem

Patients frequently leave outpatient consultations without fully understanding or remembering their medical instructions.

- Important consultation details can be forgotten.
- Language barriers make medical instructions harder to understand.
- Doctors have limited time to explain and repeat instructions.
- Patients need a way to revisit their consultation after leaving the clinic.

VoiceOPD aims to bridge the communication gap between doctors and patients.

---

## How VoiceOPD Works

### Doctor workflow

1. Record a patient consultation.
2. Convert speech into a structured medical note.
3. Generate consultation details, including diagnosis, medicines and follow-up instructions.
4. Review and edit the generated note.
5. Approve the note before sharing it.

### Patient workflow

1. Open the private consultation link.
2. Listen to an explanation in a supported language.
3. Ask questions using voice.
4. Revisit medicine schedules and follow-up instructions.
5. Record health updates using the voice diary.

**Important:** AI assists with documentation and explanation. Doctors remain responsible for reviewing and approving clinical information.

---

## Features

- Voice-based consultation recording.
- AI-assisted medical note generation.
- Structured consultation summaries.
- Doctor review and approval workflow.
- Patient-facing consultation summaries.
- Multilingual spoken explanations.
- Voice-based questions and answers.
- Medication schedule presentation.
- Voice health diary.
- Warning detection and clinic alert workflow.
- Configurable AI and speech providers.
- Demo mode without external API credentials.

---

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js, React |
| Styling | Tailwind CSS |
| Database | PostgreSQL / PGlite |
| ORM | Drizzle ORM |
| Validation | Zod |
| AI processing | Gemini / OpenAI |
| Speech-to-text | ElevenLabs Scribe / Whisper |
| Text-to-speech | ElevenLabs / Piper / browser voice |
| File storage | Cloudinary / local storage |
| Containerization | Docker, Docker Compose |

---

## External API Keys

**You do not need API keys to start the application or access its demo workflow.**

External credentials are optional and enable additional AI and cloud capabilities.

To configure external providers:

```bash
cp .env.example .env
```

Add the credentials for the services you want to enable.

Example configuration:

```env
GEMINI_API_KEY=your_gemini_api_key
OPENAI_API_KEY=your_openai_api_key
ELEVENLABS_API_KEY=your_elevenlabs_api_key
CLOUDINARY_URL=your_cloudinary_url
DATABASE_URL=your_database_url
```

The actual supported variables and provider settings are documented in `.env.example`.

Do not commit `.env` or real API credentials to GitHub.

---

## Provider Fallbacks

VoiceOPD uses configurable providers to reduce dependence on a single external service.

| Capability | Primary provider | Alternative |
|---|---|---|
| AI note generation and Q&A | Gemini / OpenAI | Template-based workflow |
| Speech-to-text | ElevenLabs Scribe | Local Whisper |
| Text-to-speech | ElevenLabs | Local Piper / device-native voice |
| Database | PostgreSQL / Supabase | PGlite for local operation |
| File storage | Cloudinary | Local disk |

Alternative providers may require configuration. Their availability does not imply automatic production failover for every service.

---

## Local Development

### Requirements

- Node.js
- npm
- Docker (for local speech services, if required)

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### Useful Commands

```bash
npm run build
npm run start
npm run lint
npm test
npm run smoke
```

---

## Docker Configuration

The repository includes a `docker-compose.yml` file.

Start:

```bash
docker compose up --build
```

Run in the background:

```bash
docker compose up -d --build
```

View logs:

```bash
docker compose logs -f
```

Stop:

```bash
docker compose down
```

The application is exposed on port `3000` and serves the VoiceOPD application rather than a default web-server page.

---

## Project Structure

```text
voiceopd-india-runs-on-voice/
│
├── app/                  # Application routes and pages
├── components/           # Reusable UI components
├── lib/                  # Application logic and utilities
│   ├── pipeline/         # Processing and safety workflows
│   ├── providers/        # AI, speech and storage providers
│   └── config/           # Provider configuration
├── locales/              # Language resources
├── prompts/              # AI prompt templates
├── public/               # Static assets
├── scripts/              # Utility and test scripts
├── seed/                 # Demo data
├── tests/                # Automated tests
├── docs/                 # Project documentation
│
├── .env.example          # Environment variable template
├── Dockerfile
├── docker-compose.yml
├── package.json
└── README.md
```

---

## Implementation and Hackathon Submission

VoiceOPD is an original application built for the India Runs on Voice hackathon.

The repository contains the application implementation, including its doctor and patient workflows, processing logic, provider integrations, configuration and supporting components.

The application is not just a static landing page or a starter-template demonstration.

The source code is available publicly for review.

---

## Current Limitations

- OTP-based authentication requires further integration.
- Automated WhatsApp delivery requires further integration.
- ABHA integration is planned.
- Fully offline Indian-language processing requires further development.
- External AI capabilities require provider credentials.
- Clinical validation and patient pilots have not yet been conducted.

VoiceOPD is an experimental prototype, not a replacement for professional medical judgment or emergency medical services.

---

## Team

**VoiceOPD**

- Prathamesh
- Karan
- Aditya

**Hackathon:** India Runs on Voice — Scaler × Wispr Flow

**Repository:**  
https://github.com/Prathamesh9284/voiceopd-india-runs-on-voice

---

**The doctor's voice goes home with the patient. The patient's voice comes back to the doctor.**
