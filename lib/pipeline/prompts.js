import { readFileSync } from 'node:fs';
import path from 'node:path';

const cache = new Map();

export function loadPrompt(task) {
  if (!cache.has(task)) {
    cache.set(task, readFileSync(path.join(process.cwd(), 'prompts', `${task}.txt`), 'utf8'));
  }
  return cache.get(task);
}
