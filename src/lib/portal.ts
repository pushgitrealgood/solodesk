import "server-only";
import bcrypt from "bcryptjs";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/server";
import type { Client } from "@/lib/types";

/**
 * Client portal (/p/<portal_key>): a client unlocks it with the PIN their business gave them. The unlock is a
 * cookie signed with the client's PIN hash, so changing the PIN (or turning the portal off) signs them out.
 * Wrong PINs lock the portal for 15 minutes, then an hour, then a day.
 */

export const MAX_PIN_ATTEMPTS = 5;
const LOCK_MINUTES = [15, 60, 24 * 60];

const cookieName = (clientId: string) => `portal_${clientId}`;
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/p",
  maxAge: 60 * 60 * 24 * 30,
};

function sign(client: Pick<Client, "id" | "pin_hash">) {
  const secret = process.env.PORTAL_COOKIE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createHmac("sha256", secret).update(`${client.id}:${client.pin_hash}`).digest("hex");
}

export const isValidPin = (pin: string) => /^\d{4,8}$/.test(pin);
export const hashPin = (pin: string) => bcrypt.hash(pin, 10);

/** The client behind a portal link (whether or not it's unlocked); null when the link is wrong or the portal is off. */
export async function getPortalClient(portalKey: string): Promise<Client | null> {
  if (!/^[a-f0-9]{32}$/.test(portalKey)) return null;
  const { data } = await createAdminClient().from("clients").select("*").eq("portal_key", portalKey).maybeSingle();
  const client = data as Client | null;
  return client?.pin_hash ? client : null;
}

export const isLocked = (c: Client) => !!c.locked_until && new Date(c.locked_until) > new Date();

/** Checks a PIN; returns "ok", "wrong" or "locked" (and records the attempt). */
export async function tryPin(client: Client, pin: string): Promise<"ok" | "wrong" | "locked"> {
  if (isLocked(client)) return "locked";
  const db = createAdminClient();
  if (isValidPin(pin) && client.pin_hash && (await bcrypt.compare(pin, client.pin_hash))) {
    if (client.failed_attempts || client.lockouts) {
      await db.from("clients").update({ failed_attempts: 0, lockouts: 0, locked_until: null }).eq("id", client.id);
    }
    (await cookies()).set(cookieName(client.id), sign(client), cookieOptions);
    return "ok";
  }
  const attempts = client.failed_attempts + 1;
  const locked = attempts >= MAX_PIN_ATTEMPTS;
  const minutes = LOCK_MINUTES[Math.min(client.lockouts, LOCK_MINUTES.length - 1)];
  await db
    .from("clients")
    .update({
      failed_attempts: locked ? 0 : attempts,
      locked_until: locked ? new Date(Date.now() + minutes * 60_000).toISOString() : null,
      ...(locked ? { lockouts: client.lockouts + 1 } : {}),
    })
    .eq("id", client.id);
  return locked ? "locked" : "wrong";
}

/** True when this browser has unlocked the client's portal with their current PIN. */
export async function isUnlocked(client: Client): Promise<boolean> {
  const value = (await cookies()).get(cookieName(client.id))?.value;
  if (!value || !client.pin_hash) return false;
  const expected = Buffer.from(sign(client));
  const actual = Buffer.from(value);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function lockPortal(client: Client) {
  (await cookies()).set(cookieName(client.id), "", { ...cookieOptions, maxAge: 0 });
}
