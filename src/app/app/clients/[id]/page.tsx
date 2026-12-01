import { ClientView } from "./ClientView";

export default async function ClientProjectsPage({ params }: PageProps<"/app/clients/[id]">) {
  const { id } = await params;
  return <ClientView id={id} section="c-projects" />;
}
