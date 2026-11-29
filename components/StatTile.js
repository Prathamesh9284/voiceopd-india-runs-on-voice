import { Card, CardContent } from '@/components/ui/card';

// One headline number + label. `variant="warning"` tints the number amber.
export default function StatTile({ value, label, variant }) {
  return (
    <Card className="py-4">
      <CardContent className="px-4">
        <p className={`text-2xl font-semibold leading-none ${variant === 'warning' ? 'text-[color:var(--warning)]' : 'text-foreground'}`}>{value}</p>
        <p className="mt-1.5 text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
