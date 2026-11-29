'use client';

import { Bar, BarChart, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

const config = { count: { label: 'Patients', color: 'var(--primary)' } };

// Patient language distribution. `mix` is [{ code, name, count }], highest first.
export default function LanguageMixChart({ mix }) {
  if (!mix.length) return <p className="py-8 text-center text-sm text-muted-foreground">No patients yet.</p>;
  return (
    <ChartContainer config={config} className="aspect-auto h-[180px] w-full">
      <BarChart data={mix} layout="vertical" margin={{ left: 8, right: 16 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={72} />
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <Bar dataKey="count" fill="var(--color-count)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}
