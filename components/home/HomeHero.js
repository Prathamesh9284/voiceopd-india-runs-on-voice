import Link from 'next/link';
import { Button } from '@/components/ui/button';

// A calm, static waveform strip — the product's signature motif. Bars breathe gently via
// CSS; the animation is disabled under prefers-reduced-motion (see globals.css).
const BARS = [14, 26, 40, 22, 34, 18, 44, 28, 14, 36, 20, 30, 24, 38, 16, 32];

export default function HomeHero() {
  return (
    <section className="relative overflow-hidden">
      {/* Soft mint glow behind the hero — subtle, brand-tinted, not a gradient slab. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_60%_at_50%_0%,var(--accent)_0%,transparent_70%)] opacity-60"
      />
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-24">
        <span className="inline-flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground">
          <span className="size-1.5 rounded-full bg-primary" />
          India runs on voice · Healthcare
        </span>
        <h1 className="mt-5 font-display text-4xl leading-tight tracking-tight text-foreground sm:text-5xl">
          From the doctor&rsquo;s voice
          <br />
          to the patient&rsquo;s understanding
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
          Doctors speak naturally. Patients hear their prescription explained in their own language, ask questions by
          voice, and keep a simple health diary. Warning signs reach the clinic.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/login">Get started</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="#how">See how it works</Link>
          </Button>
        </div>
        <div className="mt-14 flex items-end justify-center gap-1.5" aria-hidden="true">
          {BARS.map((h, i) => (
            <span
              key={i}
              className="w-1.5 rounded-full bg-primary/80 motion-safe:animate-[wave_1.6s_ease-in-out_infinite]"
              style={{ height: `${h}px`, animationDelay: `${i * 90}ms` }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
