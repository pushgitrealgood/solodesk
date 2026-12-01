import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { InvoiceBadge } from "@/components/badges";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { PrintButton } from "@/components/ui";
import { getPortalClient, isUnlocked } from "@/lib/portal";
import { createAdminClient } from "@/lib/supabase/server";
import type { Invoice } from "@/lib/types";

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };

/** One of the client's invoices (never a draft), behind the same PIN as their page. */
export default async function PortalInvoice({ params }: PageProps<"/p/[key]/invoices/[id]">) {
  const { key, id } = await params;
  const client = await getPortalClient(key);
  if (!client) notFound();
  if (!(await isUnlocked(client))) redirect(`/p/${key}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = createAdminClient();
  const [{ data: invoice }, { data: business }] = await Promise.all([
    db.from("invoices").select("*").eq("id", id).eq("client_id", client.id).neq("status", "draft").maybeSingle<Invoice>(),
    db.from("businesses").select("name, your_name, address, email, phone, payment_details, logo_url").eq("owner_id", client.owner_id).maybeSingle(),
  ]);
  if (!invoice) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      <div className="no-print flex flex-wrap items-center gap-3">
        <Link href={`/p/${key}`} className="text-sm text-muted hover:text-ink">
          ← Back
        </Link>
        <span className="font-semibold">Invoice {invoice.number}</span>
        <InvoiceBadge status={invoice.status} dueDate={invoice.due_date} />
        <span className="ml-auto">
          <PrintButton />
        </span>
      </div>
      <InvoiceDocument invoice={invoice} business={business} client={client} />
    </div>
  );
}
