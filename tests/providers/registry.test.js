import { afterEach, describe, expect, it, vi } from 'vitest';
import { effectiveLanguage, fallbackNotices, languageName, speechLanguages } from '@/lib/providers/capabilities';
import { clearLanguageCache } from '@/lib/providers/tts/elevenlabs';
import { chainFor } from '@/lib/providers/registry';
import { fileUrl, putFile, readFile } from '@/lib/providers/storage';
import { verifySignature } from '@/lib/providers/storage/local';

describe('registry with no keys', () => {
  it('uses mock AI, mock STT, browser TTS and local storage', () => {
    const active = (kind) => chainFor(kind).status().filter((p) => p.configured).map((p) => p.id);
    expect(active('ai')).toEqual(['mock']);
    expect(active('stt')).toEqual(['mock']);
    expect(active('tts')).toEqual(['browser']);
    expect(active('storage')).toEqual(['local']);
  });

  it('limits speech to English and reports the fallbacks', async () => {
    expect(await speechLanguages()).toEqual([{ code: 'en', name: 'English' }]);
    expect(await effectiveLanguage('hi')).toBe('en');
    expect(fallbackNotices()).toEqual(['fallback.ai', 'fallback.speech', 'fallback.storage', 'fallback.db']);
  });

  it('rejects an unknown provider id in config', () => {
    process.env.AI_PROVIDERS = 'nope';
    expect(() => chainFor('ai')).toThrow('Unknown ai provider "nope"');
  });
});

describe('ElevenLabs languages', () => {
  const models = [
    { model_id: 'eleven_multilingual_v2', languages: [{ language_id: 'en', name: 'English' }] },
    {
      model_id: 'eleven_v4',
      // ElevenLabs lists alphabetically; the app keeps the allow-list order so English stays the default.
      languages: [
        { language_id: 'as', name: 'Assamese' },
        { language_id: 'en', name: 'English' },
        { language_id: 'fr', name: 'French' },
        { language_id: 'hi', name: 'Hindi' },
      ],
    },
  ];

  afterEach(() => {
    vi.unstubAllGlobals();
    clearLanguageCache();
  });

  it('lists only the Indian languages of the configured model, in allow-list order, fetched once', async () => {
    process.env.ELEVENLABS_API_KEY = 'real-key';
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(models)));
    vi.stubGlobal('fetch', fetchMock);
    expect((await speechLanguages()).map((l) => l.code)).toEqual(['en', 'hi', 'as']);
    expect(await effectiveLanguage('as')).toBe('as');
    expect(await effectiveLanguage('fr')).toBe('en');
    expect(await languageName('as')).toBe('Assamese');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.elevenlabs.io/v1/models');
  });

  it('falls back to the configured list when ElevenLabs cannot be reached', async () => {
    process.env.ELEVENLABS_API_KEY = 'real-key';
    vi.stubGlobal('fetch', vi.fn(async () => new Response('down', { status: 503 })));
    expect((await speechLanguages()).map((l) => l.code)).toEqual(['en', 'hi', 'ta']);
    expect(await languageName('ta')).toBe('Tamil');
  });
});

describe('local storage', () => {
  it('stores, reads back and signs expiring URLs', async () => {
    const ref = await putFile({ buffer: Buffer.from('abc'), mime: 'audio/webm', folder: 'test' });
    expect((await readFile(ref)).toString()).toBe('abc');
    const url = new URL(await fileUrl(ref), 'http://x');
    const [exp, sig] = [url.searchParams.get('exp'), url.searchParams.get('sig')];
    expect(verifySignature(ref, exp, sig)).toBe(true);
    expect(verifySignature(ref, exp, 'tampered')).toBe(false);
    expect(verifySignature(ref, '1', sig)).toBe(false);
  });
});
