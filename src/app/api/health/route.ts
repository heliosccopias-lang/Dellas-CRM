import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { getSettings } from "@/lib/booking";

/** Verifica se o banco está acessível. Não expõe dados. */
export async function GET() {
  try {
    const db = await getDb();
    await getSettings(db);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const err = e as { message?: string; code?: string; cause?: { message?: string; code?: string } };
    const msg = `${err.code ?? ""} ${err.message ?? ""} ${err.cause?.code ?? ""} ${err.cause?.message ?? ""}`
      .replace(/postgres(ql)?:\/\/[^\s]+/g, "[url]")
      .slice(0, 300);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
