// "2026-12-28" -> "28 December 2026", which reads naturally when spoken aloud.
const spokenDate = (isoDate) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

const TIMES = [
  ['morning', 'in the morning'],
  ['noon', 'at noon'],
  ['evening', 'in the evening'],
  ['night', 'at night'],
];
const joinWords = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words.join(''));

// True when the doctor ticked a time of day or "only when needed", so a dose chart can be shown.
export const hasSchedule = (m) => m.asNeeded || TIMES.some(([key]) => m[key]);

// The ticks as words: "in the morning and at night, after food, for 5 days".
export function scheduleWords(m) {
  if (m.asNeeded) return 'only when needed';
  return [
    joinWords(TIMES.filter(([key]) => m[key]).map(([, words]) => words)),
    m.beforeFood && 'before food',
    m.afterFood && 'after food',
    m.days && `for ${m.days} days`,
  ]
    .filter(Boolean)
    .join(', ');
}

// What the chart cannot show: the amount per dose and any special instruction.
const chartNotes = (m) => [m.dose, m.instructions].filter(Boolean).join(', ');

// Template explanation used when no AI provider is available. It restates the approved
// note only, so it is safe to show and play to the patient. The spoken text is built
// from the sections so the two can never disagree.
export function buildExplanation(note, name) {
  const sections = {
    diagnosis: note.diagnosis,
    medicines: note.medicines.map((m) => ({ name: m.name, instructions: chartNotes(m) })),
    advice: note.advice,
    warningSigns: note.warningSigns,
    followUp: note.followUpDate ? `Please come back on ${spokenDate(note.followUpDate)}.` : '',
  };

  const parts = [`Hello ${name}.`];
  if (sections.diagnosis) parts.push(`Your doctor found: ${sections.diagnosis}.`);
  for (const m of note.medicines) parts.push(`Take ${[m.name, m.dose, scheduleWords(m), m.instructions].filter(Boolean).join(', ')}.`);
  if (sections.advice) parts.push(sections.advice);
  if (sections.warningSigns.length) {
    parts.push(`Get medical care immediately if you notice: ${sections.warningSigns.join(', ')}.`);
  }
  if (sections.followUp) parts.push(sections.followUp);

  return { text: parts.join(' '), sections };
}
