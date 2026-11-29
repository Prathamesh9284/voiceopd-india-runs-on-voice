'use client';

import { Cell, Pie, PieChart } from 'recharts';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import ChartEmpty from '@/components/doctor/metrics/ChartEmpty';

const config = {
  draft: { label: 'Draft', color: 'var(--warning)' },
  approved: { label: 'Approved', color: 'var(--primary)' },
  sent: { label: 'Sent', color: 'var(--accent)' },
};

// Breakdown of note statuses. `status` is { draft, approved, sent }.
export default function NoteStatusChart({ status }) {
  const data = [
    { key: 'draft', value: status.draft },
    { key: 'approved', value: status.approved },
    { key: 'sent', value: status.sent },
  ];
  if (data.every((d) => d.value === 0)) return <ChartEmpty>No notes yet.</ChartEmpty>;
  return (
    <ChartContainer config={config} className="mx-auto aspect-square h-[180px]">
      <PieChart>
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <Pie data={data} dataKey="value" nameKey="key" innerRadius={45} outerRadius={70} strokeWidth={2}>
          {data.map((d) => (
            <Cell key={d.key} fill={`var(--color-${d.key})`} name={config[d.key].label} />
          ))}
        </Pie>
        <ChartLegend content={<ChartLegendContent />} />
      </PieChart>
    </ChartContainer>
  );
}
