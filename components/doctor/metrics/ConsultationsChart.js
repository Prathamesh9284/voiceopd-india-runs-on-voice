'use client';

import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

const config = { count: { label: 'Consultations', color: 'var(--primary)' } };
const shortDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

// Consultations per day over the selected range. `series` is [{ date, count }], oldest first.
export default function ConsultationsChart({ series }) {
  const hasData = series.some((d) => d.count > 0);
  if (!hasData) return <p className="py-8 text-center text-sm text-muted-foreground">No consultations in this range yet.</p>;
  return (
    <ChartContainer config={config} className="aspect-auto h-[180px] w-full">
      <AreaChart data={series} margin={{ left: 4, right: 4, top: 4 }}>
        <defs>
          <linearGradient id="fillConsultations" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-count)" stopOpacity={0.3} />
            <stop offset="100%" stopColor="var(--color-count)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} tickFormatter={shortDate} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(v) => shortDate(v)} />} />
        <Area dataKey="count" type="monotone" stroke="var(--color-count)" strokeWidth={2} fill="url(#fillConsultations)" />
      </AreaChart>
    </ChartContainer>
  );
}
