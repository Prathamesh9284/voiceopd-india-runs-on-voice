import { describe, expect, it } from 'vitest';
import { readInput } from '@/lib/http/request';

const formRequest = (form) => new Request('http://x/api', { method: 'POST', body: form });

describe('readInput', () => {
  it('prefers typed text', async () => {
    const form = new FormData();
    form.append('text', '  hello ');
    await expect(readInput(formRequest(form))).resolves.toEqual({ text: 'hello' });
  });

  it('accepts a supported audio file and strips codec parameters', async () => {
    const form = new FormData();
    form.append('audio', new Blob(['abc'], { type: 'audio/webm;codecs=opus' }), 'a.webm');
    const input = await readInput(formRequest(form));
    expect(input.audio.mime).toBe('audio/webm');
    expect(input.audio.buffer.toString()).toBe('abc');
  });

  it('rejects unsupported audio types', async () => {
    const form = new FormData();
    form.append('audio', new Blob(['x'], { type: 'video/avi' }), 'a.avi');
    await expect(readInput(formRequest(form))).rejects.toMatchObject({ code: 'bad_audio' });
  });
});
