import { LogoUpload } from "@/components/LogoUpload";
import { Submit } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";
import { STUDENT_LOAN_PLANS } from "@/lib/tax";
import type { Business } from "@/lib/types";
import { signOut } from "@/app/login/actions";
import { arrange, OVERVIEW_SECTIONS } from "@/lib/sections";
import { saveBusiness, saveMenu } from "../actions";

export const metadata = { title: "Account" };

export default async function SettingsPage() {
  const { supabase, userId } = await requireUser();
  const { data: b } = await supabase.from("businesses").select("*").eq("owner_id", userId).maybeSingle<Business>();
  const { data: claims } = await supabase.auth.getClaims();
  const email = (claims?.claims?.email as string | undefined) ?? "";

  const menu = arrange(OVERVIEW_SECTIONS, b?.prefs?.overview);
  return (
    <div className="max-w-2xl space-y-8">
    <form action={saveBusiness} className="space-y-6">
      <h1 className="h1">Account</h1>
      <section className="card grid gap-3 sm:grid-cols-2">
        <h2 className="h2 sm:col-span-2">Your business</h2>
        <div className="sm:col-span-2">
          <span className="label">Logo</span>
          <LogoUpload userId={userId} url={b?.logo_url ?? null} name={b?.name ?? ""} />
        </div>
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

      <section className="card grid gap-3 sm:grid-cols-2">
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

      <section className="card grid gap-3 sm:grid-cols-2">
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
      </section>

      <Submit>Save settings</Submit>
    </form>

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
