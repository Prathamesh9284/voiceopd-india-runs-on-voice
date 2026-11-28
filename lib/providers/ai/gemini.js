import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { postJson } from '@/lib/providers/http';

export const id = 'gemini';
export const isConfigured = () => Boolean(getEnv().geminiApiKey);

export async function generate({ system, user }) {
  const { gemini, timeoutMs } = getConfig().ai;
  const data = await postJson(
    `${gemini.baseUrl}/models/${gemini.model}:generateContent`,
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { responseMimeType: 'application/json' },
    },
    { 'x-goog-api-key': getEnv().geminiApiKey },
    timeoutMs,
  );
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('');
  if (!text) throw new Error(`Gemini returned no text (${data.promptFeedback?.blockReason ?? 'no candidates'})`);
  return text;
}
