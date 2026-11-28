import { plainExplanation } from '@/lib/domain/explanation';
import { DEMO } from '@/seed/demo-data';

const emptyNote = (advice) => ({ diagnosis: '', icd10: [], medicines: [], advice, warningSigns: [], followUpDate: '' });

// Deterministic stand-ins for the AI so the whole flow works with no keys.
// They never invent medical content: they reuse demo data or restate the note.
const RESPONDERS = {
  note: ({ transcript }) => {
    if (transcript === DEMO.feverTranscript) return DEMO.feverNote();
    if (transcript === DEMO.diabetesTranscript) return DEMO.diabetesNote();
    return emptyNote(transcript);
  },
  edit: ({ instruction, note }) => {
    const duration = instruction.match(/duration to (.+?)\.?$/i)?.[1];
    if (!duration) return note;
    return { ...note, medicines: note.medicines.map((m) => ({ ...m, duration })) };
  },
  explain: ({ note, patientName }) => ({ text: plainExplanation(note, patientName) }),
  answer: ({ question, note }) => {
    const words = question.toLowerCase();
    const medicine = note.medicines.find((m) => words.includes(m.name.split(' ')[0].toLowerCase()));
    if (!medicine) return { answered: false };
    return { answered: true, answer: `${medicine.name}: ${medicine.dose}, ${medicine.timing}, for ${medicine.duration}.` };
  },
  warning: () => ({ warning: false }),
  diary: ({ text }) => ({
    summary: text.slice(0, 140),
    flags: { missedDose: /miss|skip|forgot/i.test(text), worsening: /worse|more pain|not better/i.test(text) },
  }),
};

export function mockAiResponse(task, input) {
  const respond = RESPONDERS[task];
  if (!respond) throw new Error(`mock AI has no response for task "${task}"`);
  return respond(input);
}
