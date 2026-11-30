import { CalendarDays, Check, Moon, Sun, Sunrise, Sunset, Utensils, UtensilsCrossed, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const TIMES = [
  ['morning', Sunrise],
  ['noon', Sun],
  ['evening', Sunset],
  ['night', Moon],
];
const FOOD = [
  ['beforeFood', UtensilsCrossed],
  ['afterFood', Utensils],
];

// A tick or a cross, so the chart can be read without reading words.
function Mark({ yes, label }) {
  const Icon = yes ? Check : X;
  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        'flex size-7 items-center justify-center rounded-full',
        yes ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground/60',
      )}
    >
      <Icon className="size-4" strokeWidth={3} />
    </span>
  );
}

function Cell({ icon: Icon, label, children }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-md border p-2 text-center">
      <Icon className="size-5 text-primary" />
      <span className="text-xs leading-tight text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

// When and how to take one medicine, from the doctor-approved note.
export default function DoseChart({ medicine, lang }) {
  if (medicine.asNeeded) {
    return <Badge variant="secondary">{t(lang, 'patient.asNeeded')}</Badge>;
  }
  const yesNo = (key) => `${t(lang, `patient.${key}`)}: ${medicine[key] ? '✓' : '✗'}`;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 gap-1.5">
        {TIMES.map(([key, icon]) => (
          <Cell key={key} icon={icon} label={t(lang, `patient.${key}`)}>
            <Mark yes={medicine[key]} label={yesNo(key)} />
          </Cell>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {FOOD.map(([key, icon]) => (
          <Cell key={key} icon={icon} label={t(lang, `patient.${key}`)}>
            <Mark yes={medicine[key]} label={yesNo(key)} />
          </Cell>
        ))}
        {medicine.days && (
          <Cell icon={CalendarDays} label={t(lang, 'patient.days')}>
            <span className="flex h-7 items-center text-lg font-semibold">{medicine.days}</span>
          </Cell>
        )}
      </div>
    </div>
  );
}
