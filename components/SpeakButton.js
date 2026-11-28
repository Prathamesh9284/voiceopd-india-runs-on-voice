'use client';

import { Button } from '@/components/ui';

// Plays stored audio when there is some; otherwise the phone reads the text aloud.
export default function SpeakButton({ url, text, lang, label }) {
  function speak() {
    if (url) {
      new Audio(url).play();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = `${lang}-IN`;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }
  return (
    <Button variant="secondary" onClick={speak}>
      ▶ {label}
    </Button>
  );
}
