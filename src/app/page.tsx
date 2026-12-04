import Link from "next/link";
import { PlanPoints } from "@/components/PlanPoints";
import { LegalFooter } from "@/components/Legal";
import { GoogleStart } from "@/components/GoogleStart";
import { googleReady } from "@/app/login/actions";
import { Logo, LogoMark } from "@/components/Logo";
import { Showcase } from "@/components/Showcase";
import { PLANS, TRIAL_DAYS, type PlanId } from "@/lib/plans";

const FEATURES = [
  { title: "A page per client", text: "Projects, to-dos, approvals, time, invoices and money for each client, all on their page. No spreadsheets, no lost emails." },
  { title: "A private page for your clients", text: "Clients open it with a PIN to follow progress, approve designs or website changes, accept quotes and see invoices." },
  { title: "Quotes and invoices in a minute", text: "Quotes they accept online, invoices for the agreed price, line items or hours, repeat invoices for retainers, overdue reminders, and card payments." },
  { title: "Approvals without the email chains", text: "Share a Figma link, a website or a PDF. Clients approve or list changes, and you tick them off as you go." },
  { title: "Money in, money out", text: "Log spending in one line or import a bank statement, snap receipts, and see your profit month by month." },
  { title: "Self Assessment, box by box", text: "Your figures laid out for the self-employment pages, the tax and NI to put aside, payment dates, and VAT and MTD checks. Limited company? Corporation Tax too." },
];

const FAQ = [
  { q: "Who is DeskPop for?", a: "UK sole traders and very small businesses: designers, photographers, developers, makers, consultants and anyone who works for clients on their own." },
  { q: "Is it accounting software?", a: "It covers what most sole traders need: invoices, money in and out, receipts and your Self Assessment figures. When it's time to file, export everything for your accountant in one click." },
  { q: "How do clients see their page?", a: "Each client gets a private link and a PIN you choose. They can follow their projects, approve work, accept quotes and see invoices, without making an account." },
  { q: "Can clients pay by card?", a: "Yes, on Pro. Connect your own Stripe account and invoices get a Pay now button; they're marked paid when the money arrives." },
  { q: "Can it use my own branding?", a: "Yes. Add your logo on any plan. On Pro, emails come from your own address, client pages live on your own web address, and they use your brand colour, with no DeskPop branding." },
  { q: "What about late payers?", a: "DeskPop can send reminders when an invoice is overdue, and for business clients adds statutory late-payment interest and compensation in one click." },
  { q: "Is my data safe?", a: "Your data is stored in the UK (London), each account can only ever see its own records, and client pages are protected by a PIN with lockouts." },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "DeskPop",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description: "Simple CRM, invoicing and tax for UK sole traders.",
      offers: (Object.keys(PLANS) as PlanId[]).map((id) => ({ "@type": "Offer", name: PLANS[id].name, price: PLANS[id].monthly, priceCurrency: "GBP" })),
    },
    { "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
  ],
};

/** One page: what it is, what it looks like, what it does, sign up. */
export default async function Landing() {
  const google = await googleReady();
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
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href="/login" className="btn px-5 py-2 text-base">
            Start free
          </Link>
          {google && <GoogleStart className="btn-quiet px-4 py-2 text-base" />}
          <span className="text-sm text-muted">No card. {google ? "Sign in with Google or your email." : "Sign in with your email."}</span>
        </div>
      </section>

      <section className="border-y border-line bg-paper px-4 py-10" aria-label="What it looks like">
        <Preview />
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14" aria-labelledby="features">
        <h2 id="features" className="mb-8 text-2xl font-semibold tracking-tight">Everything a one-person business needs, nothing it doesn&apos;t</h2>
        <div className="grid gap-x-8 gap-y-8 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title}>
              <h3 className="mb-1.5 text-base font-semibold">{f.title}</h3>
              <p className="text-muted">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-paper px-4 py-14" aria-labelledby="tour">
        <h2 id="tour" className="mx-auto mb-10 max-w-5xl text-2xl font-semibold tracking-tight">
          See how it works
        </h2>
        <Showcase />
      </section>

      <section className="border-y border-line bg-paper px-4 py-14" aria-labelledby="pricing">
        <div className="mx-auto max-w-5xl">
          <h2 id="pricing" className="text-2xl font-semibold tracking-tight">Simple pricing</h2>
          <p className="mt-1 text-sm text-muted">Start free. Try Solo or Pro free for {TRIAL_DAYS} days. Cancel any time.</p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {(Object.keys(PLANS) as PlanId[]).map((id) => (
              <div key={id} className={`rounded-md border bg-white p-5 ${id === "solo" ? "border-brand/60" : "border-line"}`}>
                <h3 className="text-lg font-semibold">{PLANS[id].name}</h3>
                <p className="text-sm text-muted">{PLANS[id].blurb}</p>
                <p className="mt-3">
                  <span className="text-3xl font-semibold tracking-tight">£{PLANS[id].monthly}</span>
                  <span className="text-sm text-muted">{PLANS[id].monthly ? " a month" : " forever"}</span>
                </p>
                {PLANS[id].yearly > 0 && <p className="text-xs text-muted">or £{PLANS[id].yearly} a year (2 months free)</p>}
                <PlanPoints points={PLANS[id].points} className="mt-4" />
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/login" className="btn px-5 py-2 text-base">
              Start free
            </Link>
            {google && <GoogleStart className="btn-quiet px-4 py-2 text-base" />}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-14" aria-labelledby="faq">
        <h2 id="faq" className="mb-6 text-2xl font-semibold tracking-tight">Questions</h2>
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-3">
              <summary className="cursor-pointer list-none font-medium [&::-webkit-details-marker]:hidden">
                <span className="mr-2 inline-block text-muted transition group-open:rotate-90">›</span>
                {f.q}
              </summary>
              <p className="mt-2 pl-5 text-sm text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <LegalFooter />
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
          <LogoMark className="size-5" /> DeskPop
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
