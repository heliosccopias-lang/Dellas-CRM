"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActionForm } from "@/components/action-form";
import type { AgendaAppt, AgendaHours, AgendaOff, AgendaProf } from "@/lib/agenda";
import {
  blockTimeAction,
  createAppointmentAction,
  deleteTimeOffAction,
  rescheduleAppointmentAction,
  setAppointmentStatusAction,
} from "./actions";
import { STATUS, SOURCE, BLOCK_COLORS } from "./status";

const ROW_H = 22; // px por intervalo
const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const money = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

type Selection =
  | { kind: "new"; professionalId: number; startMin: number }
  | { kind: "appt"; id: number }
  | { kind: "off"; id: number; professionalId: number | null; startMin: number }
  | null;

export function AgendaGrid({
  date,
  weekday,
  step,
  nowMin,
  profs,
  hours,
  offs,
  appts,
  services,
}: {
  date: string;
  weekday: number;
  step: number;
  /** minutos de agora se a data for hoje, senão null */
  nowMin: number | null;
  profs: AgendaProf[];
  hours: AgendaHours[];
  offs: AgendaOff[];
  appts: AgendaAppt[];
  services: { id: number; name: string; durationMin: number; priceCents: number }[];
}) {
  const [sel, setSel] = useState<Selection>(null);
  const [hover, setHover] = useState<{ profId: number; min: number } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const dayHours = hours.filter((h) => h.weekday === weekday);

  // Faixa de horas exibida: do primeiro expediente/atendimento ao último, em horas cheias.
  const [from, to] = useMemo(() => {
    const starts = [...dayHours.map((h) => h.startMin), ...appts.map((a) => a.startMin)];
    const ends = [...dayHours.map((h) => h.endMin), ...appts.map((a) => a.endMin)];
    if (!starts.length) return [8 * 60, 19 * 60];
    return [Math.floor(Math.min(...starts) / 60) * 60, Math.min(24 * 60, Math.ceil(Math.max(...ends) / 60) * 60)];
  }, [dayHours, appts]);

  const rows = Math.max(1, Math.ceil((to - from) / step));
  const height = rows * ROW_H;
  const y = (min: number) => ((Math.max(from, Math.min(to, min)) - from) / step) * ROW_H;

  const selectedAppt = sel?.kind === "appt" ? appts.find((a) => a.id === sel.id) : undefined;
  const selectedOff = sel?.kind === "off" ? offs.find((o) => o.id === sel.id) : undefined;

  // Abre a grade perto de agora (hoje) ou do primeiro atendimento do dia.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const target = nowMin ?? Math.min(...appts.filter((a) => a.status !== "cancelled").map((a) => a.startMin), to);
    el.scrollTop = Math.max(0, y(target - 60));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  // Fecha com Esc
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSel(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!profs.length) {
    return (
      <p className="card text-sm text-stone-500">
        Nenhuma profissional selecionada. Cadastre em <Link className="text-brand-700 underline" href="/admin/profissionais">Profissionais</Link>.
      </p>
    );
  }

  const minFromEvent = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const idx = Math.floor((e.clientY - rect.top) / ROW_H);
    return Math.min(to - step, from + Math.max(0, idx) * step);
  };

  return (
    <>
      <div className="card overflow-hidden p-0">
        <div ref={scroller} className="max-h-[75vh] overflow-auto">
          <div className="flex min-w-fit">
            {/* coluna de horas */}
            <div className="sticky left-0 z-20 w-14 shrink-0 border-r border-stone-200 bg-white">
              <div className="sticky top-0 z-10 h-10 border-b border-stone-200 bg-white" />
              <div className="relative" style={{ height }}>
                {Array.from({ length: rows }, (_, i) => from + i * step)
                  .filter((m) => m % 60 === 0 || m % 30 === 0)
                  .map((m) => (
                    <div
                      key={m}
                      className={`absolute right-1.5 -translate-y-1/2 tabular-nums ${m % 60 === 0 ? "text-xs font-medium text-stone-600" : "text-[10px] text-stone-400"}`}
                      style={{ top: y(m) }}
                    >
                      {m === from ? "" : hhmm(m)}
                    </div>
                  ))}
              </div>
            </div>

            {profs.map((p) => {
              const shifts = dayHours.filter((h) => h.professionalId === p.id);
              const pOffs = offs.filter((o) => o.professionalId === p.id || o.professionalId === null);
              const pAppts = appts.filter((a) => a.professionalId === p.id);
              const lanes = layoutLanes(pAppts);
              const active = pAppts.filter((a) => a.status !== "cancelled");
              return (
                <div key={p.id} className="min-w-44 flex-1 border-r border-stone-200 last:border-r-0">
                  <div className="sticky top-0 z-10 flex h-10 items-center justify-between gap-2 border-b border-stone-200 bg-white px-2">
                    <span className="truncate text-sm font-semibold">{p.name}</span>
                    <span className="flex shrink-0 items-center gap-1.5 text-xs text-stone-400">
                      {active.length ? `${active.length} at.` : shifts.length ? "livre" : "folga"}
                      <Link
                        href={`/admin/imprimir?d=${date}&p=${p.id}&g=prof`}
                        className="rounded px-1 hover:bg-stone-100"
                        title={`Imprimir a agenda de ${p.name}`}
                      >
                        🖨
                      </Link>
                    </span>
                  </div>
                  <div
                    className="relative cursor-pointer bg-stone-100"
                    style={{
                      height,
                      backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${ROW_H - 1}px, rgb(0 0 0 / 0.05) ${ROW_H - 1}px, rgb(0 0 0 / 0.05) ${ROW_H}px)`,
                    }}
                    onMouseMove={(e) => setHover({ profId: p.id, min: minFromEvent(e) })}
                    onMouseLeave={() => setHover(null)}
                    onClick={(e) => setSel({ kind: "new", professionalId: p.id, startMin: minFromEvent(e) })}
                  >
                    {/* expediente em branco, fora dele fica cinza */}
                    {shifts.map((h, i) => (
                      <div
                        key={i}
                        className="pointer-events-none absolute inset-x-0 bg-white"
                        style={{
                          top: y(h.startMin),
                          height: y(h.endMin) - y(h.startMin),
                          backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${ROW_H - 1}px, rgb(0 0 0 / 0.05) ${ROW_H - 1}px, rgb(0 0 0 / 0.05) ${ROW_H}px)`,
                          backgroundPositionY: `${-(y(h.startMin) % ROW_H)}px`,
                        }}
                      />
                    ))}

                    {hover?.profId === p.id && (
                      <div
                        className="pointer-events-none absolute inset-x-1 rounded border border-dashed border-brand-500 bg-brand-50/70 px-1.5 text-[11px] leading-[20px] text-brand-700"
                        style={{ top: y(hover.min), height: ROW_H }}
                      >
                        + {hhmm(hover.min)}
                      </div>
                    )}

                    {pOffs.map((o) => (
                      <button
                        key={`${o.id}-${o.date}`}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSel({ kind: "off", id: o.id, professionalId: o.professionalId, startMin: o.startMin });
                        }}
                        className="absolute inset-x-0.5 z-[1] overflow-hidden rounded border border-stone-300 px-1.5 text-left text-[11px] text-stone-600"
                        style={{
                          top: y(o.startMin),
                          height: Math.max(ROW_H, y(o.endMin) - y(o.startMin)),
                          backgroundImage: "repeating-linear-gradient(45deg, #e7e5e4 0, #e7e5e4 6px, #f5f5f4 6px, #f5f5f4 12px)",
                        }}
                        title={o.reason || "Bloqueado"}
                      >
                        🔒 {o.reason || "Bloqueado"}
                        {o.professionalId === null && " (salão)"}
                      </button>
                    ))}

                    {pAppts.map((a) => {
                      const { lane, of } = lanes.get(a.id)!;
                      const h = Math.max(ROW_H, y(a.endMin) - y(a.startMin));
                      const c = BLOCK_COLORS[a.status];
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSel({ kind: "appt", id: a.id });
                          }}
                          className={`absolute z-[2] overflow-hidden rounded-md border-l-4 px-1.5 py-0.5 text-left text-xs shadow-sm transition hover:shadow-md ${c}`}
                          style={{
                            top: y(a.startMin) + 1,
                            height: h - 2,
                            left: `calc(${(lane / of) * 100}% + 2px)`,
                            width: `calc(${100 / of}% - 4px)`,
                          }}
                          title={`${hhmm(a.startMin)}–${hhmm(a.endMin)} ${a.serviceName} · ${a.customerName || a.customerPhone}`}
                        >
                          <div className="truncate font-semibold">
                            {hhmm(a.startMin)} {a.customerName || a.customerPhone}
                            {a.status === "confirmed" && " ✓"}
                            {a.professionalNote && " 💬"}
                          </div>
                          {h > 30 && <div className="truncate opacity-80">{a.serviceName}</div>}
                          {h > 48 && (
                            <div className="truncate opacity-70">
                              {STATUS[a.status][0]}
                              {a.noShows > 0 && ` · ⚠ ${a.noShows} falta${a.noShows > 1 ? "s" : ""}`}
                            </div>
                          )}
                        </button>
                      );
                    })}

                    {nowMin !== null && nowMin >= from && nowMin <= to && (
                      <div className="pointer-events-none absolute inset-x-0 z-[3] border-t-2 border-red-500" style={{ top: y(nowMin) }}>
                        <span className="absolute -left-1 -top-[5px] h-2 w-2 rounded-full bg-red-500" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="text-xs text-stone-500">
        Clique num espaço vazio para agendar ou bloquear. Clique num atendimento para mudar o status, remarcar ou chamar no WhatsApp. Cinza = fora do expediente.
      </p>

      {sel && (
        <Modal onClose={() => setSel(null)}>
          {sel.kind === "new" && (
            <NewPanel
              key={`${sel.professionalId}-${sel.startMin}`}
              date={date}
              startMin={sel.startMin}
              professionalId={sel.professionalId}
              profs={profs}
              services={services}
              onDone={() => setSel(null)}
            />
          )}
          {sel.kind === "appt" &&
            (selectedAppt ? (
              <ApptPanel key={selectedAppt.id} a={selectedAppt} date={date} profs={profs} onDone={() => setSel(null)} />
            ) : (
              <p className="text-sm text-stone-500">Este agendamento saiu deste dia.</p>
            ))}
          {sel.kind === "off" &&
            (selectedOff ? <OffPanel o={selectedOff} profs={profs} onDone={() => setSel(null)} /> : <p className="text-sm text-stone-500">Bloqueio removido.</p>)}
        </Modal>
      )}
    </>
  );
}

/** Coloca lado a lado os atendimentos que se sobrepõem na mesma coluna. */
function layoutLanes(list: AgendaAppt[]) {
  const sorted = [...list].sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);
  const out = new Map<number, { lane: number; of: number }>();
  let group: { a: AgendaAppt; lane: number }[] = [];
  let groupEnd = -1;
  const flush = () => {
    const of = Math.max(1, ...group.map((g) => g.lane + 1));
    for (const g of group) out.set(g.a.id, { lane: g.lane, of });
    group = [];
  };
  for (const a of sorted) {
    if (a.startMin >= groupEnd) {
      flush();
      groupEnd = -1;
    }
    const busy = new Set(group.filter((g) => g.a.endMin > a.startMin).map((g) => g.lane));
    let lane = 0;
    while (busy.has(lane)) lane++;
    group.push({ a, lane });
    groupEnd = Math.max(groupEnd, a.endMin);
  }
  flush();
  return out;
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={onClose} className="absolute right-3 top-3 rounded-md px-2 text-xl leading-none text-stone-400 hover:bg-stone-100" aria-label="Fechar">
          ×
        </button>
        {children}
      </div>
    </div>
  );
}

function NewPanel({
  date,
  startMin,
  professionalId,
  profs,
  services,
  onDone,
}: {
  date: string;
  startMin: number;
  professionalId: number;
  profs: AgendaProf[];
  services: { id: number; name: string; durationMin: number; priceCents: number }[];
  onDone: () => void;
}) {
  const [tab, setTab] = useState<"book" | "block">("book");
  const [profId, setProfId] = useState(professionalId);
  const prof = profs.find((p) => p.id === profId);
  const offered = services.filter((s) => prof?.serviceIds.includes(s.id));
  const list = offered.length ? offered : services;
  const [serviceId, setServiceId] = useState(list[0]?.id ?? 0);
  const svc = services.find((s) => s.id === serviceId);
  const [time, setTime] = useState(hhmm(startMin));

  return (
    <div>
      <h3 className="pr-8 text-lg font-semibold">
        {hhmm(startMin)} · {prof?.name}
      </h3>
      <div className="mb-4 mt-3 flex gap-1 rounded-lg bg-stone-100 p-1 text-sm">
        {(
          [
            ["book", "Agendar cliente"],
            ["block", "Bloquear horário"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`flex-1 rounded-md px-3 py-1.5 ${tab === k ? "bg-white font-medium shadow-sm" : "text-stone-500"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "book" ? (
        <ActionForm
          submit="Agendar"
          action={async (st, f) => {
            const r = await createAppointmentAction(st, f);
            if (r?.ok) onDone();
            return r;
          }}
        >
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="professionalId" value={profId} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">Cliente</label>
              <input name="name" className="input" placeholder="Nome" autoFocus />
            </div>
            <div className="sm:col-span-2">
              <label className="label">WhatsApp</label>
              <input name="phone" className="input" placeholder="(51) 99999-9999" required inputMode="tel" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Serviço</label>
              <select name="serviceId" className="input" value={serviceId} onChange={(e) => setServiceId(Number(e.target.value))} required>
                {list.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {s.durationMin} min · {money(s.priceCents)}
                  </option>
                ))}
              </select>
              {!offered.length && <p className="mt-1 text-xs text-amber-700">{prof?.name} não tem serviços ligados. Ligue em Profissionais.</p>}
            </div>
            <div>
              <label className="label">Profissional</label>
              <select className="input" value={profId} onChange={(e) => setProfId(Number(e.target.value))}>
                {profs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Horário</label>
              <input type="time" name="time" step={300} className="input" value={time} onChange={(e) => setTime(e.target.value)} required />
              {svc && time && <p className="mt-1 text-xs text-stone-500">até {hhmm(toMin(time) + svc.durationMin)}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="label">Observação</label>
              <input name="notes" className="input" />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" name="notify" defaultChecked /> Avisar o cliente pelo WhatsApp
            </label>
          </div>
        </ActionForm>
      ) : (
        <ActionForm
          submit="Bloquear"
          action={async (st, f) => {
            const r = await blockTimeAction(st, f);
            if (r?.ok) onDone();
            return r;
          }}
        >
          <input type="hidden" name="date" value={date} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">Para quem</label>
              <select name="professionalId" className="input" defaultValue={profId}>
                {profs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
                <option value="">Salão todo</option>
              </select>
            </div>
            <div>
              <label className="label">De</label>
              <input type="time" name="startTime" step={300} className="input" defaultValue={hhmm(startMin)} required />
            </div>
            <div>
              <label className="label">Até</label>
              <input type="time" name="endTime" step={300} className="input" defaultValue={hhmm(Math.min(24 * 60 - 1, startMin + 60))} required />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Motivo</label>
              <input name="reason" className="input" placeholder="Almoço, médico, curso…" />
            </div>
          </div>
        </ActionForm>
      )}
    </div>
  );
}

function ApptPanel({ a, date, profs, onDone }: { a: AgendaAppt; date: string; profs: AgendaProf[]; onDone: () => void }) {
  const [moving, setMoving] = useState(false);
  const open = a.status === "booked" || a.status === "confirmed";
  return (
    <div>
      <div className="flex items-start gap-2 pr-8">
        <div>
          <h3 className="text-lg font-semibold">
            {hhmm(a.startMin)}–{hhmm(a.endMin)} · {a.serviceName}
          </h3>
          <p className="text-sm text-stone-500">
            {profs.find((p) => p.id === a.professionalId)?.name} · {SOURCE[a.source] ?? a.source} · {money(a.priceCents)}
          </p>
        </div>
      </div>
      <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs ${STATUS[a.status][1]}`}>{STATUS[a.status][0]}</span>

      <div className="mt-4 rounded-lg border border-stone-200 p-3">
        <Link href={`/admin/clientes/${a.customerId}`} className="font-medium text-brand-700 hover:underline">
          {a.customerName || "Cliente sem nome"}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-stone-600">
          <span>{fmtPhone(a.customerPhone)}</span>
          <a href={`https://wa.me/${a.customerPhone}`} target="_blank" rel="noreferrer" className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800 hover:bg-emerald-100">
            Abrir WhatsApp ↗
          </a>
        </div>
        {a.noShows > 0 && <p className="mt-1 text-xs text-red-700">⚠ Já faltou {a.noShows} vez{a.noShows > 1 ? "es" : ""}.</p>}
        {a.notes && <p className="mt-1 text-sm text-stone-600">Obs.: {a.notes}</p>}
      </div>
      {a.professionalNote && (
        <div className="mt-3 rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm">
          <div className="mb-0.5 text-xs font-medium text-brand-700">
            💬 Mensagem do cliente para {profs.find((p) => p.id === a.professionalId)?.name}
          </div>
          <p className="whitespace-pre-line">{a.professionalNote}</p>
        </div>
      )}

      <div className="mt-4">
        <div className="label">Mudar status</div>
        <div className="flex flex-wrap gap-2">
          {(["confirmed", "done", "no_show", "cancelled"] as const)
            .filter((st) => st !== a.status && (st !== "cancelled" || open))
            .map((st) => (
              <form key={st} action={setAppointmentStatusAction}>
                <input type="hidden" name="id" value={a.id} />
                <input type="hidden" name="status" value={st} />
                <button
                  className={`rounded-lg border px-3 py-1.5 text-sm hover:opacity-80 ${st === "cancelled" ? "border-stone-300 bg-white text-stone-700" : `border-transparent ${STATUS[st][1]}`}`}
                  onClick={(e) => {
                    if (st === "cancelled" && !confirm("Cancelar este agendamento?")) e.preventDefault();
                  }}
                >
                  {st === "cancelled" ? "Cancelar agendamento" : `Marcar ${STATUS[st][0].toLowerCase()}`}
                </button>
              </form>
            ))}
        </div>
      </div>

      {open && (
        <div className="mt-4 border-t border-stone-100 pt-4">
          {!moving ? (
            <button type="button" className="btn-ghost" onClick={() => setMoving(true)}>
              Remarcar…
            </button>
          ) : (
            <ActionForm
              submit="Remarcar"
              action={async (st, f) => {
                const r = await rescheduleAppointmentAction(st, f);
                if (r?.ok) onDone();
                return r;
              }}
            >
              <input type="hidden" name="id" value={a.id} />
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label">Data</label>
                  <input type="date" name="date" className="input" defaultValue={date} required />
                </div>
                <div>
                  <label className="label">Horário</label>
                  <input type="time" name="time" step={300} className="input" defaultValue={hhmm(a.startMin)} required />
                </div>
                <div>
                  <label className="label">Profissional</label>
                  <select name="professionalId" className="input" defaultValue={a.professionalId}>
                    {profs
                      .filter((p) => p.serviceIds.includes(a.serviceId) || p.id === a.professionalId)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                </div>
                <label className="flex items-center gap-2 text-sm sm:col-span-3">
                  <input type="checkbox" name="notify" defaultChecked /> Avisar o cliente pelo WhatsApp
                </label>
              </div>
            </ActionForm>
          )}
        </div>
      )}
    </div>
  );
}

function OffPanel({ o, profs, onDone }: { o: AgendaOff; profs: AgendaProf[]; onDone: () => void }) {
  return (
    <div>
      <h3 className="pr-8 text-lg font-semibold">🔒 {o.reason || "Horário bloqueado"}</h3>
      <p className="text-sm text-stone-500">
        {o.professionalId === null ? "Salão todo" : profs.find((p) => p.id === o.professionalId)?.name} ·{" "}
        {o.startMin === 0 && o.endMin === 24 * 60 ? "dia inteiro" : `${hhmm(o.startMin)}–${hhmm(o.endMin)}`}
      </p>
      <form action={deleteTimeOffAction} onSubmit={() => setTimeout(onDone, 50)} className="mt-4">
        <input type="hidden" name="id" value={o.id} />
        <button className="btn-ghost text-red-700">Remover bloqueio</button>
      </form>
    </div>
  );
}

function fmtPhone(p: string) {
  const d = p.startsWith("55") ? p.slice(2) : p;
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return p;
}
