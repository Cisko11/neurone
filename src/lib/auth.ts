import "server-only";
import { cookies } from "next/headers";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { getSql } from "@/lib/db";
import type { Profile } from "@/lib/types";

export const SESSION_COOKIE = "neurone_session";
const SESSION_DAYS = 30;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const sql = getSql();
  await sql`insert into public.sessions (token, user_id, expires_at) values (${token}, ${userId}, now() + (${SESSION_DAYS} || ' days')::interval)`;
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * SESSION_DAYS,
  });
}

export async function getSession(): Promise<{ userId: string; email: string; profile: Profile } | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const sql = getSql();
  const rows = await sql`
    select p.id, p.email, p.username, p.display_name, p.avatar_url, p.role, p.total_points, p.created_at
    from public.sessions s
    join public.profiles p on p.id = s.user_id
    where s.token = ${token} and s.expires_at > now()
    limit 1`;
  const row = rows[0];
  if (!row) return null;
  const { email, ...profile } = row;
  return {
    userId: row.id as string,
    email: (email as string) ?? "",
    profile: profile as unknown as Profile,
  };
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const sql = getSql();
    await sql`delete from public.sessions where token = ${token}`;
  }
  store.delete(SESSION_COOKIE);
}
