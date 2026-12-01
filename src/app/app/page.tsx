import { Home } from "./Home";

export const metadata = { title: "Home" };

export default async function HomePage({ searchParams }: PageProps<"/app">) {
  return <Home sp={await searchParams} />;
}
