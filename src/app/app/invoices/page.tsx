import { OverviewView } from "../OverviewView";

export const metadata = { title: "Invoices" };

export default async function InvoicesPage({ searchParams }: PageProps<"/app/invoices">) {
  return <OverviewView sp={await searchParams} section="invoices" />;
}
