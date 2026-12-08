"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, checkPassword, createSessionToken } from "@/lib/auth";

export async function loginAction(_: { error?: string } | undefined, f: FormData) {
  if (!checkPassword(String(f.get("password") ?? ""))) return { error: "Senha incorreta." };
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 86400,
  });
  const next = String(f.get("next") ?? "/admin");
  redirect(next.startsWith("/admin") ? next : "/admin");
}
