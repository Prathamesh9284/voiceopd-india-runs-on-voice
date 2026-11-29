import { CheckCircle2, Ear, MessageCircleQuestion, Mic } from 'lucide-react';

const STEPS = [
  { icon: Mic, title: 'Speak', body: 'The doctor records the consultation after the patient agrees.' },
  { icon: CheckCircle2, title: 'Approve', body: 'AI drafts a clear note. The doctor reviews and approves it.' },
  { icon: Ear, title: 'Listen', body: 'The patient hears the instructions aloud in their own language.' },
  { icon: MessageCircleQuestion, title: 'Ask', body: 'The patient asks questions by voice and keeps a health diary.' },
];

export default function HomeSteps() {
  return (
    <section id="how" className="border-t bg-card/40 py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-4">
        <h2 className="font-display text-2xl tracking-tight text-foreground sm:text-3xl">How it works</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <div key={step.title} className="rounded-xl border bg-background p-5">
              <div className="flex items-center gap-2 text-primary">
                <step.icon className="size-5" />
                <span className="text-xs font-medium text-muted-foreground">Step {i + 1}</span>
              </div>
              <h3 className="mt-3 font-medium text-foreground">{step.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
