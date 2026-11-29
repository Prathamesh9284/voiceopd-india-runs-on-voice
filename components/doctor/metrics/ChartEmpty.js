import { ChartNoAxesColumn } from 'lucide-react';

// Consistent, quiet empty state for a chart card with no data in range.
export default function ChartEmpty({ children }) {
  return (
    <div className="flex h-[180px] flex-col items-center justify-center gap-2 text-muted-foreground">
      <ChartNoAxesColumn className="size-6 opacity-50" />
      <p className="text-sm">{children}</p>
    </div>
  );
}
