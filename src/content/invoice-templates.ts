import type { InvoicePreset } from "@/app/tools/invoice-generator/InvoiceGenerator";

/** Invoice templates by trade: /tools/invoice-generator/<slug>, each the free generator with example lines filled in. */
export type InvoiceTemplate = {
  slug: string;
  trade: string; // "photographer"
  plural: string; // "photographers"
  intro: string;
  preset: InvoicePreset;
  tips: string[];
  faqs: { q: string; a: string }[];
};

export const INVOICE_TEMPLATES: InvoiceTemplate[] = [
  {
    slug: "photographer",
    trade: "photographer",
    plural: "photographers",
    intro: "A free invoice template for UK photographers: shoot fee, editing and prints, ready to fill in and save as a PDF.",
    preset: {
      items: [
        { description: "Wedding photography – full day (10am–10pm)", qty: "1", price: "1450" },
        { description: "Edited high-resolution images, online gallery", qty: "1", price: "0" },
        { description: "Fine art print, 12 x 16 in", qty: "2", price: "65" },
      ],
      notes: "Deposit of £300 received 12 March – balance shown above. Thank you!",
    },
    tips: [
      "Say what's included (hours of coverage, number of edited images, gallery length) so there's no argument later.",
      "Show any deposit already paid, and invoice the balance with a due date before the shoot or soon after.",
      "Usage rights for commercial work: put the licence (where, how long) on the invoice or quote.",
    ],
    faqs: [
      { q: "Should a photographer take a deposit?", a: "Usually, yes – a non-refundable booking fee of 20–30% secures the date. Invoice it when they book, then invoice the balance." },
      { q: "Do I charge VAT on photography?", a: "Only if you're VAT registered (turnover over £90,000 in 12 months). Then most photography and prints are standard-rated at 20%." },
    ],
  },
  {
    slug: "graphic-designer",
    trade: "graphic designer",
    plural: "graphic designers",
    intro: "A free invoice template for UK graphic designers and illustrators: concepts, revisions and files, priced by the project or the hour.",
    preset: {
      items: [
        { description: "Logo design – 3 initial concepts", qty: "1", price: "450" },
        { description: "Extra revision rounds", qty: "2", price: "60" },
        { description: "Brand guidelines PDF and final files (SVG, PNG, PDF)", qty: "1", price: "180" },
      ],
      notes: "Final files are released once this invoice is paid.",
    },
    tips: [
      "Match the invoice to what was quoted, and list extra revision rounds as their own lines.",
      "Say when you'll hand over final files – many designers release them on payment.",
      "Bill a deposit up front for bigger jobs, and the rest on delivery.",
    ],
    faqs: [
      { q: "Should I charge by the hour or by the project?", a: "Fixed prices are easier for clients to approve; hourly suits open-ended work. Either way, say how many revision rounds are included." },
      { q: "When should a designer send the invoice?", a: "When the work is signed off, or on the dates you agreed (for example 50% up front, 50% on delivery)." },
    ],
  },
  {
    slug: "cleaner",
    trade: "cleaner",
    plural: "cleaners",
    intro: "A free invoice template for UK cleaners: regular cleans by the hour, one-off deep cleans and supplies.",
    preset: {
      items: [
        { description: "Weekly house clean – 3 hours (2, 9, 16, 23 June)", qty: "12", price: "18" },
        { description: "Oven deep clean", qty: "1", price: "45" },
        { description: "Cleaning supplies", qty: "1", price: "8.50" },
      ],
      notes: "Thank you – next clean Monday 30 June.",
    },
    tips: [
      "For regular clients, invoice weekly or monthly and list the dates you cleaned.",
      "Show hours × rate so the total is easy to check.",
      "Put extras like ovens, windows or supplies on their own lines.",
    ],
    faqs: [
      { q: "How often should a cleaner invoice?", a: "Whatever you agree – weekly for new clients, monthly for regulars. Put the dates covered on each invoice." },
      { q: "Do cleaners need to register as self-employed?", a: "Yes, once you earn more than £1,000 a year from it: register for Self Assessment with HMRC and keep a record of what you earn and spend." },
    ],
  },
  {
    slug: "tutor",
    trade: "tutor",
    plural: "tutors",
    intro: "A free invoice template for UK tutors and music teachers: lessons by the term or the hour, ready to send to parents.",
    preset: {
      items: [
        { description: "GCSE maths tuition – 1 hour weekly, autumn term (10 lessons)", qty: "10", price: "40" },
        { description: "Mock exam paper marking and feedback", qty: "1", price: "25" },
      ],
      notes: "Lessons cancelled with less than 24 hours' notice are charged in full.",
    },
    tips: [
      "Many tutors invoice parents for the term up front – list the number of lessons and dates.",
      "Put your cancellation policy in the notes.",
      "Use the pupil's name in the description if you teach siblings or several children for one family.",
    ],
    faqs: [
      { q: "Should tutors invoice in advance?", a: "Invoicing for a block of lessons or a term in advance is common and avoids chasing small amounts every week." },
      { q: "Do tutors charge VAT?", a: "Only if you're VAT registered. Private tuition by an individual can be exempt from VAT in some cases – check HMRC's guidance if you're near the threshold." },
    ],
  },
  {
    slug: "builder",
    trade: "builder",
    plural: "builders and tradespeople",
    intro: "A free invoice template for UK builders, plumbers, electricians and decorators: labour, materials and the job address.",
    preset: {
      items: [
        { description: "Labour – bathroom refit, 14 Elm Road (5 days)", qty: "5", price: "220" },
        { description: "Materials – tiles, adhesive, grout (receipts available)", qty: "1", price: "386.40" },
        { description: "Waste removal", qty: "1", price: "90" },
      ],
      notes: "Work completed 20 June. Guarantee on workmanship: 12 months.",
    },
    tips: [
      "Split labour and materials, and put the job address in the description.",
      "Bill stage payments on big jobs so you're not out of pocket for materials.",
      "If you're in the Construction Industry Scheme (CIS) working for a contractor, show the CIS deduction – the contractor will tell you the rate.",
    ],
    faqs: [
      { q: "Should builders invoice materials separately?", a: "Yes – listing materials on their own line makes the invoice easier to check, and you can add a mark-up if you agreed one." },
      { q: "What is CIS and does it affect my invoice?", a: "Under the Construction Industry Scheme, contractors deduct 20% (or 30%) from subcontractors' labour and pay it to HMRC. If it applies, show the deduction on the invoice. It doesn't apply to work for homeowners." },
    ],
  },
  {
    slug: "web-developer",
    trade: "web developer",
    plural: "web developers",
    intro: "A free invoice template for UK freelance web developers: build stages, hourly work and hosting.",
    preset: {
      items: [
        { description: "Website build – stage 2 of 3 (design to working site)", qty: "1", price: "1800" },
        { description: "Extra development (contact form integration)", qty: "4.5", price: "55" },
        { description: "Hosting and maintenance – July", qty: "1", price: "35" },
      ],
      notes: "Stage 3 (launch) is invoiced on go-live.",
    },
    tips: [
      "Invoice in stages for bigger builds, matching what you quoted.",
      "Log extra hours as their own line with the hours and rate.",
      "Bill hosting and maintenance as a monthly retainer – DeskPop can repeat it for you.",
    ],
    faqs: [
      { q: "How should a web developer structure payments?", a: "A common split is a deposit to start, a payment at a milestone (design signed off or a working site), and the rest at launch." },
      { q: "Should I charge for hosting separately?", a: "Yes – list it on its own line or a monthly invoice so the client sees what's a one-off and what's ongoing." },
    ],
  },
  {
    slug: "copywriter",
    trade: "copywriter",
    plural: "copywriters and writers",
    intro: "A free invoice template for UK copywriters and freelance writers: articles by the word or the piece, and editing.",
    preset: {
      items: [
        { description: "Blog articles – 1,200 words each (May)", qty: "4", price: "180" },
        { description: "Website homepage copy", qty: "1", price: "350" },
        { description: "Proofreading", qty: "2", price: "35" },
      ],
      notes: "Copyright in the final copy passes to the client on payment.",
    },
    tips: [
      "List each piece, or the number of articles and the word count.",
      "Say when copyright passes to the client – usually on payment.",
      "Invoice regular clients monthly for everything delivered that month.",
    ],
    faqs: [
      { q: "Should copywriters charge per word or per piece?", a: "Per piece (or per project) is easier for clients to approve, and rewards you for writing tightly. Per word is common for articles." },
      { q: "When does copyright transfer?", a: "Only when your contract says so – many writers transfer it on full payment. Put that line on the invoice too." },
    ],
  },
  {
    slug: "consultant",
    trade: "consultant",
    plural: "consultants and coaches",
    intro: "A free invoice template for UK consultants, coaches and freelance advisers: day rates, sessions and expenses.",
    preset: {
      items: [
        { description: "Consulting – day rate (3, 10 and 17 July)", qty: "3", price: "550" },
        { description: "Workshop preparation", qty: "1", price: "275" },
        { description: "Travel expenses – train, London return (receipts attached)", qty: "1", price: "84.20" },
      ],
      notes: "Purchase order: PO-4471",
    },
    tips: [
      "List the days or sessions worked, with your day or hourly rate.",
      "Add the client's purchase order number if they gave you one – big companies won't pay without it.",
      "Re-charge expenses at cost on their own lines, with receipts.",
    ],
    faqs: [
      { q: "How do I work out my day rate?", a: "Start from the income you want, then allow for holidays, admin days and quiet spells – our day rate calculator does the sums." },
      { q: "Can I charge expenses on top?", a: "Yes, if you agreed it. Put them on separate lines at cost; you can still claim them as business expenses." },
    ],
  },
];

export const invoiceTemplate = (slug: string) => INVOICE_TEMPLATES.find((t) => t.slug === slug);
