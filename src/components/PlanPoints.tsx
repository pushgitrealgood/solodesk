import type { PlanPoint } from "@/lib/plans";

/** A plan's ticked list; points with more to say open on click to explain themselves. */
export function PlanPoints({ points, className = "" }: { points: PlanPoint[]; className?: string }) {
  return (
    <ul className={`space-y-1.5 text-sm ${className}`}>
      {points.map((pt) => (
        <li key={pt.text} className="flex gap-2">
          <span className="text-good">✓</span>
          {pt.more ? (
            <details className="group min-w-0 flex-1">
              <summary className="cursor-pointer list-none decoration-edge decoration-dotted underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
                {pt.text.slice(0, pt.text.lastIndexOf(" ") + 1)}
                <span className="whitespace-nowrap">
                  {pt.text.slice(pt.text.lastIndexOf(" ") + 1)}
                  <span className="ml-1 inline-block text-xs text-muted transition group-open:rotate-90" aria-hidden>
                    ›
                  </span>
                </span>
              </summary>
              <p className="mt-1 mb-1.5 text-[13px] leading-snug text-muted">{pt.more}</p>
            </details>
          ) : (
            <span>{pt.text}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
