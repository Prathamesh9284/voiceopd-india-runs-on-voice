'use client';

import { Bar, BarChart, LabelList, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import ChartEmpty from '@/components/doctor/metrics/ChartEmpty';

const config = { count: { label: 'Patients', color: 'var(--primary)' } };

// Patient language distribution. `mix` is [{ code, name, count }], highest first.
export default function LanguageMixChart({ mix }) {
  if (!mix.length) return <ChartEmpty>No patients yet.</ChartEmpty>;
  return (
    <ChartContainer config={config} className="aspect-auto h-[180px] w-full">
      <BarChart data={mix} layout="vertical" margin={{ left: 8, right: 24 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={76} />
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <Bar dataKey="count" fill="var(--color-count)" radius={5} barSize={18}>
          <LabelList dataKey="count" position="right" className="fill-muted-foreground" fontSize={12} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
