import Link from "next/link";
import { Logo } from "@/components/Logo";

/** One page: what it is, what it looks like, what it does, sign up. */
export default function Landing() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <Logo />
        <Link href="/login" className="text-sm font-medium text-muted hover:text-ink">
          Sign in
        </Link>
      </header>

      <section className="mx-auto max-w-5xl px-4 pt-10 pb-12 sm:pt-16">
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">Clients, invoices and your tax return. One simple app for working on your own.</h1>
        <p className="mt-4 max-w-xl text-base text-muted">
          Keep each client on one page, invoice them, log what comes in and goes out, and see what to put aside for Self Assessment as you go.
        </p>
        <div className="mt-6 flex items-center gap-4">
          <Link href="/login" className="btn px-5 py-2 text-base">
            Start free
          </Link>
          <span className="text-sm text-muted">No card. Sign in with your email.</span>
        </div>
      </section>

      <section className="border-y border-line bg-paper px-4 py-10" aria-label="What it looks like">
        <Preview />
      </section>

      <section className="mx-auto grid max-w-5xl gap-8 px-4 py-14 text-sm sm:grid-cols-3">
        <div>
          <h2 className="mb-1.5 text-base font-semibold">A page per client</h2>
          <p className="text-muted">
            Projects, your to-dos, what you&apos;re waiting on from them, messages and invoices, all on their page. Give them a PIN and they get a private page to
            follow along.
          </p>
        </div>
        <div>
          <h2 className="mb-1.5 text-base font-semibold">Money in, money out</h2>
          <p className="text-muted">
            Invoice in a minute and print to PDF. Paid invoices count as income on their own. Add spending in one line or import a bank statement.
          </p>
        </div>
        <div>
          <h2 className="mb-1.5 text-base font-semibold">Self Assessment, box by box</h2>
          <p className="text-muted">
            Your figures laid out for the self-employment pages, an estimate of income tax, NI and student loan, the payment dates, and VAT and Making Tax
            Digital checks.
          </p>
        </div>
      </section>

      <footer className="mx-auto flex max-w-5xl flex-wrap justify-between gap-2 border-t border-line px-4 py-5 text-xs text-muted">
        <span>For sole traders in the UK.</span>
        <span>Tax figures are estimates to help you plan, not tax advice.</span>
      </footer>
    </div>
  );
}

/** A small, static picture of the app (sample data), built in HTML so it stays sharp and true to the real thing. */
function Preview() {
  const clients = ["Bloom Florists", "Hartley & Co", "Northfield Bakery", "Studio Alder"];
  return (
    <div aria-hidden className="mx-auto flex max-w-5xl overflow-hidden rounded-md border border-line bg-white text-[13px] shadow-[0_1px_3px_rgb(0_0_0/0.06)]">
      <div className="hidden w-44 shrink-0 border-r border-line bg-paper p-3 sm:block">
        <p className="mb-3 flex items-center gap-1.5 font-semibold">
          <span className="grid size-5 place-items-center rounded bg-brand text-[10px] text-white">S</span> SoloDesk
        </p>
        <p className="rounded bg-white px-2 py-1 font-semibold shadow-[0_0_0_1px_var(--color-line)]">Overview</p>
        <p className="px-2 py-1 text-muted">Invoices</p>
        <p className="px-2 py-1 text-muted">Money in &amp; out</p>
        <p className="px-2 py-1 text-muted">Tax</p>
        <p className="mt-3 px-2 pb-0.5 text-[11px] text-muted">Clients</p>
        {clients.map((c, i) => (
          <p key={c} className="flex items-center px-2 py-1 text-muted">
            {c}
            {i === 1 && <span className="ml-auto size-1.5 rounded-full bg-warn" />}
          </p>
        ))}
      </div>
      <div className="min-w-0 flex-1 p-4 sm:p-5">
        <p className="mb-3 text-base font-semibold">Overview</p>
        <div className="grid grid-cols-2 border-y border-line sm:flex sm:divide-x sm:divide-line">
          {[
            ["Money in", "£18,240"],
            ["Money out", "£2,115"],
            ["Profit", "£16,125"],
            ["Put aside for tax", "£2,310"],
          ].map(([l, v], i) => (
            <div key={l} className="py-2.5 sm:flex-1 sm:px-4 sm:first:pl-0">
              <p className="text-[11px] text-muted">{l}</p>
              <p className={`text-lg font-semibold tabular-nums ${i === 3 ? "text-brand" : ""}`}>{v}</p>
            </div>
          ))}
        </div>
        <table className="tbl mt-3 text-[13px]">
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Client</th>
              <th className="text-right">Amount</th>
              <th className="text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["INV-0014", "Hartley & Co", "£1,200.00", "Overdue", "bg-bad-soft text-bad"],
              ["INV-0013", "Bloom Florists", "£650.00", "Sent", "bg-warn-soft text-warn"],
              ["INV-0012", "Studio Alder", "£2,400.00", "Paid", "bg-good-soft text-good"],
            ].map(([n, c, a, s, tone]) => (
              <tr key={n}>
                <td className="font-medium">{n}</td>
                <td>{c}</td>
                <td className="text-right">{a}</td>
                <td className="text-right">
                  <span className={`pill ${tone}`}>{s}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
