import { getConfig } from '@/lib/config/app.config';
import { warningSchema } from '@/lib/schemas';
import { generateJson } from './generateJson';

export function keywordWarning(text, note) {
  const said = text.toLowerCase();
  const signs = [...getConfig().safety.generalEmergencies, ...(note?.warningSigns ?? [])];
  const hit = signs.find((sign) => sign && said.includes(sign.toLowerCase()));
  return hit ? { warning: true, reason: hit } : { warning: false };
}

// Keywords are a backstop that works with no AI. If the AI check itself cannot run,
// callers must not answer the patient (checkFailed), only save for the doctor.
export async function checkWarnings(text, note) {
  const byKeyword = keywordWarning(text, note);
  if (byKeyword.warning) return byKeyword;
  try {
    const { data } = await generateJson(
      'warning',
      { text, warningSigns: note?.warningSigns ?? [], generalEmergencies: getConfig().safety.generalEmergencies },
      warningSchema,
    );
    return data.warning ? { warning: true, reason: data.reason || 'warning sign' } : { warning: false };
  } catch {
    return { warning: false, checkFailed: true };
  }
}
