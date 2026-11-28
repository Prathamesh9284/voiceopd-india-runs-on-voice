'use client';

import { Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Plays stored audio when there is some; otherwise the phone reads the text aloud.
export default function SpeakButton({ url, text, lang, label, variant = 'outline' }) {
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
    <Button variant={variant} onClick={speak}>
      <Volume2 />
      {label}
    </Button>
  );
}
