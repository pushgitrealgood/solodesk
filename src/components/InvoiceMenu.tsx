"use client";

import { useEffect, useRef, useState } from "react";
import { createInvoice, invoiceTime } from "@/app/app/actions";
import { hm, money } from "@/lib/format";
import { Submit } from "./ui";

/** One "Create invoice" button for a project, offering what can be invoiced: the agreed price, the hours not invoiced yet, or a blank one. */
export function InvoiceMenu({ projectId, clientId, price, priceLabel = "one line", openMinutes, rate }: { projectId: string; clientId: string | null; price: number | null; priceLabel?: string; openMinutes: number; rate: number | null }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const option = "block w-full rounded px-3 py-2 text-left hover:bg-paper disabled:opacity-50";
  return (
    <div ref={box} className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="btn-quiet py-1">
        Create invoice <span className="text-muted">▾</span>
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-72 rounded-md border border-line bg-white p-1 text-sm shadow-lg">
          {price != null && price > 0 && (
            <form action={createInvoice}>
              <input type="hidden" name="project_id" value={projectId} />
              <input type="hidden" name="client_id" value={clientId ?? ""} />
              <Submit className={option} pendingText="Creating…">
                <span className="font-medium">For the agreed price</span>
                <span className="block text-xs text-muted">
                  {money(price)}, {priceLabel}
                </span>
              </Submit>
            </form>
          )}
          {openMinutes > 0 && (
            <form action={invoiceTime.bind(null, projectId)}>
              <Submit className={option} pendingText="Creating…">
                <span className="font-medium">For the hours logged</span>
                <span className="block text-xs text-muted">
                  {hm(openMinutes)} h not invoiced yet{rate != null ? ` · ${money((openMinutes / 60) * rate)}` : " · set an hourly rate in Settings"}
                </span>
              </Submit>
            </form>
          )}
          <form action={createInvoice}>
            <input type="hidden" name="project_id" value={projectId} />
            <input type="hidden" name="client_id" value={clientId ?? ""} />
            <input type="hidden" name="blank" value="1" />
            <Submit className={option} pendingText="Creating…">
              <span className="font-medium">A blank invoice</span>
              <span className="block text-xs text-muted">Add your own lines</span>
            </Submit>
          </form>
        </div>
      )}
    </div>
  );
}
