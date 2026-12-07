import Link from "next/link";
import { AccountTabs } from "@/components/AccountTabs";
import { LogoUpload } from "@/components/LogoUpload";
import { Submit } from "@/components/ui";
import { createAdminClient, requireUser } from "@/lib/supabase/server";
import { STUDENT_LOAN_PLANS } from "@/lib/tax";
import type { Business } from "@/lib/types";
import { signOut } from "@/app/login/actions";
import { arrange, OVERVIEW_SECTIONS } from "@/lib/sections";
import { ChaserDays, Switch } from "@/components/AccountExtras";
import { ConfirmSubmit, CopyButton } from "@/components/ui";
import { emailReady } from "@/lib/email";
import { can } from "@/lib/plans";
import { PORTAL_TARGET, whiteLabelReady } from "@/lib/whitelabel";
import { WhiteLabel } from "@/components/WhiteLabel";
import { siteUrl } from "@/lib/site";
import { stripe, stripeReady } from "@/lib/stripe";
import { connectStripe, newCalendarLink, refreshStripe, saveBusiness, saveMenu } from "../actions";

export const metadata = { title: "Account" };

export default async function SettingsPage({ searchParams }: PageProps<"/app/settings">) {
  const { supabase, userId } = await requireUser();
  const { data: b } = await supabase.from("businesses").select("*").eq("owner_id", userId).maybeSingle<Business>();
  const { data: claims } = await supabase.auth.getClaims();
  const email = (claims?.claims?.email as string | undefined) ?? "";

  const menu = arrange(OVERVIEW_SECTIONS, b?.prefs?.overview);
  const sp = await searchParams;
  const tab = (["business", "invoicing", "connections", "menu"] as const).find((t) => t === sp.tab) ?? "business";
  // back from Stripe: check whether the account can take payments yet (no page refresh needed, we're drawing it now)
  if (sp.stripe === "done" && b?.stripe_account_id && !b.stripe_ready && stripeReady()) {
    const acct = await stripe<{ charges_enabled: boolean }>(`accounts/${b.stripe_account_id}`, {}, { method: "GET" }).catch(() => null);
    if (acct?.charges_enabled) {
      await createAdminClient().from("businesses").update({ stripe_ready: true }).eq("owner_id", userId);
      b.stripe_ready = true;
    }
  }
  const calUrl = `${(await siteUrl()).replace(/^http:/, "http:")}/cal/${b?.calendar_token ?? ""}.ics`;
  return (
    <div className="max-w-2xl space-y-6">
    <AccountTabs current={tab} />
    <form action={saveBusiness} className={tab === "business" || tab === "invoicing" ? "space-y-6" : "hidden"}>
      <section hidden={tab !== "business"} className="card grid gap-3 sm:grid-cols-2">
        <h2 className="h2 sm:col-span-2">Your business</h2>
        <div className="sm:col-span-2">
          <span className="label">Logo</span>
          <LogoUpload userId={userId} url={b?.logo_url ?? null} name={b?.name ?? ""} />
        </div>
        {can(b, "white_label") && (
          <label className="sm:col-span-2">
            <span className="label">Brand colour (client pages, invoices and quotes)</span>
            <span className="flex items-center gap-2">
              <input type="color" name="brand_color" defaultValue={b?.brand_color ?? "#e8590c"} className="h-9 w-14 cursor-pointer rounded border border-edge" />
              <span className="text-xs text-muted">Leave as orange to use DeskPop&apos;s colour.</span>
            </span>
          </label>
        )}
        <Field name="name" label="Business name" value={b?.name} placeholder="e.g. Becky Moss Design" />
        <Field name="your_name" label="Your name" value={b?.your_name} />
        <Field name="email" label="Email on invoices" value={b?.email || email} type="email" />
        <Field name="phone" label="Phone" value={b?.phone} />
        <div className="sm:col-span-2">
          <label className="label" htmlFor="address">
            Address
          </label>
          <textarea id="address" name="address" rows={3} className="input" defaultValue={b?.address} />
        </div>
      </section>

      <section hidden={tab !== "invoicing"} className="card grid gap-3 sm:grid-cols-2">
        <h2 className="h2 sm:col-span-2">Invoices</h2>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="payment_details">
            How clients pay you
          </label>
          <textarea
            id="payment_details"
            name="payment_details"
            rows={3}
            className="input"
            defaultValue={b?.payment_details}
            placeholder={"Bank transfer to Becky Moss\nSort code 00-00-00 · Account 12345678"}
          />
        </div>
        <Field name="invoice_prefix" label="Number prefix" value={b?.invoice_prefix ?? "INV-"} />
        <Field name="next_invoice_number" label="Next number" value={String(b?.next_invoice_number ?? 1)} type="number" />
        <Field name="payment_terms_days" label="Days to pay" value={String(b?.payment_terms_days ?? 14)} type="number" />
      </section>

      <section id="tax-settings" hidden={tab !== "invoicing"} className="card grid gap-3 sm:grid-cols-2">
        <h2 className="h2 sm:col-span-2">Tax</h2>
        <div>
          <label className="label" htmlFor="business_type">
            You trade as
          </label>
          <select id="business_type" name="business_type" className="input" defaultValue={b?.business_type ?? "sole_trader"}>
            <option value="sole_trader">Sole trader (Self Assessment)</option>
            <option value="limited">Limited company (Corporation Tax)</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="year_end_month">
            Company year ends (limited companies)
          </label>
          <select id="year_end_month" name="year_end_month" className="input" defaultValue={b?.year_end_month ?? 3}>
            {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((m, i) => (
              <option key={m} value={i + 1}>
                End of {m}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="student_loan_plan">
            Student loan (sole traders)
          </label>
          <select id="student_loan_plan" name="student_loan_plan" className="input" defaultValue={b?.student_loan_plan ?? ""}>
            <option value="">None</option>
            {Object.entries(STUDENT_LOAN_PLANS).map(([k, p]) => (
              <option key={k} value={k}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input type="checkbox" name="scottish_taxpayer" defaultChecked={b?.scottish_taxpayer} className="accent-brand" /> I live in Scotland
        </label>
        <div className="space-y-2 border-t border-line pt-3 text-sm sm:col-span-2">
          <p className="font-medium">Making Tax Digital (sole traders)</p>
          <label className="flex items-start gap-2">
            <input type="checkbox" name="mtd_on" defaultChecked={b?.mtd_on} className="mt-0.5 accent-brand" />
            <span>
              I send HMRC quarterly updates
              <span className="block text-xs text-muted">Puts the quarterly deadlines in your diary and calendar feed.</span>
            </span>
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" name="mtd_calendar" defaultChecked={b?.mtd_calendar} className="mt-0.5 accent-brand" />
            <span>
              I use calendar quarters
              <span className="block text-xs text-muted">1 Apr–30 Jun, 1 Jul–30 Sep… instead of HMRC&apos;s standard 6 Apr–5 Jul, 6 Jul–5 Oct… (choose the same in your MTD software).</span>
            </span>
          </label>
        </div>
      </section>

      <Submit>Save settings</Submit>
    </form>

    {tab === "menu" && (
    <form action={saveMenu} className="card space-y-3">
      <h2 className="h2">Menu</h2>
      <p className="text-sm text-muted">The pages in the sidebar and on Home. Drag them in the sidebar to reorder.</p>
      <ul className="space-y-1.5 text-sm">
        {menu.all.map((d) => (
          <li key={d.id}>
            <input type="hidden" name="all" value={d.id} />
            <label className="flex items-center gap-2">
              <input type="checkbox" name="shown" value={d.id} defaultChecked={!menu.hiddenIds.has(d.id)} className="accent-brand" /> {d.label}
            </label>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Submit className="btn-quiet">Save menu</Submit>
        <button name="reset" value="1" className="btn-quiet">
          Reset to the standard menu
        </button>
      </div>
    </form>
    )}

    {tab === "connections" && (
    <>
    <section className="card space-y-3">
      <h2 className="h2">Email</h2>
      {!emailReady() ? (
        <p className="text-sm text-muted">Not available yet. Until then, copy each invoice&apos;s private link and send it yourself.</p>
      ) : !can(b, "email") ? (
        <p className="text-sm text-muted">
          On Solo and Pro: email invoices, quotes and approvals to clients, with overdue reminders.{" "}
          <Link href="/app/billing" className="link">
            See plans
          </Link>
        </p>
      ) : (
        <div className="space-y-4">
          <Switch name="email_on" on={b?.email_on !== false} label="Email clients">
            <p className="text-xs text-muted">
              {b?.email_on !== false
                ? <>Each invoice, quote and approval gets an Email button. Replies come to {b?.email || email}.</>
                : "DeskPop won't email your clients. Copy each private link and send it yourself."}
            </p>
          </Switch>
          <Switch name="email_chasers" on={!!b?.email_chasers && b?.email_on !== false} disabled={b?.email_on === false} label="Overdue reminders">
            <p className="text-xs text-muted">Emails the client the invoice link when it&apos;s overdue, and stops once it&apos;s marked paid.</p>
            {b?.email_chasers && b?.email_on !== false && <ChaserDays days={b?.chaser_days?.length ? b.chaser_days : [1, 7, 14]} />}
          </Switch>
        </div>
      )}
    </section>

    <section className="card space-y-3">
      <h2 className="h2">Emails from DeskPop</h2>
      <Switch name="tips_email" on={b?.tips_email !== false} label="Getting-started tips">
        <p className="text-xs text-muted">A few short emails while you&apos;re setting up, and one when you first get paid. Emails about your account and your bill always come.</p>
      </Switch>
    </section>

    <section className="card space-y-3">
      <h2 className="h2">Card payments</h2>
      {!stripeReady() ? (
        <p className="text-sm text-muted">Not available yet.</p>
      ) : b?.stripe_ready ? (
        <p className="text-sm text-good">✓ Connected. Invoices show &ldquo;Pay now by card&rdquo; and are marked paid when the money comes in. Payments go to your own Stripe account.</p>
      ) : (
        <div className="space-y-2 text-sm">
          <p className="text-muted">Let clients pay invoices by card. You connect your own Stripe account (free to set up; Stripe charges per payment) and the money goes straight to you.</p>
          <div className="flex gap-2">
            <form action={connectStripe}>
              <Submit className="btn">{b?.stripe_account_id ? "Finish setting up Stripe" : "Connect Stripe"}</Submit>
            </form>
            {b?.stripe_account_id && (
              <form action={refreshStripe}>
                <Submit className="btn-quiet">Check again</Submit>
              </form>
            )}
          </div>
        </div>
      )}
    </section>

    <section className="card space-y-3">
      <h2 className="h2">Your own addresses</h2>
      <WhiteLabel b={b} ready={whiteLabelReady()} allowed={can(b, "white_label")} portalTarget={PORTAL_TARGET} />
    </section>

    <section className="card space-y-3">
      <h2 className="h2">Calendar feed</h2>
      <p className="text-sm text-muted">
        Add your diary to Google, Apple or Outlook Calendar: to-dos, reminders, deadlines, invoices due and tax dates. In Google Calendar: Other calendars → + → From URL.
      </p>
      <div className="flex gap-1.5">
        <input readOnly value={calUrl} className="input font-mono text-xs" aria-label="Calendar feed address" />
        <CopyButton text={calUrl} />
      </div>
      <form action={newCalendarLink}>
        <ConfirmSubmit className="btn-quiet px-2 py-1 text-xs" message="Make a new address? Calendars using the old one stop updating.">
          New address
        </ConfirmSubmit>
      </form>
    </section>

    </>
    )}

    <form action={signOut} className="flex flex-wrap items-center gap-3 border-t border-line pt-6 text-sm">
      <span className="text-muted">Signed in as {email}</span>
      <button className="btn-quiet">Sign out</button>
    </form>
    </div>
  );
}

function Field({ name, label, value, type = "text", placeholder }: { name: string; label: string; value?: string | null; type?: string; placeholder?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <input id={name} name={name} type={type} className="input" defaultValue={value ?? ""} placeholder={placeholder} />
    </div>
  );
}
