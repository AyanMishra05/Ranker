import { cn } from "@/lib/utils";

interface BarItem {
  label: string;
  value: number;
  displayValue?: string;
  colorClassName?: string;
  suffix?: React.ReactNode;
}

export function BarList({ items, unit = "" }: { items: BarItem[]; unit?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <div key={item.label} className="space-y-1">
          <div className="flex items-center justify-between text-sm gap-2">
            <span className="truncate flex items-center gap-1.5">{item.label} {item.suffix}</span>
            <span className="shrink-0 font-medium tabular-nums text-foreground">
              {item.displayValue ?? `${item.value}${unit}`}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div
              className={cn("h-full rounded-full", item.colorClassName ?? "bg-primary")}
              style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
