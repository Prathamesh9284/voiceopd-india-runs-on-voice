import { describe, expect, it, vi } from 'vitest';

describe('sessionSecret without SESSION_SECRET', () => {
  it('is shared by separately loaded module copies (as Next.js loads routes and pages)', async () => {
    delete process.env.SESSION_SECRET;
    vi.resetModules();
    const first = (await import('@/lib/config/secrets')).sessionSecret();
    vi.resetModules();
    const second = (await import('@/lib/config/secrets')).sessionSecret();
    expect(first).toHaveLength(64);
    expect(second).toBe(first);
  });

  it('uses SESSION_SECRET when it is set', async () => {
    vi.resetModules();
    const { sessionSecret } = await import('@/lib/config/secrets');
    expect(sessionSecret()).toBe('test-secret');
  });
});
