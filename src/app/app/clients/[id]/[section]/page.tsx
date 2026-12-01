import { notFound } from "next/navigation";
import { CLIENT_SLUG } from "@/lib/sections";
import { ClientView } from "../ClientView";

/** A client's other tabs: /quotes, /invoices, /money, /client-page, /details. */
export default async function ClientSectionPage({ params }: PageProps<"/app/clients/[id]/[section]">) {
  const { id, section } = await params;
  const sectionId = Object.entries(CLIENT_SLUG).find(([, slug]) => slug === section)?.[0];
  if (!sectionId || sectionId === "c-projects") notFound();
  return <ClientView id={id} section={sectionId} />;
}
