import Link from "next/link";

const FEATURES = [
  { title: "Clients, not spreadsheets", text: "Every client in one place: contact details, notes, their projects, what they've paid and what they owe." },
  { title: "Projects with a simple checklist", text: "Your to-dos, the things you're waiting on from the client, and a message thread. No boards, sprints or jargon." },
  { title: "A private page for each client", text: "Clients open it with a PIN. They see progress, tick off what you need from them, message you and see their invoices." },
  { title: "Invoices in a minute", text: "Make one from a project, print or save it as a PDF, and mark it paid. Paid invoices land in your income on their own." },
  { title: "Know what to put aside", text: "Money in and out, month by month, with your profit and an estimate of the tax and NI you'll owe as you go." },
  { title: "Self Assessment, sorted", text: "Your figures laid out box by box for the self-employment pages, plus deadlines, payments on account, VAT and Making Tax Digital checks." },
];

export default function Landing() {
  return (
    <div className="mx-auto max-w-5xl px-4">
      <header className="flex items-center justify-between py-5">
        <span className="text-lg font-extrabold tracking-tight">
          Solo<span className="text-brand">Desk</span>
        </span>
        <Link href="/login" className="btn-quiet">
          Sign in
        </Link>
      </header>

      <section className="py-16 text-center sm:py-24">
        <p className="pill mb-5 bg-brand-soft text-brand">For sole traders and tiny businesses in the UK</p>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
          Your clients, your work and your tax, <span className="text-brand">in one calm place</span>.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-muted">
          Made for the designer, the photographer, the bookkeeper and the maker who&apos;d rather be doing the work than chasing it.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/login" className="btn px-6 py-3 text-base">
            Start free
          </Link>
        </div>
      </section>

      <section className="grid gap-4 pb-20 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="card">
            <h2 className="h2 mb-1.5">{f.title}</h2>
            <p className="text-sm text-muted">{f.text}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-line py-6 text-xs text-muted">
        Tax figures are estimates to help you plan, not tax advice.
      </footer>
    </div>
  );
}
