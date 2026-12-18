import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { getSettings } from "@/lib/booking";
import { logoutAction } from "./actions";

export const dynamic = "force-dynamic";

const NAV = [
  ["/admin", "Agenda"],
  ["/admin/conversas", "Conversas"],
  ["/admin/clientes", "Clientes"],
  ["/admin/servicos", "Serviços"],
  ["/admin/profissionais", "Profissionais"],
  ["/admin/simulador", "Testar IA"],
  ["/admin/configuracoes", "Configurações"],
] as const;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const db = await getDb();
  const st = await getSettings(db);
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(s.conversations)
    .where(eq(s.conversations.needsHuman, true));
  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <span className="text-lg font-semibold text-brand-700">{st.businessName}</span>
          <nav className="flex flex-wrap gap-1 text-sm">
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} className="rounded-md px-2.5 py-1.5 hover:bg-brand-50">
                {label}
                {href === "/admin/conversas" && n > 0 && (
                  <span className="ml-1 rounded-full bg-brand-600 px-1.5 text-xs text-white">{n}</span>
                )}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Link href="/agendar" target="_blank" className="text-brand-600 hover:underline">
              Página de agendamento ↗
            </Link>
            <form action={logoutAction}>
              <button className="text-stone-500 hover:text-stone-800">Sair</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 print:max-w-none print:p-0">{children}</main>
    </div>
  );
}
