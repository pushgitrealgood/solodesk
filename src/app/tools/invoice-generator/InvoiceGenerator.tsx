"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { track } from "@/components/Analytics";
import { DRAFT_KEY, HANDOFF_KEY, nextNumbering, type DraftItem, type InvoiceDraft } from "@/lib/invoice-draft";
import { date, money } from "@/lib/format";

type Item = DraftItem;
type Draft = InvoiceDraft;
/** A trade's example lines and notes, used when there's no invoice saved in this browser yet. */
export type InvoicePreset = { items: Item[]; notes?: string };

const KEY = DRAFT_KEY;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const n = (s: string) => Number(String(s).replace(/[£,\s]/g, "")) || 0;

function blank(): Draft {
  const today = new Date();
  return {
    fromName: "",
    fromDetails: "",
    toName: "",
    toDetails: "",
    number: "INV-001",
    issued: iso(today),
    due: iso(new Date(today.getTime() + 14 * 86_400_000)),
    items: [{ description: "", qty: "1", price: "" }],
    vat: false,
    vatNumber: "",
    payment: "",
    notes: "",
  };
}

/** A free invoice maker: fill in the form, see the invoice, print or save it as a PDF. Kept in this browser only (localStorage). */
export function InvoiceGenerator({ preset, trade }: { preset?: InvoicePreset; trade?: string }) {
  const withPreset = (x: Draft): Draft => (preset ? { ...x, items: preset.items.map((it) => ({ ...it })), notes: x.notes || preset.notes || "" } : x);
  const [d, setD] = useState<Draft>(() => withPreset(blank()));
  const [printed, setPrinted] = useState(false);
  const loaded = useRef(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) {
        const s = { ...blank(), ...JSON.parse(saved) } as Draft;
        // a trade page shows its example lines until this browser's invoice has lines of its own
        const own = s.items.some((it) => it.description.trim() || String(it.price).trim());
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring the browser's saved draft after the first render
        setD(own ? s : withPreset(s));
      }
    } catch {}
    loaded.current = true;
    // once, on load: the preset is fixed for the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (loaded.current) localStorage.setItem(KEY, JSON.stringify(d));
  }, [d]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const setItem = (i: number, k: keyof Item, v: string) => setD((x) => ({ ...x, items: x.items.map((it, j) => (j === i ? { ...it, [k]: v } : it)) }));
  const subtotal = d.items.reduce((s, it) => s + n(it.qty) * n(it.price), 0);
  const vat = d.vat ? Math.round(subtotal * 20) / 100 : 0;
  const total = subtotal + vat;

  const print = () => {
    track("invoice_generated", { items: d.items.length, ...(trade ? { trade } : {}) });
    window.print();
    setPrinted(true);
  };
  // "Send it with DeskPop": remember they want it brought in, then sign up (or straight in if signed in)
  const handOff = (where: string) => {
    localStorage.setItem(HANDOFF_KEY, "1");
    track("invoice_handoff", { where, ...(trade ? { trade } : {}) });
  };
  const numbering = nextNumbering(d.number);
  const nextNo = numbering ? `${numbering.prefix}${String(numbering.next).padStart(d.number.trim().length - numbering.prefix.length, "0")}` : "";
  const reset = () => {
    if (confirm("Clear this invoice and start again?")) setD({ ...blank(), fromName: d.fromName, fromDetails: d.fromDetails, payment: d.payment, vatNumber: d.vatNumber, vat: d.vat });
  };

  const text = (label: string, k: keyof Draft, rows = 0, placeholder = "") => (
    <label className="block">
      <span className="label">{label}</span>
      {rows ? (
        <textarea className="input" rows={rows} value={d[k] as string} placeholder={placeholder} onChange={(e) => set(k, e.target.value as never)} />
      ) : (
        <input className="input" value={d[k] as string} placeholder={placeholder} onChange={(e) => set(k, e.target.value as never)} />
      )}
    </label>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="no-print space-y-5">
        <fieldset className="space-y-3">
          <legend className="mb-2 font-semibold">From (you)</legend>
          {text("Your name or business name", "fromName", 0, "Becky Moss Design")}
          {text("Your address and email", "fromDetails", 3, "12 High Street, Bristol BS1 1AA\nbecky@example.co.uk")}
        </fieldset>
        <fieldset className="space-y-3">
          <legend className="mb-2 font-semibold">To (your client)</legend>
          {text("Client name", "toName", 0, "Acme Ltd")}
          {text("Client address", "toDetails", 3)}
        </fieldset>
        <fieldset className="grid gap-3 sm:grid-cols-3">
          <legend className="mb-2 font-semibold">Invoice</legend>
          {text("Invoice number", "number")}
          <label className="block">
            <span className="label">Date</span>
            <input className="input" type="date" value={d.issued} onChange={(e) => set("issued", e.target.value)} />
          </label>
          <label className="block">
            <span className="label">Due</span>
            <input className="input" type="date" value={d.due} min={d.issued} onChange={(e) => set("due", e.target.value)} />
          </label>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="mb-2 font-semibold">What it&apos;s for</legend>
          {d.items.map((it, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_4rem_6rem_auto] items-end gap-2">
              <label>
                {i === 0 && <span className="label">Description</span>}
                <input className="input" value={it.description} placeholder="Logo design" onChange={(e) => setItem(i, "description", e.target.value)} aria-label="Description" />
              </label>
              <label>
                {i === 0 && <span className="label">Qty</span>}
                <input className="input" inputMode="decimal" value={it.qty} onChange={(e) => setItem(i, "qty", e.target.value)} aria-label="Quantity" />
              </label>
              <label>
                {i === 0 && <span className="label">Price (£)</span>}
                <input className="input" inputMode="decimal" value={it.price} onChange={(e) => setItem(i, "price", e.target.value)} aria-label="Price" />
              </label>
              <button type="button" className="btn-quiet px-2" aria-label="Remove line" disabled={d.items.length === 1} onClick={() => set("items", d.items.filter((_, j) => j !== i))}>
                ✕
              </button>
            </div>
          ))}
          <button type="button" className="btn-quiet" onClick={() => set("items", [...d.items, { description: "", qty: "1", price: "" }])}>
            + Add a line
          </button>
        </fieldset>
        <fieldset className="space-y-3">
          <legend className="mb-2 font-semibold">Payment</legend>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={d.vat} onChange={(e) => set("vat", e.target.checked)} /> I&apos;m VAT registered (add 20% VAT)
          </label>
          {d.vat && text("VAT number", "vatNumber", 0, "GB123456789")}
          {text("How to pay you", "payment", 3, "Bank transfer to: B Moss\nSort code 12-34-56, account 12345678\nReference: INV-001")}
          {text("Notes (optional)", "notes", 2, "Thanks for your business!")}
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={print}>
            Download PDF / print
          </button>
          <Link href="/login?from=invoice" className="btn-quiet border border-edge" onClick={() => handOff("button")}>
            Send it as a link instead
          </Link>
          <button type="button" className="btn-quiet" onClick={reset}>
            Start a new invoice
          </button>
        </div>
        {printed ? (
          <div className="rounded-md border border-brand/30 bg-brand-soft p-4 text-sm">
            <p className="font-semibold">Sent it? Let DeskPop keep an eye on it.</p>
            <p className="mt-1 text-muted">
              Bring this invoice into a free DeskPop account and you&apos;ll see at a glance if it&apos;s still unpaid after {date(d.due)}, paid invoices go straight into your tax figures, and {nextNo ? <>your next one is numbered {nextNo} for you</> : <>your invoices are numbered for you</>}.
            </p>
            <Link href="/login?from=invoice" className="btn mt-3 inline-flex" onClick={() => handOff("after_print")}>
              Track this invoice free
            </Link>
          </div>
        ) : (
          <p className="text-sm text-muted">
            <b className="text-ink">Send it as a link:</b> your client opens it online with your payment details, and you can see what&apos;s been paid. Free to start, and this invoice comes with you. On Solo, DeskPop emails it and chases late payers for you.
          </p>
        )}
        <p className="text-xs text-muted">Saved in this browser only, so it&apos;s here next time. Nothing is sent to us. In the print window, choose &ldquo;Save as PDF&rdquo;.</p>
      </div>

      {/* the invoice itself: the only thing that prints */}
      <div id="invoice-print" className="self-start rounded-md border border-line bg-white p-6 text-sm text-ink shadow-sm sm:p-8 print:border-0 print:p-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-lg font-semibold">{d.fromName || "Your business name"}</p>
            <p className="whitespace-pre-line text-muted">{d.fromDetails}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-semibold tracking-tight">INVOICE</p>
            <p className="text-muted">No. {d.number}</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-semibold uppercase text-muted">Bill to</p>
            <p className="font-medium">{d.toName || "Client name"}</p>
            <p className="whitespace-pre-line text-muted">{d.toDetails}</p>
          </div>
          <dl className="text-right">
            <dt className="text-xs font-semibold uppercase text-muted">Date</dt>
            <dd>{date(d.issued)}</dd>
            <dt className="mt-2 text-xs font-semibold uppercase text-muted">Due</dt>
            <dd>{date(d.due)}</dd>
          </dl>
        </div>
        <table className="mt-6 w-full">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase text-muted">
              <th className="py-2 font-semibold">Description</th>
              <th className="py-2 text-right font-semibold">Qty</th>
              <th className="py-2 text-right font-semibold">Price</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {d.items.map((it, i) => (
              <tr key={i} className="border-b border-line">
                <td className="py-2 pr-2">{it.description || "—"}</td>
                <td className="py-2 text-right">{n(it.qty)}</td>
                <td className="py-2 text-right">{money(n(it.price))}</td>
                <td className="py-2 text-right">{money(n(it.qty) * n(it.price))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="ml-auto mt-3 w-60 space-y-1">
          {d.vat && (
            <>
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{money(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">VAT (20%)</dt>
                <dd>{money(vat)}</dd>
              </div>
            </>
          )}
          <div className="flex justify-between border-t border-line pt-1 text-base font-semibold">
            <dt>Total due</dt>
            <dd>{money(total)}</dd>
          </div>
        </dl>
        {d.vat && d.vatNumber && <p className="mt-4 text-muted">VAT number: {d.vatNumber}</p>}
        {d.payment && (
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase text-muted">How to pay</p>
            <p className="whitespace-pre-line">{d.payment}</p>
          </div>
        )}
        {d.notes && <p className="mt-4 whitespace-pre-line text-muted">{d.notes}</p>}
        <p className="mt-8 text-[10px] text-muted">Made with the free invoice generator at deskpop.co.uk</p>
      </div>
    </div>
  );
}
