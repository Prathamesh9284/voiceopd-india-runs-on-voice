import { describe, expect, it } from 'vitest';
import { createChain } from '@/lib/providers/chain';

const provider = (id, configured, impl = () => id) => ({ id, isConfigured: () => configured, impl });

describe('createChain', () => {
  it('skips providers whose keys are not set', async () => {
    const chain = createChain('ai', [provider('a', false), provider('b', true)]);
    await expect(chain.run((p) => p.impl())).resolves.toEqual({ provider: 'b', result: 'b' });
  });

  it('falls through to the next provider when one fails', async () => {
    const failing = provider('a', true, () => { throw new Error('down'); });
    const chain = createChain('ai', [failing, provider('b', true)]);
    expect((await chain.run((p) => p.impl())).provider).toBe('b');
  });

  it('only uses providers the accepts filter allows', async () => {
    const chain = createChain('tts', [provider('a', true), provider('b', true)]);
    expect((await chain.run((p) => p.impl(), (p) => p.id === 'b')).provider).toBe('b');
  });

  it('throws provider_unavailable when nothing can run', async () => {
    const chain = createChain('ai', [provider('a', false)]);
    await expect(chain.run((p) => p.impl())).rejects.toMatchObject({ code: 'provider_unavailable', status: 503 });
  });

  it('reports which providers are configured', () => {
    const chain = createChain('ai', [provider('a', false), provider('b', true)]);
    expect(chain.status()).toEqual([{ id: 'a', configured: false }, { id: 'b', configured: true }]);
    expect(chain.isConfigured('b')).toBe(true);
  });
});
