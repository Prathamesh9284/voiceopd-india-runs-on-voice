// The only module that reads secrets from process.env. Values containing "your-"
// come from .env.example placeholders and are treated as unset.
const PLACEHOLDER = /your-/i;

function read(name) {
  const value = process.env[name]?.trim();
  return value && !PLACEHOLDER.test(value) ? value : undefined;
}

export function getEnv() {
  const dataDir = read('DATA_DIR') || './data';
  return {
    databaseUrl: read('DATABASE_URL'),
    pgliteDir: read('PGLITE_DIR') || `${dataDir}/pglite`,
    dataDir,
    sessionSecret: read('SESSION_SECRET'),
    openaiApiKey: read('OPENAI_API_KEY'),
    geminiApiKey: read('GEMINI_API_KEY'),
    ollamaApiKeys: (read('OLLAMA_API_KEYS') || '')
      .split(',')
      .map((key) => key.trim())
      .filter((key) => key && !PLACEHOLDER.test(key)),
    elevenlabsApiKey: read('ELEVENLABS_API_KEY'),
    cloudinaryUrl: read('CLOUDINARY_URL'),
    whisperUrl: read('WHISPER_URL'),
    piperUrl: read('PIPER_URL'),
    demoLogin: read('DEMO_LOGIN') !== 'off',
  };
}
