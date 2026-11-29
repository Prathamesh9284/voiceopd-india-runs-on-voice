import { ShieldCheck } from 'lucide-react';

export default function HomeSafety() {
  return (
    <section className="border-t bg-card/40 py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <ShieldCheck className="size-6" />
        </span>
        <h2 className="mt-5 font-display text-2xl tracking-tight text-foreground sm:text-3xl">Safe by design</h2>
        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          Nothing reaches a patient until the doctor reviews and approves it. Answers to patient questions come only
          from the approved note — never invented. VoiceOPD does not monitor emergencies; when a patient reports a
          warning sign, it tells them to seek urgent care and alerts the clinic.
        </p>
      </div>
    </section>
  );
}
