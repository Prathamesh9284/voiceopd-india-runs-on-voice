// Pure helpers for the voice waveform visual. No DOM or audio here so they are testable.
export const PLACEHOLDER_BARS = (count) => Array.from({ length: count }, () => 0.14);

// Maps recent amplitude levels (0..1-ish) to `count` bar heights clamped to a visible range.
// Resamples by picking evenly spaced source levels so any input length maps to `count` bars.
export function barsFromLevels(levels, count) {
  if (!levels.length) return PLACEHOLDER_BARS(count);
  return Array.from({ length: count }, (_, i) => {
    const level = levels[Math.floor((i / count) * levels.length)] ?? 0;
    return Math.min(1, Math.max(0.08, level));
  });
}
