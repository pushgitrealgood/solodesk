import { OverviewView } from "../OverviewView";

export const metadata = { title: "Diary" };

export default async function DiaryPage({ searchParams }: PageProps<"/app/diary">) {
  return <OverviewView sp={await searchParams} section="diary" />;
}
