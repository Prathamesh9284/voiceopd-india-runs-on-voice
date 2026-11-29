'use client';

import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import ChartEmpty from '@/components/doctor/metrics/ChartEmpty';

const config = { value: { label: 'Questions' } };
const COLORS = { Answered: 'var(--primary)', Saved: 'var(--warning)', Warning: 'var(--destructive)' };

// Patient question outcomes. `outcomes` is { answered, saved, warning }.
export default function QuestionsChart({ outcomes }) {
  const data = [
    { name: 'Answered', value: outcomes.answered },
    { name: 'Saved', value: outcomes.saved },
    { name: 'Warning', value: outcomes.warning },
  ];
  if (data.every((d) => d.value === 0)) return <ChartEmpty>No questions yet.</ChartEmpty>;
  return (
    <ChartContainer config={config} className="aspect-auto h-[180px] w-full">
      <BarChart data={data} margin={{ left: 4, right: 4, top: 16 }}>
        <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis hide />
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <Bar dataKey="value" radius={5} barSize={44}>
          <LabelList dataKey="value" position="top" className="fill-muted-foreground" fontSize={12} />
          {data.map((d) => (
            <Cell key={d.name} fill={COLORS[d.name]} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
