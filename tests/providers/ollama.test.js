import { afterEach, describe, expect, it, vi } from 'vitest';
import { createKeyPool } from '@/lib/providers/ai/keyPool';

describe('createKeyPool', () => {
  it('rotates keys and skips benched keys until their cooldown ends', () => {
    let now = 0;
    const pool = createKeyPool(['k1', 'k2'], 1000, () => now);
    expect(pool.take()).toBe('k1');
    pool.bench('k2');
    expect(pool.take()).toBe('k1');
    now = 1000;
    expect(pool.take()).toBe('k2');
  });

  it('returns undefined when every key is cooling down', () => {
    const pool = createKeyPool(['k1'], 1000, () => 0);
    pool.bench('k1');
    expect(pool.take()).toBeUndefined();
  });
});

describe('ollama provider', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('moves to the next key when one is rate-limited', async () => {
    vi.resetModules();
    process.env.OLLAMA_API_KEYS = 'k1,k2';
    const used = [];
    vi.stubGlobal('fetch', vi.fn(async (_url, init) => {
      const key = init.headers.Authorization.split(' ')[1];
      used.push(key);
      return key === 'k1' ? new Response('slow down', { status: 429 }) : Response.json({ message: { content: '{"ok":true}' } });
    }));
    const ollama = await import('@/lib/providers/ai/ollama');
    await expect(ollama.generate({ system: 's', user: 'u' })).resolves.toBe('{"ok":true}');
    expect(used).toEqual(['k1', 'k2']);
  });
});
