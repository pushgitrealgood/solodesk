import { OverviewView } from "../OverviewView";

export const metadata = { title: "Quotes" };

export default async function QuotesPage({ searchParams }: PageProps<"/app/quotes">) {
  return <OverviewView sp={await searchParams} section="quotes" />;
}
