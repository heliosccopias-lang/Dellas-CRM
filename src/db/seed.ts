import { sql } from "drizzle-orm";
import type { DB } from "./index";
import * as s from "./schema";

/** Dados iniciais de exemplo. Tudo pode ser editado no painel. */
export async function seedIfEmpty(db: DB) {
  const existing = await db.select({ id: s.settings.id }).from(s.settings);
  if (existing.length) return;

  await db.insert(s.settings).values({
    id: 1,
    businessName: "Dellas",
    address: "Endereço a definir",
    knowledge:
      "Formas de pagamento: Pix, dinheiro e cartão.\n" +
      "Tolerância de atraso: 15 minutos.\n" +
      "Edite este texto em Configurações com tudo que a secretária precisa saber.",
  });

  const [ana] = await db
    .insert(s.professionals)
    .values({ name: "Profissional 1" })
    .returning();

  const svc = await db
    .insert(s.services)
    .values([
      { name: "Corte feminino", durationMin: 60, priceCents: 8000 },
      { name: "Escova", durationMin: 45, priceCents: 5000 },
      { name: "Manicure", durationMin: 45, priceCents: 3500 },
    ])
    .returning();

  await db
    .insert(s.professionalServices)
    .values(svc.map((x) => ({ professionalId: ana.id, serviceId: x.id })));

  // Terça a sábado, 9h–12h e 13h–19h
  const rows = [];
  for (const weekday of [2, 3, 4, 5, 6]) {
    rows.push({ professionalId: ana.id, weekday, startMin: 9 * 60, endMin: 12 * 60 });
    rows.push({ professionalId: ana.id, weekday, startMin: 13 * 60, endMin: 19 * 60 });
  }
  await db.insert(s.workingHours).values(rows);
  await db.execute(sql`select 1`);
}
