import { and, asc, gt, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { getSettings } from "@/lib/booking";
import { activeShifts, openingHoursSummary } from "@/lib/calendar";
import { aiConfigured } from "@/lib/ai";
import { provider } from "@/lib/whatsapp";
import { fmtDateLong, fmtTime, localDateStr, localMinutes } from "@/lib/time";
import { deleteTimeOffAction } from "../actions";
import { TimeOffForm } from "../profissionais/time-off-form";
import { SettingsForm } from "./settings-form";

export default async function ConfigPage() {
  const db = await getDb();
  const st = await getSettings(db);
  const autoHours = openingHoursSummary(await activeShifts(db));
  const holidays = await db
    .select()
    .from(s.timeOff)
    .where(and(isNull(s.timeOff.professionalId), gt(s.timeOff.endAt, new Date())))
    .orderBy(asc(s.timeOff.startAt));
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Configurações</h1>
      <div className="grid gap-3 md:grid-cols-3">
        <Status ok={provider() !== "test"} label={`WhatsApp${provider() === "evolution" ? " (Evolution API)" : provider() === "meta" ? " (API oficial)" : ""}`} hint="EVOLUTION_API_URL, EVOLUTION_API_KEY e EVOLUTION_INSTANCE" />
        <Status ok={aiConfigured()} label="Inteligência artificial" hint="ANTHROPIC_API_KEY" />
        <Status ok={Boolean(process.env.CRON_SECRET)} label="Lembretes automáticos" hint="CRON_SECRET + agendador a cada 15 min" />
      </div>
      <SettingsForm st={st} autoHours={autoHours} />
      <section id="feriados" className="card">
        <h2 className="mb-1 font-semibold">Feriados e dias fechados</h2>
        <p className="mb-3 text-sm text-stone-500">
          Fecha a agenda de todas as profissionais. No site, o dia aparece desabilitado com o motivo (ex.: &quot;Fechado - Natal&quot;),
          e a secretária do WhatsApp também não oferece horários. Informe as horas só para fechar parte do dia.
        </p>
        <ul className="mb-4 divide-y divide-stone-100 text-sm">
          {holidays.length === 0 && <li className="py-1.5 text-stone-400">Nenhum dia fechado daqui para frente.</li>}
          {holidays.map((h) => (
            <li key={h.id} className="flex flex-wrap items-center gap-x-2 py-1.5">
              <span className="font-medium">{h.reason || "Fechado"}</span>
              <span className="text-stone-600">{period(h.startAt, h.endAt)}</span>
              <form action={deleteTimeOffAction} className="ml-auto">
                <input type="hidden" name="id" value={h.id} />
                <button className="text-xs text-red-600 hover:underline">remover</button>
              </form>
            </li>
          ))}
        </ul>
        <TimeOffForm reasonPlaceholder="Natal, Carnaval, reforma…" />
      </section>
    </div>
  );
}

/** "quinta, 25/12 (dia todo)", "24/12 a 26/12" ou "31/12, das 14:00 às 24:00". */
function period(start: Date, end: Date) {
  const d1 = localDateStr(start);
  const endsMidnight = localMinutes(end) === 0;
  const lastDay = localDateStr(new Date(end.getTime() - (endsMidnight ? 1 : 0)));
  const wholeDays = localMinutes(start) === 0 && endsMidnight;
  if (wholeDays) return d1 === lastDay ? `${fmtDateLong(d1)} (dia todo)` : `${fmtDateLong(d1)} a ${fmtDateLong(lastDay)}`;
  if (d1 === lastDay) return `${fmtDateLong(d1)}, das ${fmtTime(start)} às ${endsMidnight ? "24:00" : fmtTime(end)}`;
  return `${fmtDateLong(d1)} ${fmtTime(start)} a ${fmtDateLong(lastDay)} ${fmtTime(end)}`;
}

function Status({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <div className="card">
      <div className="flex items-center gap-2 font-medium">
        <span className={`h-2.5 w-2.5 rounded-full ${ok ? "bg-emerald-500" : "bg-amber-400"}`} />
        {label}
      </div>
      <div className="mt-1 text-xs text-stone-500">{ok ? "Configurado" : `Modo de teste. Configure ${hint}.`}</div>
    </div>
  );
}
