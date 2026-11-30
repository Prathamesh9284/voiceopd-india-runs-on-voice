import { afterEach, describe, expect, it, vi } from 'vitest';
import * as gemini from '@/lib/providers/ai/gemini';
import { chainFor } from '@/lib/providers/registry';

describe('gemini provider', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends the prompt as JSON mode and returns the text', async () => {
    process.env.GEMINI_API_KEY = 'g-key';
    let sent;
    vi.stubGlobal('fetch', vi.fn(async (url, init) => {
      sent = { url, headers: init.headers, body: JSON.parse(init.body) };
      return Response.json({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] });
    }));
    await expect(gemini.generate({ system: 'sys', user: 'hello' })).resolves.toBe('{"ok":true}');
    expect(sent.url).toContain(':generateContent');
    expect(sent.headers['x-goog-api-key']).toBe('g-key');
    expect(sent.body.generationConfig.responseMimeType).toBe('application/json');
    expect(sent.body.systemInstruction.parts[0].text).toBe('sys');
  });

  it('fails clearly when the response is blocked', async () => {
    process.env.GEMINI_API_KEY = 'g-key';
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ promptFeedback: { blockReason: 'SAFETY' } })));
    await expect(gemini.generate({ system: 's', user: 'u' })).rejects.toThrow('SAFETY');
  });

  it('is tried first, then OpenAI, then the template fallback', () => {
    expect(chainFor('ai').status().map((p) => p.id)).toEqual(['gemini', 'openai', 'mock']);
  });
});
