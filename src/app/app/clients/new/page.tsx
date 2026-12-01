import Link from "next/link";
import { ClientFields } from "@/components/ClientFields";
import { Submit } from "@/components/ui";
import { createClient } from "../../actions";

export const metadata = { title: "New client" };

export default function NewClientPage() {
  return (
    <form action={createClient} className="max-w-xl space-y-5">
      <h1 className="h1">New client</h1>
      <ClientFields />
      <div className="flex items-center gap-3">
        <Submit>Add client</Submit>
        <Link href="/app/clients" className="text-sm text-muted hover:text-ink">
          Cancel
        </Link>
      </div>
    </form>
  );
}
