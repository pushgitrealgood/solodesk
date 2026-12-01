import { OverviewView } from "../OverviewView";

export const metadata = { title: "Tax" };

export default async function TaxPage({ searchParams }: PageProps<"/app/tax">) {
  return <OverviewView sp={await searchParams} section="tax" />;
}
