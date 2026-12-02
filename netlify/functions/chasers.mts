// Every morning: runs the app's daily job (recurring invoices, overdue reminders, white-label domain checks).
export default async () => {
  const site = process.env.URL ?? "https://deskpop.co.uk";
  if (!process.env.CRON_SECRET) return new Response("CRON_SECRET not set", { status: 200 });
  const res = await fetch(`${site}/api/cron/daily`, { method: "POST", headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
  return new Response(await res.text(), { status: 200 });
};

export const config = { schedule: "0 9 * * *" };
