import type { ReactNode } from "react";
import { LogoMark } from "./Logo";

/** Landing page: what the main parts look like, as small static pictures of the app (sample data) with a few words each. */
export function Showcase() {
  return (
    <div className="mx-auto max-w-5xl space-y-16">
      <Row
        tag="Approvals"
        title="Designs, websites and documents signed off in one place"
        points={[
          "Share a Figma link, image, PDF or a live website, with a note on what changed.",
          "Your client approves it, or lists the changes they want. Each one becomes a checklist item you tick off.",
          "Send the next version and the whole back-and-forth stays in one conversation, with every version kept.",
        ]}
      >
        <ApprovalPicture />
      </Row>
      <Row
        flip
        tag="Client page"
        title="A private page for every client, with your branding"
        points={[
          "Clients open it with a PIN you choose. No accounts or passwords for them to forget.",
          "They see where each project is up to, what's waiting for them, and their quotes and invoices.",
          "On Pro it lives on your own web address and uses your colours, with no mention of DeskPop.",
        ]}
      >
        <ClientPagePicture />
      </Row>
      <Row
        tag="Quotes and invoices"
        title="From yes to paid without chasing"
        points={[
          "Clients accept a quote online, which sets up the project and a deposit invoice.",
          "Invoice a fixed price, line items or logged hours. Retainers repeat by themselves.",
          "DeskPop can send polite reminders when invoices are overdue, and on Pro clients pay by card with Pay now.",
        ]}
      >
        <InvoicePicture />
      </Row>
      <Row
        flip
        tag="Time and diary"
        title="Know where the hours went, and what's due next"
        points={[
          "Start a timer on any project, add a note, and turn the hours into an invoice later.",
          "Deadlines, to-dos, approvals and invoices due all show in one diary, and in your own calendar app if you like.",
        ]}
      >
        <TimePicture />
      </Row>
    </div>
  );
}

function Row({ tag, title, points, flip, children }: { tag: string; title: string; points: string[]; flip?: boolean; children: ReactNode }) {
  return (
    <div className="grid items-center gap-8 md:grid-cols-2">
      <div className={flip ? "md:order-2" : ""}>
        <p className="text-xs font-semibold tracking-wide text-brand uppercase">{tag}</p>
        <h3 className="mt-1.5 text-xl font-semibold tracking-tight">{title}</h3>
        <ul className="mt-4 space-y-2 text-sm text-muted">
          {points.map((p) => (
            <li key={p} className="flex gap-2">
              <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand" />
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div aria-hidden className={`min-w-0 rounded-md border border-line bg-white p-4 text-[13px] shadow-[0_1px_3px_rgb(0_0_0/0.06)] ${flip ? "md:order-1" : ""}`}>
        {children}
      </div>
    </div>
  );
}

const Bubble = ({ who, when, mine, children }: { who: string; when: string; mine?: boolean; children: ReactNode }) => (
  <div className={`rounded-md px-3 py-2 ${mine ? "ml-6 bg-paper" : "mr-6 border border-line"}`}>
    <p className="mb-0.5 text-[11px] text-muted">
      <span className="font-medium text-ink">{who}</span> · {when}
    </p>
    {children}
  </div>
);

function ApprovalPicture() {
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_13rem]">
      <div className="flex min-h-40 flex-col overflow-hidden rounded border border-line">
        <div className="flex items-center gap-1 border-b border-line bg-paper px-2 py-1.5">
          <span className="size-2 rounded-full bg-edge" />
          <span className="size-2 rounded-full bg-edge" />
          <span className="ml-2 truncate text-[11px] text-muted">bloomflorists.co.uk · Version 3</span>
        </div>
        <div className="flex-1 space-y-2 p-3">
          <div className="h-3 w-2/3 rounded-sm bg-brand-soft" />
          <div className="h-16 rounded-sm bg-paper" />
          <div className="grid grid-cols-3 gap-2">
            <div className="h-8 rounded-sm bg-paper" />
            <div className="h-8 rounded-sm bg-paper" />
            <div className="h-8 rounded-sm bg-paper" />
          </div>
        </div>
      </div>
      <div className="space-y-2">
        <Bubble who="You" when="Mon" mine>
          Version 2: new homepage layout
        </Bubble>
        <Bubble who="Sarah" when="Tue">
          <span className="pill bg-warn-soft text-warn">Changes</span>
          <ul className="mt-1.5 space-y-0.5">
            <li className="text-muted line-through">☑ Bigger logo</li>
            <li className="text-muted line-through">☑ Swap the hero photo</li>
          </ul>
        </Bubble>
        <Bubble who="Sarah" when="Thu">
          <span className="pill bg-good-soft text-good">Approved version 3</span>
        </Bubble>
      </div>
    </div>
  );
}

function ClientPagePicture() {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between border-b border-line pb-3">
        <p className="flex items-center gap-2 font-semibold">
          <span className="grid size-6 place-items-center rounded bg-ink text-[11px] text-white">AJ</span>
          Alex Jones Design
        </p>
        <span className="text-[11px] text-muted">🔒 Hartley &amp; Co</span>
      </div>
      <p className="mb-1.5 text-[11px] font-medium text-muted">Waiting for you</p>
      <div className="mb-3 flex items-center justify-between rounded border border-brand/40 bg-brand-soft/40 px-3 py-2">
        <span>Brochure, version 2</span>
        <span className="btn px-2.5 py-0.5 text-xs">Review</span>
      </div>
      <p className="mb-1.5 text-[11px] font-medium text-muted">Projects</p>
      {[
        ["Brand refresh", 80],
        ["Brochure", 45],
      ].map(([n, pct]) => (
        <div key={n} className="mb-2">
          <div className="mb-1 flex justify-between">
            <span>{n}</span>
            <span className="text-muted">{pct}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-paper">
            <div className="h-1.5 rounded-full bg-brand" style={{ width: `${pct}%` }} />
          </div>
        </div>
      ))}
      <p className="mt-3 mb-1.5 text-[11px] font-medium text-muted">Invoices</p>
      <div className="flex items-center justify-between">
        <span>INV-0015 · £850.00</span>
        <span className="rounded bg-go px-2 py-0.5 text-xs font-medium text-white">Pay now</span>
      </div>
    </div>
  );
}

function InvoicePicture() {
  return (
    <div>
      <div className="mb-3 flex items-start justify-between">
        <div>
          <p className="flex items-center gap-1.5 font-semibold">
            <LogoMark className="size-4" /> Quote Q-0007
          </p>
          <p className="text-[11px] text-muted">Northfield Bakery · Website rebuild</p>
        </div>
        <span className="pill bg-good-soft text-good">Accepted by Priya</span>
      </div>
      <table className="tbl text-[13px]">
        <tbody>
          {[
            ["Design", "£1,200.00"],
            ["Build (5 pages)", "£1,800.00"],
            ["Deposit invoice (30%)", "£900.00"],
          ].map(([l, a], i) => (
            <tr key={l}>
              <td className={i === 2 ? "font-medium" : ""}>{l}</td>
              <td className="text-right">{a}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-[12px]">
        {[
          ["INV-0016 deposit", "Opened Tue 10:42", "bg-warn-soft text-warn", "Sent"],
          ["INV-0011 retainer", "Repeats monthly", "bg-good-soft text-good", "Paid"],
          ["INV-0009", "Reminder sent", "bg-bad-soft text-bad", "Overdue"],
        ].map(([n, note, tone, s]) => (
          <div key={n} className="flex items-center justify-between gap-2">
            <span className="font-medium">{n}</span>
            <span className="ml-auto truncate text-muted">{note}</span>
            <span className={`pill ${tone}`}>{s}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TimePicture() {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between rounded border border-line px-3 py-2">
        <div>
          <p className="font-medium">Studio Alder · App screens</p>
          <p className="text-[11px] text-muted">Settings page tweaks</p>
        </div>
        <span className="flex items-center gap-2 font-mono text-base tabular-nums">
          <span className="size-2 animate-pulse rounded-full bg-bad" />
          1:24:07
        </span>
      </div>
      <p className="mb-1.5 text-[11px] font-medium text-muted">This week</p>
      {[
        ["Today", "Brochure v2 to Hartley & Co", "Approval"],
        ["Wed", "Brand refresh deadline", "Deadline"],
        ["Fri", "INV-0016 due · £900.00", "Invoice"],
        ["Fri", "Book photographer", "To-do"],
      ].map(([d, t, k]) => (
        <div key={t} className="flex items-center gap-3 border-t border-line py-1.5">
          <span className="w-10 shrink-0 text-muted">{d}</span>
          <span className="min-w-0 flex-1 truncate">{t}</span>
          <span className="text-[11px] text-muted">{k}</span>
        </div>
      ))}
    </div>
  );
}
