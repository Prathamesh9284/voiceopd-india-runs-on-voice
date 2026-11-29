// Honest capability facts — not fabricated usage metrics. These describe what the product
// does, framed as a quick reassurance band under the hero.
const FACTS = [
  { value: '22+', label: 'Indian languages supported' },
  { value: '0', label: 'apps for patients to install' },
  { value: '100%', label: 'doctor-approved before sending' },
  { value: '24/7', label: 'patients can listen and ask' },
];

export default function HomeStats() {
  return (
    <section className="border-y bg-card/40">
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-px overflow-hidden px-4 py-10 sm:grid-cols-4 sm:gap-8">
        {FACTS.map((f) => (
          <div key={f.label} className="px-2 text-center">
            <p className="font-display text-3xl text-primary sm:text-4xl">{f.value}</p>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{f.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
