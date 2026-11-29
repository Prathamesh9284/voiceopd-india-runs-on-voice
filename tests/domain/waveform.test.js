import { describe, expect, it } from 'vitest';
import { barsFromLevels, PLACEHOLDER_BARS } from '@/lib/domain/waveform';

describe('barsFromLevels', () => {
  it('returns the requested number of bars', () => {
    expect(barsFromLevels([0.1, 0.9, 0.5], 24)).toHaveLength(24);
  });
  it('clamps every bar to the 0.08..1 range', () => {
    const bars = barsFromLevels([0, 2, -1], 12);
    for (const h of bars) {
      expect(h).toBeGreaterThanOrEqual(0.08);
      expect(h).toBeLessThanOrEqual(1);
    }
  });
  it('falls back to flat placeholder bars when there are no levels', () => {
    expect(barsFromLevels([], 16)).toEqual(PLACEHOLDER_BARS(16));
  });
});
