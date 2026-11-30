// Turns diarized speech-to-text words into one line per speaker turn:
//   Speaker 1: Namaste, aaj kya taklif hai?
//   Speaker 2: Teen din se bukhaar hai.
// Speakers are numbered in the order they first speak. The note prompt works out which one
// is the doctor from what they say, so no one has to label the recording.
// Returns null when the words carry no speaker labels, so callers keep the plain text.
export function speakerTurns(words = []) {
  const spoken = words.filter((w) => w.type !== 'audio_event');
  if (!spoken.some((w) => w.speaker_id)) return null;

  const numbers = new Map();
  const turns = [];
  for (const word of spoken) {
    const speaker = word.speaker_id ?? turns.at(-1)?.speaker;
    if (speaker && !numbers.has(speaker)) numbers.set(speaker, numbers.size + 1);
    const text = word.type === 'spacing' ? ' ' : word.text;
    if (turns.at(-1)?.speaker === speaker) turns.at(-1).text += text;
    else turns.push({ speaker, text });
  }
  return turns
    .map(({ speaker, text }) => ({ speaker, text: text.trim() }))
    .filter(({ text }) => text)
    .map(({ speaker, text }) => `Speaker ${numbers.get(speaker) ?? '?'}: ${text}`)
    .join('\n');
}
