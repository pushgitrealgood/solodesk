import { notFound, redirect } from "next/navigation";
import { CLIENT_OLD_SLUG, CLIENT_SLUG } from "@/lib/sections";
import { ClientView } from "../ClientView";

/** A client's other tabs: /money (invoices, quotes, money in & out) and /details (client page, contact details). */
export default async function ClientSectionPage({ params }: PageProps<"/app/clients/[id]/[section]">) {
  const { id, section } = await params;
  if (CLIENT_OLD_SLUG[section]) redirect(`/app/clients/${id}/${CLIENT_OLD_SLUG[section]}`);
  const sectionId = Object.entries(CLIENT_SLUG).find(([, slug]) => slug === section)?.[0];
  if (!sectionId || sectionId === "c-projects") notFound();
  return <ClientView id={id} section={sectionId} />;
}
