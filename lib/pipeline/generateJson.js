import { getConfig } from '@/lib/config/app.config';
import { withRetry } from '@/lib/providers/http';
import { chainFor } from '@/lib/providers/registry';
import { loadPrompt } from './prompts';

function parse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

// Runs an AI task through the provider chain. Output that fails the schema gets one
// repair attempt on the same provider; after that the chain moves to the next provider.
export async function generateJson(task, input, schema) {
  const system = loadPrompt(task);
  const user = JSON.stringify(input);
  const { retries, retryDelayMs } = getConfig().ai;
  const { provider, result } = await chainFor('ai').run(async (ai) => {
    const generate = (prompt) => withRetry(() => ai.generate({ task, system, user: prompt, input }), { retries, delayMs: retryDelayMs });
    const first = schema.safeParse(parse(await generate(user)));
    if (first.success) return first.data;
    const repair = `${user}\n\nYour previous reply was not valid (${first.error.message}). Reply with valid JSON only.`;
    const second = schema.safeParse(parse(await generate(repair)));
    if (second.success) return second.data;
    throw new Error(`invalid ${task} output`);
  });
  return { data: result, provider };
}
