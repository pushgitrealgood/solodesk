import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserId } from "@/lib/supabase/server";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getUserId()) redirect("/app");
  const { error } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <Link href="/" className="mb-8 text-2xl font-extrabold tracking-tight">
        Solo<span className="text-brand">Desk</span>
      </Link>
      <div className="card w-full max-w-sm p-6">
        <LoginForm linkError={error === "link"} />
      </div>
    </div>
  );
}
