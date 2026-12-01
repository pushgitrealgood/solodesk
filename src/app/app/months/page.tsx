import { OverviewView } from "../OverviewView";

export const metadata = { title: "Month by month" };

export default async function MonthsPage({ searchParams }: PageProps<"/app/months">) {
  return <OverviewView sp={await searchParams} section="year" />;
}
