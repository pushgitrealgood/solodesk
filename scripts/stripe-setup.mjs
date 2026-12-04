#!/usr/bin/env node
// One-off Stripe setup for DeskPop. Run in test mode first:
//   STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs
// It creates (or reuses) the Solo and Pro products with monthly and yearly GBP prices, the customer billing portal, and two
// webhook endpoints (your account: subscriptions; connected accounts: card payments). It prints the env vars to set on
// Netlify, or sets them itself with --netlify (uses the Netlify CLI linked to this folder). It never prints the secret key.
import { execFileSync } from "node:child_process";

const KEY = process.env.STRIPE_SECRET_KEY;
// Webhooks must point at the main domain: Stripe does not follow the old address's redirect.
const SITE = process.env.SITE_URL ?? "https://deskpop.co.uk";
const NETLIFY = process.argv.includes("--netlify");
if (!KEY) {
  console.error("Set STRIPE_SECRET_KEY first (sk_test_… to start).");
  process.exit(1);
}

async function api(path, params = {}, method = "POST") {
  const body = new URLSearchParams();
  const add = (k, v) => (Array.isArray(v) ? v.forEach((x, i) => add(`${k}[${i}]`, x)) : typeof v === "object" && v !== null ? Object.entries(v).forEach(([kk, vv]) => add(`${k}[${kk}]`, vv)) : body.append(k, String(v)));
  Object.entries(params).forEach(([k, v]) => add(k, v));
  const res = await fetch(`https://api.stripe.com/v1/${path}${method === "GET" ? `?${body}` : ""}`, {
    method,
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: method === "POST" ? body : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${path}: ${json.error?.message}`);
  return json;
}

const PLANS = [
  { id: "solo", name: "DeskPop Solo", monthly: 900, yearly: 9000 },
  { id: "pro", name: "DeskPop Pro", monthly: 1900, yearly: 19000 },
];
const env = {};
const products = [];

for (const plan of PLANS) {
  const found = (await api("products/search", { query: `metadata['deskpop_plan']:'${plan.id}'` }, "GET")).data[0];
  // search can lag a minute behind new products, so also look up by the prices' lookup keys before creating one
  const byPrice = found ? null : (await api("prices", { "lookup_keys[0]": `deskpop_${plan.id}_monthly`, active: true, "expand[0]": "data.product" }, "GET")).data[0]?.product;
  const product = found ?? byPrice ?? (await api("products", { name: plan.name, "metadata[deskpop_plan]": plan.id }));
  products.push(product);
  for (const [interval, amount] of [
    ["month", plan.monthly],
    ["year", plan.yearly],
  ]) {
    const lookup = `deskpop_${plan.id}_${interval}ly`;
    const existing = (await api("prices", { "lookup_keys[0]": lookup, active: true }, "GET")).data[0];
    const price = existing ?? (await api("prices", { product: product.id, currency: "gbp", unit_amount: amount, "recurring[interval]": interval, lookup_key: lookup }));
    env[`STRIPE_PRICE_${plan.id.toUpperCase()}_${interval === "month" ? "MONTHLY" : "YEARLY"}`] = price.id;
  }
  console.log(`✓ ${plan.name}`);
}

const prices = Object.values(env);
await api("billing_portal/configurations", {
  "business_profile[headline]": "DeskPop: manage your plan",
  "features[invoice_history][enabled]": true,
  "features[payment_method_update][enabled]": true,
  "features[subscription_cancel][enabled]": true,
  "features[subscription_cancel][mode]": "at_period_end",
  "features[subscription_update][enabled]": true,
  "features[subscription_update][default_allowed_updates][0]": "price",
  "features[subscription_update][proration_behavior]": "create_prorations",
  ...Object.fromEntries(
    products.flatMap((prod, i) => [
      [`features[subscription_update][products][${i}][product]`, prod.id],
      ...prices.filter((_, j) => Math.floor(j / 2) === i).map((pr, k) => [`features[subscription_update][products][${i}][prices][${k}]`, pr]),
    ]),
  ),
  default_return_url: `${SITE}/app/billing`,
});
console.log("✓ Billing portal");

const url = `${SITE}/api/webhooks/stripe`;
const hooks = (await api("webhook_endpoints", { limit: 100 }, "GET")).data.filter((h) => h.url === url);
for (const [connect, events, name] of [
  [false, ["checkout.session.completed", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted", "invoice.paid", "charge.refunded"], "STRIPE_WEBHOOK_SECRET"],
  [true, ["checkout.session.completed", "account.updated"], "STRIPE_CONNECT_WEBHOOK_SECRET"],
]) {
  if (hooks.some((h) => events.every((e) => h.enabled_events.includes(e)) && h.enabled_events.length === events.length)) {
    console.log(`• ${name}: endpoint already exists; its signing secret is in the Stripe dashboard (Developers → Webhooks)`);
    continue;
  }
  // the same endpoint with an older list of events: update it (keeps its signing secret) rather than adding a second one
  const older = hooks.find((h) => Boolean(h.application) === connect && (connect ? h.enabled_events.includes("account.updated") : h.enabled_events.includes("customer.subscription.updated")));
  if (older) {
    await api(`webhook_endpoints/${older.id}`, Object.fromEntries(events.map((e, i) => [`enabled_events[${i}]`, e])));
    console.log(`✓ ${name}: endpoint updated with ${events.join(", ")}`);
    continue;
  }
  const hook = await api("webhook_endpoints", { url, connect, ...Object.fromEntries(events.map((e, i) => [`enabled_events[${i}]`, e])) });
  env[name] = hook.secret;
  console.log(`✓ Webhook (${connect ? "connected accounts" : "your account"})`);
}

// ENV_OUT=path: also write every value in full to that file (readable only by you), e.g. to set them somewhere else
if (process.env.ENV_OUT) {
  const { writeFileSync } = await import("node:fs");
  writeFileSync(process.env.ENV_OUT, Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n") + "\n", { mode: 0o600 });
}

if (NETLIFY) {
  // NETLIFY_BIN: a Netlify CLI already signed in and linked to this folder (defaults to `netlify` on the PATH)
  const bin = process.env.NETLIFY_BIN ?? "netlify";
  env.STRIPE_SECRET_KEY = KEY;
  for (const [k, v] of Object.entries(env)) execFileSync(bin, ["env:set", k, v], { stdio: "ignore" });
  console.log(`✓ Set on Netlify: ${Object.keys(env).join(", ")}. Redeploy for them to take effect.`);
} else {
  console.log("\nAdd these on Netlify (plus STRIPE_SECRET_KEY), then redeploy:");
  for (const [k, v] of Object.entries(env)) console.log(`${k}=${k.includes("SECRET") ? `${v.slice(0, 10)}…` : v}`);
}
