import { Logo } from "@/components/Logo";
import { redirect } from "next/navigation";
import { getUserId } from "@/lib/supabase/server";
import { LoginForm } from "./LoginForm";
import { googleReady } from "./actions";

export const metadata = { title: "Sign in", robots: { index: false, follow: true }, alternates: { canonical: "/login" } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getUserId()) redirect("/app");
  const { error } = await searchParams;
  const google = await googleReady();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4">
      <div className="mb-6">
        <Logo />
      </div>
      <div className="card w-full max-w-sm p-6">
        <LoginForm linkError={error === "link"} googleError={error === "google"} google={google} />
      </div>
    </div>
  );
}
