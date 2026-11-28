// Template explanation used when no AI provider is available; it restates the
// approved note only, so it is safe to play to the patient.
export function plainExplanation(note, name) {
  const parts = [`Hello ${name}.`];
  if (note.diagnosis) parts.push(`Your doctor found: ${note.diagnosis}.`);
  for (const m of note.medicines) {
    parts.push(`Take ${m.name}, ${m.dose}, ${m.timing}, for ${m.duration}.`);
  }
  if (note.advice) parts.push(note.advice);
  if (note.warningSigns.length) {
    parts.push(`Get medical care immediately if you notice: ${note.warningSigns.join(', ')}.`);
  }
  if (note.followUpDate) parts.push(`Please come back on ${note.followUpDate}.`);
  return parts.join(' ');
}
