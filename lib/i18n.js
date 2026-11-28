import { fillTemplate } from '@/lib/domain/template';
import en from '@/locales/en.json';
import hi from '@/locales/hi.json';

const LOCALES = { en, hi };

// Falls back to English for missing keys, so a partial translation never shows raw keys.
export function t(lang, key, vars = {}) {
  const text = LOCALES[lang]?.[key] ?? en[key] ?? key;
  return fillTemplate(text, vars);
}
