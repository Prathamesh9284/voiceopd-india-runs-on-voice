// Round-robin over API keys; a key that hit a limit rests for `cooldownMs`.
export function createKeyPool(keys, cooldownMs, now = () => Date.now()) {
  const restingUntil = new Map();
  let next = 0;
  return {
    size: keys.length,
    take() {
      for (let i = 0; i < keys.length; i += 1) {
        const index = (next + i) % keys.length;
        if ((restingUntil.get(keys[index]) ?? 0) <= now()) {
          next = (index + 1) % keys.length;
          return keys[index];
        }
      }
      return undefined;
    },
    bench(key) {
      restingUntil.set(key, now() + cooldownMs);
    },
  };
}
