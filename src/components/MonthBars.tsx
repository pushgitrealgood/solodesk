import { money0 } from "@/lib/format";

/** Money in vs out by tax-year month, as simple bars. */
export function MonthBars({ months }: { months: { key: string; name: string; income: number; expenses: number }[] }) {
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expenses]));
  return (
    <div>
      <div className="flex h-36 items-end gap-1.5 sm:gap-2.5">
        {months.map((m) => (
          <div key={m.key} className="flex h-full flex-1 flex-col justify-end" title={`${m.name}: in ${money0(m.income)}, out ${money0(m.expenses)}`}>
            <div className="flex h-full items-end justify-center gap-0.5">
              <div className="w-1/2 max-w-3 rounded-t bg-good" style={{ height: `${(m.income / max) * 100}%` }} />
              <div className="w-1/2 max-w-3 rounded-t bg-warn/70" style={{ height: `${(m.expenses / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 sm:gap-2.5">
        {months.map((m) => (
          <div key={m.key} className="flex-1 text-center text-[10px] font-medium text-muted sm:text-xs">
            {m.name}
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-good" /> Money in
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-warn/70" /> Money out
        </span>
      </div>
    </div>
  );
}
