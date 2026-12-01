# SoloDesk (working name)

Clients, projects, invoices and Self Assessment help for UK sole traders and very small businesses
(the freelance designer, photographer, bookkeeper, maker).

## What's in it

- **Clients** – a light CRM: lead / active / past, contact details, notes, what they've paid and owe.
- **Projects** – stage (enquiry → quoted → in progress → done), price, due date, your to-dos, the things you're
  waiting on from the client, and a message thread.
- **Client page** – `/p/<key>`, opened with a PIN you set per client. They see shared projects and progress, tick off
  what you asked them for, message you, and see invoices with your payment details. Wrong PINs lock it
  (15 min → 1 h → 1 day); changing the PIN signs everyone out.
- **Invoices** – numbered automatically, made from a project, print / save as PDF, draft → sent → paid. Marking one
  paid adds the income on the paid date.
- **Money** – income and expenses by tax year, CSV bank statement import (skips lines already imported), each
  category mapped to its SA103S box.
- **Tax** – SA103S box figures, profit, the £1,000 trading allowance check, income tax + Class 4 NI + student loan
  estimate, a full-year projection, payments on account and dates, Making Tax Digital and VAT threshold checks.

Rates live in `src/lib/tax.ts` (2026/27, England / Wales / NI). Check them each April and after a Budget.

## Stack

Next.js 16 (App Router, Server Actions, `proxy.ts`) + Supabase (auth by email link, Postgres with row level security:
every row belongs to its owner). The client portal never uses the owner's session: the server checks the PIN, then
reads that client's shared rows with the service role.

## Setup

1. Create a Supabase project, then `npx supabase link --project-ref <ref>` and `npx supabase db push`
   (runs `supabase/migrations`).
2. Supabase → Authentication → URL configuration: Site URL = your site; add `<site>/auth/callback` to the redirect URLs.
   For real users, set up custom SMTP (the built-in email is rate limited).
3. Copy `.env.example` to `.env.local` and fill it in.
4. `npm install`, `npm run dev`.
