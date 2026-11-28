// "2026-12-28" -> "28 December 2026", which reads naturally when spoken aloud.
const spokenDate = (isoDate) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

const medicineInstructions = (m) => [m.dose, m.timing, m.duration && `for ${m.duration}`].filter(Boolean).join(', ');

// Template explanation used when no AI provider is available. It restates the approved
// note only, so it is safe to show and play to the patient. The spoken text is built
// from the sections so the two can never disagree.
export function buildExplanation(note, name) {
  const sections = {
    diagnosis: note.diagnosis,
    medicines: note.medicines.map((m) => ({ name: m.name, instructions: medicineInstructions(m) })),
    advice: note.advice,
    warningSigns: note.warningSigns,
    followUp: note.followUpDate ? `Please come back on ${spokenDate(note.followUpDate)}.` : '',
  };

  const parts = [`Hello ${name}.`];
  if (sections.diagnosis) parts.push(`Your doctor found: ${sections.diagnosis}.`);
  for (const m of sections.medicines) parts.push(`Take ${m.name}, ${m.instructions}.`);
  if (sections.advice) parts.push(sections.advice);
  if (sections.warningSigns.length) {
    parts.push(`Get medical care immediately if you notice: ${sections.warningSigns.join(', ')}.`);
  }
  if (sections.followUp) parts.push(sections.followUp);

  return { text: parts.join(' '), sections };
}
