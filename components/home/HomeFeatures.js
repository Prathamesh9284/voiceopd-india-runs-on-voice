import { Globe, Smartphone, Volume2, ShieldAlert } from 'lucide-react';

const FEATURES = [
  { icon: Volume2, title: 'Voice-first, both sides', body: 'Doctors speak; patients listen and reply by voice. No forms, no typing required.' },
  { icon: Globe, title: 'In the patient’s language', body: 'Instructions are explained aloud in the language the patient understands best.' },
  { icon: ShieldAlert, title: 'Warning signs reach the clinic', body: 'Concerning messages are flagged to the doctor so nothing important is missed.' },
  { icon: Smartphone, title: 'No app to install', body: 'Patients open a private, secure link on any phone and start listening.' },
];

export default function HomeFeatures() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-4">
        <h2 className="font-display text-2xl tracking-tight text-foreground sm:text-3xl">Built for how India actually talks</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="flex gap-4 rounded-xl border p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <f.icon className="size-5" />
              </span>
              <div>
                <h3 className="font-medium text-foreground">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
