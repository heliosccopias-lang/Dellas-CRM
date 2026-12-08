import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { sendDailyAgendas, sendReminders } from "@/lib/jobs";

/** Chamar a cada 15 minutos com o cabeçalho Authorization: Bearer CRON_SECRET */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }
  const db = await getDb();
  const reminders = await sendReminders(db);
  const agendas = await sendDailyAgendas(db);
  return NextResponse.json({ reminders, agendas });
}
