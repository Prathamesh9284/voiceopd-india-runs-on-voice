import { Mic } from 'lucide-react';
import Link from 'next/link';

export default function HomeFooter() {
  return (
    <footer className="border-t bg-card/40">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row">
        <Link href="/" className="flex items-center gap-2 font-medium text-foreground">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Mic className="size-3.5" />
          </span>
          <span className="font-display">VoiceOPD</span>
        </Link>
        <p>Built for India Runs on Voice · Healthcare</p>
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </div>
    </footer>
  );
}
