import { Logo } from "@/components/Logo";
import { redirect } from "next/navigation";
import { getUserId } from "@/lib/supabase/server";
import { LoginForm } from "./LoginForm";
import { googleReady } from "./actions";
import { inviterName, referrerByCode } from "@/lib/referrals";

export const metadata = { title: "Sign in", robots: { index: false, follow: true }, alternates: { canonical: "/login" } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getUserId()) redirect("/app");
  const { error, via: rawVia } = await searchParams;
  const google = await googleReady();
  const ref = await referrerByCode(String(rawVia ?? ""));
  const invitedBy = ref ? (ref.kind === "affiliate" ? ref.name : await inviterName(ref.owner_id)) : "";
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4">
      <div className="mb-6">
        <Logo />
      </div>
      <div className="card w-full max-w-sm p-6">
        <LoginForm linkError={error === "link"} googleError={error === "google"} google={google} via={ref?.code} invitedBy={invitedBy} />
      </div>
    </div>
  );
}
