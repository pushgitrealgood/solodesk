// Every morning: asks the app to send any due overdue-invoice reminders (POST /api/cron/chasers with CRON_SECRET).
export default async () => {
  const site = process.env.URL ?? "https://getsolodesk.netlify.app";
  if (!process.env.CRON_SECRET) return new Response("CRON_SECRET not set", { status: 200 });
  const res = await fetch(`${site}/api/cron/chasers`, { method: "POST", headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
  return new Response(await res.text(), { status: 200 });
};

export const config = { schedule: "0 9 * * *" };
