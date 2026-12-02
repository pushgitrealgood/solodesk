import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/** Card payments are switched on once STRIPE_SECRET_KEY (your platform's key) and STRIPE_WEBHOOK_SECRET are set. */
export const stripeReady = () => !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);

type Params = Record<string, string | number | boolean | undefined>;

/** A Stripe API call (form-encoded). `account` acts on a connected account (the sole trader's own Stripe). */
export async function stripe<T = Record<string, unknown>>(path: string, params: Params = {}, opts: { account?: string; method?: "GET" | "POST" } = {}): Promise<T> {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined) body.append(k, String(v));
  const method = opts.method ?? "POST";
  const res = await fetch(`https://api.stripe.com/v1/${path}${method === "GET" && body.toString() ? `?${body}` : ""}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
      ...(opts.account ? { "Stripe-Account": opts.account } : {}),
    },
    body: method === "POST" ? body : undefined,
  });
  const json = (await res.json()) as T & { error?: { message: string } };
  if (!res.ok) throw new Error(json.error?.message ?? `Stripe error ${res.status}`);
  return json;
}

/** Checks a webhook's Stripe-Signature header (HMAC-SHA256 of "timestamp.body", within 5 minutes). */
export function verifyStripeSignature(raw: string, header: string | null) {
  // one endpoint can serve both your account's events and connected accounts' (Stripe gives each its own secret)
  return [process.env.STRIPE_WEBHOOK_SECRET, process.env.STRIPE_CONNECT_WEBHOOK_SECRET].some((secret) => !!secret && verifyWith(raw, header, secret));
}

function verifyWith(raw: string, header: string | null, secret: string) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex");
  return header
    .split(",")
    .filter((p) => p.startsWith("v1="))
    .some((p) => {
      const sig = Buffer.from(p.slice(3), "hex");
      const exp = Buffer.from(expected, "hex");
      return sig.length === exp.length && timingSafeEqual(sig, exp);
    });
}
