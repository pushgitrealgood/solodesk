/**
 * "DeskPop vs …" pages. Kept to what each product is for and how it differs, written fairly: no competitor prices (they
 * change; we point to their pricing page) and no claims we can't check. Review these every few months.
 */
export interface Comparison {
  slug: string;
  name: string;
  /** Their pricing page, linked instead of quoting prices. */
  pricing: string;
  title: string;
  description: string;
  intro: string;
  them: { heading: string; points: string[] };
  us: { heading: string; points: string[] };
  differences: { heading: string; text: string }[];
  both?: string;
  updated: string;
}

export const COMPARISONS: Comparison[] = [
  {
    slug: "deskpop-vs-freeagent",
    name: "FreeAgent",
    pricing: "https://www.freeagent.com/pricing/",
    title: "DeskPop vs FreeAgent",
    description: "FreeAgent is full accounting software; DeskPop is the client side of working for yourself. How they differ, and when to use both.",
    intro:
      "FreeAgent and DeskPop overlap on invoices and tax, but they're built for different jobs. FreeAgent is accounting software. DeskPop is for running your client work: quotes, approvals, projects and getting paid, with your tax figures kept up to date as you go.",
    them: {
      heading: "FreeAgent is a good fit if",
      points: [
        "You want full bookkeeping: bank feeds, reconciling every transaction, VAT returns.",
        "You want to file Making Tax Digital updates and your Self Assessment from the same software.",
        "You bank with NatWest, Royal Bank of Scotland, Ulster Bank or Mettle, which include FreeAgent for free with an eligible business account.",
      ],
    },
    us: {
      heading: "DeskPop is a good fit if",
      points: [
        "Your headaches are on the client side: quotes, sign-off, chasing payment, keeping clients updated.",
        "You want clients to accept quotes and approve designs online, from a private client page with a PIN.",
        "You want a simple running figure of the tax to put aside, without doing full bookkeeping.",
      ],
    },
    differences: [
      { heading: "Clients", text: "DeskPop gives each client a page: their projects, quotes, invoices, files, messages and approvals, which they can open with a PIN. FreeAgent focuses on your books rather than on working with clients." },
      { heading: "Quotes and approvals", text: "In DeskPop, a client accepts a quote online and the project and any deposit invoice start automatically. Design and website proofs get rounds of feedback and written sign-off." },
      { heading: "Tax", text: "FreeAgent does full accounts and can file to HMRC. DeskPop adds up your income and expenses into the Self Assessment boxes and shows the tax to put aside; you or your accountant file the return." },
      { heading: "Bank feeds", text: "FreeAgent connects to your bank. DeskPop imports a bank statement file (CSV) when you want, and records invoice payments as they come in." },
    ],
    both: "Plenty of sole traders could use both: DeskPop for quotes, clients and getting paid, and FreeAgent (often free with their bank) for the books and filing.",
    updated: "2026-12-07",
  },
  {
    slug: "deskpop-vs-bonsai",
    name: "Bonsai",
    pricing: "https://www.hellobonsai.com/pricing",
    title: "DeskPop vs Bonsai",
    description: "Bonsai and DeskPop both help freelancers with clients, proposals and invoices. The difference: DeskPop is built for UK sole traders, in pounds, with UK tax.",
    intro:
      "Bonsai and DeskPop both cover the business side of freelancing: proposals or quotes, invoices, time and clients. Bonsai is built for freelancers and small agencies worldwide. DeskPop is built for UK sole traders.",
    them: {
      heading: "Bonsai is a good fit if",
      points: ["You work with clients in several countries.", "You want contract templates and e-signatures in the same tool.", "You run a small team or agency and need more seats."],
    },
    us: {
      heading: "DeskPop is a good fit if",
      points: [
        "You're a UK sole trader and want prices in pounds and UK tax built in.",
        "You want your Self Assessment figures box by box, the tax to put aside, and Making Tax Digital quarters.",
        "You want UK late payment interest and compensation worked out on overdue invoices.",
      ],
    },
    differences: [
      { heading: "UK tax", text: "DeskPop sorts income and expenses into the Self Assessment self-employment boxes and estimates income tax, Class 4 National Insurance and student loan at current UK rates." },
      { heading: "Client pages", text: "Each DeskPop client can have a private page with a PIN, where they follow projects, accept quotes, approve work and see invoices." },
      { heading: "Pricing", text: "DeskPop is priced in pounds, with a free plan. Check Bonsai's pricing page for its current plans and currency." },
    ],
    updated: "2026-12-07",
  },
  {
    slug: "deskpop-vs-honeybook",
    name: "HoneyBook",
    pricing: "https://www.honeybook.com/pricing",
    title: "DeskPop vs HoneyBook",
    description: "HoneyBook is a client flow and automation platform from the US; DeskPop is a simpler client and money app for UK sole traders. How to choose.",
    intro:
      "HoneyBook is a client management platform with bookings, proposals, contracts, payments and automations, built in the US for creative businesses. DeskPop is smaller and simpler, built for UK sole traders, with UK tax figures included.",
    them: {
      heading: "HoneyBook is a good fit if",
      points: ["You take lots of bookings and want automated workflows and scheduling.", "You want contracts, proposals and payments in one booking flow.", "You're happy to spend time setting up templates and automations."],
    },
    us: {
      heading: "DeskPop is a good fit if",
      points: [
        "You want something you can set up in an afternoon.",
        "You want your UK Self Assessment figures and the tax to put aside next to your invoices.",
        "You want design approvals with rounds of feedback and written sign-off.",
      ],
    },
    differences: [
      { heading: "Set-up", text: "DeskPop has fewer moving parts: add a client, send a quote, they accept it online. There are no workflows to build." },
      { heading: "UK tax", text: "DeskPop includes the Self Assessment self-employment boxes, UK income tax and National Insurance estimates, and Making Tax Digital quarters." },
      { heading: "Pricing", text: "DeskPop is priced in pounds, with a free plan. See HoneyBook's pricing page for its current UK plans." },
    ],
    updated: "2026-12-07",
  },
  {
    slug: "deskpop-vs-dubsado",
    name: "Dubsado",
    pricing: "https://www.dubsado.com/pricing",
    title: "DeskPop vs Dubsado",
    description: "Dubsado is a powerful, highly customisable client workflow tool; DeskPop is a simpler client and money app for UK sole traders. How they compare.",
    intro:
      "Dubsado is known for detailed customisation: forms, workflows, scheduling and branded client portals. DeskPop does less, on purpose, and adds the UK money side: tax figures, late payment interest and Making Tax Digital quarters.",
    them: {
      heading: "Dubsado is a good fit if",
      points: ["You want to design your own forms, questionnaires and multi-step workflows.", "You like setting things up exactly your way and don't mind the time it takes.", "You need scheduling and lead capture forms built in."],
    },
    us: {
      heading: "DeskPop is a good fit if",
      points: ["You want the basics working today, without building workflows.", "You're a UK sole trader and want your tax figures next to your invoices.", "You want clients to approve designs and accept quotes from a simple page."],
    },
    differences: [
      { heading: "Simplicity", text: "DeskPop works the same way for everyone: clients, projects, quotes, invoices and approvals, with sensible defaults instead of workflows to build." },
      { heading: "UK money", text: "DeskPop includes Self Assessment boxes, tax to put aside, UK late payment interest and Making Tax Digital quarters." },
      { heading: "Pricing", text: "DeskPop is priced in pounds, with a free plan. Check Dubsado's pricing page for its current plans and currency." },
    ],
    updated: "2026-12-07",
  },
];

export const comparison = (slug: string) => COMPARISONS.find((c) => c.slug === slug);
