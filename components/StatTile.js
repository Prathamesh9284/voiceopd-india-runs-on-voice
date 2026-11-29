import { Card, CardContent } from '@/components/ui/card';

// Accent styles per tone: the icon chip tint and the number color.
const TONES = {
  default: { chip: 'bg-accent text-accent-foreground', value: 'text-foreground' },
  primary: { chip: 'bg-primary/10 text-primary', value: 'text-foreground' },
  warning: { chip: 'bg-[color:var(--warning)]/15 text-[color:var(--warning)]', value: 'text-[color:var(--warning)]' },
};

// One headline number + label, with an optional leading icon. `tone` tints the icon chip
// (and, for warning, the number) so a tile can signal severity at a glance.
export default function StatTile({ value, label, icon: Icon, tone = 'default' }) {
  const styles = TONES[tone] ?? TONES.default;
  return (
    <Card className="gap-0 py-0 transition-shadow hover:shadow-sm">
      <CardContent className="flex items-center gap-3 px-4 py-4">
        {Icon && (
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${styles.chip}`}>
            <Icon className="size-5" />
          </span>
        )}
        <div className="min-w-0">
          <p className={`text-2xl font-semibold leading-none tracking-tight ${styles.value}`}>{value}</p>
          <p className="mt-1.5 truncate text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
