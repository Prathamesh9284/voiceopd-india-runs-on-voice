import { AppError } from '@/lib/http/errors';

// Tries providers in configured order, skipping any without keys, so a missing or
// failing service degrades to the next one instead of breaking the request.
export function createChain(kind, providers) {
  return {
    status() {
      return providers.map((p) => ({ id: p.id, configured: p.isConfigured() }));
    },
    isConfigured(id) {
      return providers.some((p) => p.id === id && p.isConfigured());
    },
    async run(call, accepts = () => true) {
      const failures = [];
      for (const provider of providers) {
        if (!provider.isConfigured() || !(await accepts(provider))) continue;
        try {
          return { provider: provider.id, result: await call(provider) };
        } catch (err) {
          failures.push(`${provider.id}: ${err.message}`);
          console.warn(`[voiceopd] ${kind} provider "${provider.id}" failed: ${err.message}`);
        }
      }
      const detail = failures.length ? failures.join(' | ') : 'none is configured';
      throw new AppError('provider_unavailable', `No ${kind} service could handle this (${detail}).`, 503);
    },
  };
}
