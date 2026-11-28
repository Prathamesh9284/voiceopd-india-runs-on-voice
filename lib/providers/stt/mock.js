import { DEMO } from '@/seed/demo-data';

// Fixed sample speech per purpose, so every voice step can be demonstrated without a speech service.
const SAMPLE_SPEECH = {
  consultation: DEMO.feverTranscript,
  edit: 'Change the duration to five days.',
  question: 'Can I take the tablet with milk?',
  diary: 'Sugar was 180 today, I missed the night tablet.',
};

export const id = 'mock';
export const isConfigured = () => true;

export async function transcribe({ purpose }) {
  return SAMPLE_SPEECH[purpose] ?? '';
}
