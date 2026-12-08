import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { getSettings, listServices, professionalsForService } from "@/lib/booking";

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
        professionals,
      });
  }
  return NextResponse.json({
    business: { name: st.businessName, address: st.address, maxDaysAhead: st.maxDaysAhead },
    services,
  });
}
