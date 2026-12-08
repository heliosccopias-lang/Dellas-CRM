import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { fmtDateTime } from "@/lib/time";

export default async function ConversasPage() {
  const db = await getDb();
  const rows = await db
    .select({
      id: s.conversations.id,
      phone: s.conversations.phone,
      name: s.customers.name,
      aiPaused: s.conversations.aiPaused,
      needsHuman: s.conversations.needsHuman,
      humanReason: s.conversations.humanReason,
      last: s.conversations.lastMessageAt,
    })
    .from(s.conversations)
    .leftJoin(s.customers, eq(s.customers.id, s.conversations.customerId))
    .orderBy(desc(s.conversations.needsHuman), desc(s.conversations.lastMessageAt))
    .limit(200);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Conversas</h1>
      <div className="card divide-y divide-stone-100 p-0">
        {rows.map((c) => (
          <Link key={c.id} href={`/admin/conversas/${c.id}`} className="flex items-center gap-3 p-3 hover:bg-brand-50/50">
            <div className="flex-1">
              <div className="font-medium">{c.name || c.phone}</div>
              {c.needsHuman && <div className="text-sm text-red-600">Precisa de atendimento: {c.humanReason}</div>}
            </div>
            {c.aiPaused && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">IA pausada</span>}
            <span className="text-xs text-stone-400">{fmtDateTime(c.last)}</span>
          </Link>
        ))}
        {!rows.length && <p className="p-4 text-sm text-stone-400">Nenhuma conversa ainda.</p>}
      </div>
    </div>
  );
}
