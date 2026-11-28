import { getConfig } from '@/lib/config/app.config';
import * as gemini from './ai/gemini';
import * as aiMock from './ai/mock';
import * as ollama from './ai/ollama';
import * as openai from './ai/openai';
import { createChain } from './chain';
import * as cloudinary from './storage/cloudinary';
import * as localStorage from './storage/local';
import * as elevenStt from './stt/elevenlabs';
import * as sttMock from './stt/mock';
import * as whisperLocal from './stt/whisperLocal';
import * as browserTts from './tts/browser';
import * as elevenTts from './tts/elevenlabs';
import * as piperLocal from './tts/piperLocal';

const PROVIDERS = {
  ai: { openai, gemini, ollama, mock: aiMock },
  stt: { elevenlabs: elevenStt, 'whisper-local': whisperLocal, mock: sttMock },
  tts: { elevenlabs: elevenTts, 'piper-local': piperLocal, browser: browserTts },
  storage: { cloudinary, local: localStorage },
};

export function chainFor(kind) {
  const table = PROVIDERS[kind];
  const ordered = getConfig()[kind].providers.map((id) => {
    if (!table[id]) throw new Error(`Unknown ${kind} provider "${id}" in config`);
    return table[id];
  });
  return createChain(kind, ordered);
}

export function providerStatus() {
  return Object.fromEntries(Object.keys(PROVIDERS).map((kind) => [kind, chainFor(kind).status()]));
}
