import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { BookingError, findSlots } from "@/lib/booking";
import { fmtTime, localIso } from "@/lib/time";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const serviceId = Number(u.searchParams.get("serviceId"));
  const date = u.searchParams.get("date") ?? "";
  const professionalId = Number(u.searchParams.get("professionalId")) || undefined;
  if (!serviceId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Parâmetros inválidos" }, { status: 400 });
  }
  try {
    const db = await getDb();
    const slots = await findSlots(db, { serviceId, date, professionalId });
    return NextResponse.json({
      slots: slots.map((s) => ({
        professionalId: s.professionalId,
        professionalName: s.professionalName,
        start: localIso(s.start),
        label: fmtTime(s.start),
      })),
    });
  } catch (e) {
    if (e instanceof BookingError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
