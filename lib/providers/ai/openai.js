import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { postJson } from '@/lib/providers/http';

export const id = 'openai';
export const isConfigured = () => Boolean(getEnv().openaiApiKey);

export async function generate({ system, user }) {
  const { openai, timeoutMs } = getConfig().ai;
  const data = await postJson(
    `${openai.baseUrl}/chat/completions`,
    {
      model: openai.model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    },
    { Authorization: `Bearer ${getEnv().openaiApiKey}` },
    timeoutMs,
  );
  return data.choices[0].message.content;
}
