import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { postJson } from '@/lib/providers/http';
import { createKeyPool } from './keyPool';

// Status codes that mean "this key is used up or not allowed", so another key may still work.
const KEY_EXHAUSTED = new Set([401, 402, 403, 429]);

let pool;
let poolKeys = '';

function keyPool() {
  const keys = getEnv().ollamaApiKeys;
  if (!pool || keys.join(',') !== poolKeys) {
    pool = createKeyPool(keys, getConfig().ai.ollama.keyCooldownMs);
    poolKeys = keys.join(',');
  }
  return pool;
}

export const id = 'ollama';
export const isConfigured = () => getEnv().ollamaApiKeys.length > 0;

export async function generate({ system, user }) {
  const { ollama, timeoutMs } = getConfig().ai;
  const keys = keyPool();
  for (let attempt = 0; attempt < keys.size; attempt += 1) {
    const key = keys.take();
    if (!key) break;
    try {
      const data = await postJson(
        `${ollama.baseUrl}/api/chat`,
        {
          model: ollama.model,
          stream: false,
          format: 'json',
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        },
        { Authorization: `Bearer ${key}` },
        timeoutMs,
      );
      return data.message.content;
    } catch (err) {
      if (!KEY_EXHAUSTED.has(err.status)) throw err;
      keys.bench(key);
    }
  }
  throw new Error('all Ollama keys are exhausted or resting');
}
