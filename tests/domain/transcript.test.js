import { describe, expect, it } from 'vitest';
import { speakerTurns } from '@/lib/domain/transcript';

const w = (text, speaker_id, type = 'word') => ({ text, speaker_id, type });
const gap = (speaker_id) => w(' ', speaker_id, 'spacing');

describe('speakerTurns', () => {
  it('writes one line per turn, numbering speakers in the order they speak', () => {
    const words = [
      w('Namaste.', 'speaker_3'), gap('speaker_3'),
      w('Fever', 'speaker_0'), gap('speaker_0'), w('hai.', 'speaker_0'), gap('speaker_0'),
      w('Paracetamol', 'speaker_3'), gap('speaker_3'), w('lijiye.', 'speaker_3'),
    ];
    expect(speakerTurns(words)).toBe('Speaker 1: Namaste.\nSpeaker 2: Fever hai.\nSpeaker 1: Paracetamol lijiye.');
  });

  it('skips audio events and keeps unlabelled words with the current speaker', () => {
    const words = [w('Hello', 'speaker_0'), w('(cough)', 'speaker_1', 'audio_event'), gap(null), w('doctor', null)];
    expect(speakerTurns(words)).toBe('Speaker 1: Hello doctor');
  });

  it('returns null when nothing is diarized, so the plain text is used', () => {
    expect(speakerTurns([w('Hello', undefined)])).toBeNull();
    expect(speakerTurns()).toBeNull();
  });
});
