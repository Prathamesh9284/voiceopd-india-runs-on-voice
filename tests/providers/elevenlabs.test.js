import { afterEach, describe, expect, it, vi } from 'vitest';
import * as stt from '@/lib/providers/stt/elevenlabs';
import * as tts from '@/lib/providers/tts/elevenlabs';

const audio = { buffer: Buffer.from('x'), mime: 'audio/webm' };
const words = [
  { text: 'Namaste', speaker_id: 'speaker_0', type: 'word' },
  { text: ' ', speaker_id: 'speaker_0', type: 'spacing' },
  { text: 'Thank you', speaker_id: 'speaker_1', type: 'word' },
];

function stubStt() {
  const sent = {};
  vi.stubGlobal('fetch', vi.fn(async (url, init) => {
    sent.form = init.body;
    return Response.json({ text: 'Namaste Thank you', words });
  }));
  return sent;
}

describe('elevenlabs speech-to-text', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('diarizes a consultation into speaker turns with Scribe v3', async () => {
    process.env.ELEVENLABS_API_KEY = 'el-key';
    const sent = stubStt();
    await expect(stt.transcribe({ ...audio, purpose: 'consultation' })).resolves.toBe('Speaker 1: Namaste\nSpeaker 2: Thank you');
    expect(sent.form.get('model_id')).toBe('scribe_v3');
    expect(sent.form.get('diarize')).toBe('true');
    expect(sent.form.get('numbers_format')).toBe('digits');
  });

  it('keeps a patient question as plain text', async () => {
    process.env.ELEVENLABS_API_KEY = 'el-key';
    const sent = stubStt();
    await expect(stt.transcribe({ ...audio, purpose: 'question' })).resolves.toBe('Namaste Thank you');
    expect(sent.form.get('diarize')).toBeNull();
  });
});

describe('elevenlabs text-to-speech', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('speaks with the one configured voice and steady voice settings', async () => {
    process.env.ELEVENLABS_API_KEY = 'el-key';
    let sent;
    vi.stubGlobal('fetch', vi.fn(async (url, init) => {
      sent = { url, body: JSON.parse(init.body) };
      return new Response(new Uint8Array([1, 2, 3]));
    }));
    await tts.synthesize({ text: 'नमस्ते' });
    expect(sent.url).toContain('/text-to-speech/OtEfb2LVzIE45wdYe54M');
    expect(sent.body.voice_settings).toEqual({ stability: 0.75, similarity_boost: 0.8 });
  });
});
