import { OverviewView } from "../OverviewView";

export const metadata = { title: "Money in & out" };

export default async function MoneyPage({ searchParams }: PageProps<"/app/money">) {
  return <OverviewView sp={await searchParams} section="money" />;
}
