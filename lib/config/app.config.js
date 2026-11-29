// Every tunable behaviour lives here so it can change without touching code.
// Secrets are not here (see env.js). List settings accept comma-separated env overrides.
const list = (value, fallback) =>
  value?.trim() ? value.split(',').map((item) => item.trim()).filter(Boolean) : fallback;

export function getConfig() {
  const e = process.env;
  return {
    ai: {
      providers: list(e.AI_PROVIDERS, ['gemini', 'openai', 'mock']),
      timeoutMs: 45000,
      // A busy provider (for example Gemini's 503 "high demand") is retried before falling back.
      retries: 2,
      retryDelayMs: 1500,
      openai: { baseUrl: 'https://api.openai.com/v1', model: e.OPENAI_MODEL || 'gpt-4o-mini' },
      gemini: {
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
        model: e.GEMINI_MODEL || 'gemini-3.1-flash-lite',
      },
    },
    stt: {
      providers: list(e.STT_PROVIDERS, ['elevenlabs', 'whisper-local', 'mock']),
      timeoutMs: 120000,
      elevenlabs: { model: e.ELEVENLABS_STT_MODEL || 'scribe_v1' },
    },
    tts: {
      providers: list(e.TTS_PROVIDERS, ['elevenlabs', 'piper-local', 'browser']),
      timeoutMs: 60000,
      elevenlabs: {
        baseUrl: 'https://api.elevenlabs.io/v1',
        model: e.ELEVENLABS_TTS_MODEL || 'eleven_v4',
        voiceId: e.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM',
        // Languages are read from ElevenLabs for the model above; this list is used only if that call fails.
        languages: ['en', 'hi', 'ta'],
        languagesCacheMinutes: 360,
        languagesRetryMinutes: 5,
        languagesTimeoutMs: 8000,
      },
      piperLocal: { voice: 'alloy', languages: ['en'] },
    },
    // Patients only ever see these: English plus India's 22 scheduled languages (ISO 639 codes).
    // Each is offered only if the speech model supports it.
    allowedLanguages: [
      'en', 'hi', 'bn', 'te', 'mr', 'ta', 'ur', 'gu', 'kn', 'ml', 'or', 'pa', 'as', 'mai',
      'sat', 'ks', 'ne', 'sd', 'kok', 'doi', 'mni', 'brx', 'sa',
    ],
    storage: {
      providers: list(e.STORAGE_PROVIDERS, ['cloudinary', 'local']),
      folder: 'voiceopd',
      signedUrlTtlSeconds: 900,
    },
    // Display names for the fallback lists; ElevenLabs supplies its own names when its key is set.
    languageNames: {
      en: 'English', hi: 'Hindi', ta: 'Tamil', bn: 'Bengali', te: 'Telugu', mr: 'Marathi', gu: 'Gujarati',
      kn: 'Kannada', ml: 'Malayalam', pa: 'Punjabi', or: 'Odia', as: 'Assamese', ur: 'Urdu', ne: 'Nepali',
    },
    fallbackLanguages: ['en'],
    safety: {
      phoneCheckDigits: 4,
      phoneCheckMaxAttempts: 3,
      linkTokenBytes: 32,
      patientSessionHours: 12,
      generalEmergencies: [
        'chest pain', 'breathless', 'difficulty breathing', 'unconscious', 'fainted',
        'heavy bleeding', 'seizure', 'fits', 'suicidal', 'severe allergic',
      ],
    },
    features: { diary: true, voiceEdit: true, icd10: true, whatsappShare: true },
    clinic: {
      name: e.CLINIC_NAME || 'VoiceOPD Demo Clinic',
      whatsappMessage: 'Hello {name}, your instructions from {clinic} are ready to listen to: {link}',
    },
    demo: { doctorEmail: 'doctor@demo.voiceopd', password: 'demo1234', patientLinkToken: 'demo-patient-link' },
    limits: {
      maxAudioBytes: 25 * 1024 * 1024,
      audioMimeTypes: ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/x-m4a'],
    },
  };
}
