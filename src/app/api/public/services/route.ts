import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { getSettings, listServices, professionalsForService } from "@/lib/booking";
import { activeShifts, instagramLink, loadDayStatuses, mapsLink, openingHoursSummary, whatsappLink } from "@/lib/calendar";
import { addDays, localDateStr } from "@/lib/time";

export async function GET() {
  const db = await getDb();
  const st = await getSettings(db);
  const svcs = await listServices(db);
  const services = [];
  for (const sv of svcs) {
    const professionals = await professionalsForService(db, sv.id);
    if (professionals.length)
      services.push({
        id: sv.id,
        name: sv.name,
        durationMin: sv.durationMin,
        priceCents: sv.priceCents,
        priceFrom: sv.priceFrom,
        description: sv.description,
        category: sv.category,
        professionals,
      });
  }
  const today = localDateStr(new Date());
  const days = await loadDayStatuses(db, today, addDays(today, Math.min(st.maxDaysAhead, 30)));
  const ig = instagramLink(st.instagram);
  return NextResponse.json({
    business: {
      name: st.businessName,
      tagline: st.tagline,
      highlights: st.highlights.split("\n").map((h) => h.trim()).filter(Boolean),
      address: st.address,
      mapsUrl: mapsLink(st.address, st.mapsUrl),
      whatsapp: st.phone,
      whatsappUrl: whatsappLink(st.phone),
      instagram: ig?.handle ?? "",
      instagramUrl: ig?.url ?? "",
      openingHours: st.openingHours.trim() || openingHoursSummary(await activeShifts(db)),
      maxDaysAhead: st.maxDaysAhead,
    },
    // só os dias com algo a avisar (fechado ou horário reduzido)
    days: days.filter((d) => d.closed || d.partial),
    services,
  });
}
