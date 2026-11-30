import { describe, expect, it, vi } from 'vitest';
import { HttpError, withRetry } from '@/lib/providers/http';

describe('withRetry', () => {
  it('retries a busy service (503) and returns once it answers', async () => {
    const call = vi.fn().mockRejectedValueOnce(new HttpError(503, 'busy')).mockResolvedValueOnce('ok');
    await expect(withRetry(call, { retries: 2, delayMs: 1 })).resolves.toBe('ok');
    expect(call).toHaveBeenCalledTimes(2);
  });

  it('gives up after the configured retries', async () => {
    const call = vi.fn().mockRejectedValue(new HttpError(503, 'busy'));
    await expect(withRetry(call, { retries: 2, delayMs: 1 })).rejects.toThrow('busy');
    expect(call).toHaveBeenCalledTimes(3);
  });

  it('does not retry errors that will not go away (400)', async () => {
    const call = vi.fn().mockRejectedValue(new HttpError(400, 'bad request'));
    await expect(withRetry(call, { retries: 2, delayMs: 1 })).rejects.toThrow('bad request');
    expect(call).toHaveBeenCalledTimes(1);
  });
});
