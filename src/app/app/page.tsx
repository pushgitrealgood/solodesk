import { OverviewView } from "./OverviewView";

export const metadata = { title: "Home" };

export default async function Home({ searchParams }: PageProps<"/app">) {
  return <OverviewView sp={await searchParams} section="home" />;
}
