import { Check, Loader2 } from 'lucide-react';
import { t } from '@/lib/i18n';

// Reflects the real consultation.processing value — never a faked timer.
const STEPS = [
  { key: 'recorded', label: 'stepper.uploading' },
  { key: 'transcribing', label: 'stepper.transcribing' },
  { key: 'drafting', label: 'stepper.drafting' },
  { key: 'ready', label: 'stepper.ready' },
];
const ORDER = ['recorded', 'transcribing', 'drafting', 'ready'];

export default function ProcessingStepper({ processing }) {
  const current = ORDER.indexOf(processing);
  return (
    <ol className="space-y-3">
      {STEPS.map((step, i) => {
        const done = current > i;
        const active = current === i;
        return (
          <li key={step.key} className="flex items-center gap-3">
            <span
              className={`flex size-6 items-center justify-center rounded-full border text-xs ${
                done
                  ? 'border-primary bg-primary text-primary-foreground'
                  : active
                    ? 'border-primary text-primary'
                    : 'text-muted-foreground'
              }`}
            >
              {done ? <Check className="size-3.5" /> : active ? <Loader2 className="size-3.5 animate-spin" /> : i + 1}
            </span>
            <span className={active ? 'font-medium' : done ? '' : 'text-muted-foreground'}>{t('en', step.label)}</span>
          </li>
        );
      })}
    </ol>
  );
}
