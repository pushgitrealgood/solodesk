import { OverviewView } from "../OverviewView";

export const metadata = { title: "Time" };

export default async function TimePage({ searchParams }: PageProps<"/app/time">) {
  return <OverviewView sp={await searchParams} section="time" />;
}
