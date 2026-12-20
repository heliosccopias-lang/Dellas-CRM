"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Prof = { id: number; name: string };
type Service = { id: number; name: string; durationMin: number; priceCents: number; priceFrom: boolean; description: string; category: string; professionals: Prof[] };
type Slot = { professionalId: number; professionalName: string; start: string; label: string };
type Business = {
  name: string; tagline: string; highlights: string[]; address: string; mapsUrl: string; whatsapp: string; whatsappUrl: string;
  instagram: string; instagramUrl: string; openingHours: string; maxDaysAhead: number;
};
type DayNote = { date: string; closed: boolean; partial: boolean; reason: string };
type Info = { business: Business; days: DayNote[]; services: Service[] };
type Step = 1 | 2 | 3;

const money = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MON = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const WD_LONG = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const STEPS = ["Serviço", "Dia e horário", "Seus dados"];
const MON_LONG = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const WD_FULL = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

/** "2026-12-27" -> "domingo, 27 de dezembro de 2026" */
function fmtFull(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${WD_FULL[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} de ${MON_LONG[m - 1]} de ${y}`;
}

/** "14:00" + 45 min -> "14:45" */
function plusMin(hhmm: string, min: number) {
  const [h, m] = hhmm.split(":").map(Number);
  const t = h * 60 + m + min;
  return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

const closedText = (n: DayNote) => (n.closed ? `Fechado${n.reason ? ` - ${n.reason}` : ""}` : `Horário reduzido${n.reason ? ` - ${n.reason}` : ""}`);

function nextDays(n: number) {
  // datas no fuso de Brasília
  const now = new Date(Date.now() - 3 * 3600_000);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i));
    return { iso: d.toISOString().slice(0, 10), wd: WD[d.getUTCDay()], day: d.getUTCDate(), mon: MON[d.getUTCMonth()] };
  });
}

function fmtDay(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${WD_LONG[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}

/**
 * Agendamento em 3 telas. Cada passo ocupa a tela sozinho e abre no topo,
 * para ninguém precisar rolar até achar o próximo passo no celular.
 * O botão "voltar" do celular volta um passo.
 */
export function BookingWizard() {
  const [info, setInfo] = useState<Info | null>(null);
  const [step, setStepState] = useState<Step>(1);
  const [service, setService] = useState<Service | null>(null);
  const [prof, setProf] = useState<number | "">("");
  const [date, setDate] = useState<string>("");
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [allDays, setAllDays] = useState(false);
  const [done, setDone] = useState<{ start: string; end: string; service: string; professional: string } | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/public/services").then((r) => r.json()).then(setInfo);
  }, []);

  // hoje + os próximos dias, até o limite de Configurações (no máximo 20)
  const days = useMemo(() => nextDays(Math.min((info?.business.maxDaysAhead ?? 14) + 1, 20)), [info]);
  // dias fechados (feriado, folga do salão ou ninguém trabalha) e com horário reduzido
  const notes = useMemo(() => new Map((info?.days ?? []).map((d) => [d.date, d])), [info]);
  const isClosed = (iso: string) => notes.get(iso)?.closed ?? false;

  // Troca de passo: grava no histórico (para o "voltar" do celular) e sobe a tela.
  // O Next.js usa o state do histórico para ele, então a pilha de passos fica aqui.
  const stack = useRef<Step[]>([1]);
  const jump = useRef(1);
  const show = useCallback((s: Step) => {
    setStepState(s);
    setError("");
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }));
  }, []);
  const goTo = useCallback(
    (s: Step) => {
      stack.current.push(s);
      window.history.pushState(window.history.state, "");
      show(s);
    },
    [show],
  );
  /** Volta k passos (o mesmo que apertar "voltar" k vezes). */
  const back = useCallback((k = 1) => {
    if (stack.current.length <= 1) return;
    jump.current = Math.min(k, stack.current.length - 1);
    window.history.go(-jump.current);
  }, []);

  useEffect(() => {
    const onPop = () => {
      const k = jump.current;
      jump.current = 1;
      if (stack.current.length <= 1) return;
      stack.current.splice(-k, k);
      show(stack.current[stack.current.length - 1] ?? 1);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [show]);

  useEffect(() => {
    if (!service || !date) return;
    setSlots(null);
    setSlot(null);
    const q = new URLSearchParams({ serviceId: String(service.id), date, ...(prof ? { professionalId: String(prof) } : {}) });
    fetch(`/api/public/slots?${q}`)
      .then((r) => r.json())
      .then((j) => (j.error ? (setError(j.error), setSlots([])) : setSlots(j.slots)));
  }, [service, date, prof, reload]);

  async function book() {
    if (!service || !slot) return;
    setBusy(true);
    setError("");
    const r = await fetch("/api/public/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId: service.id, professionalId: slot.professionalId, start: slot.start, name, phone, message: message.trim() || undefined }),
    });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) {
      if (r.status === 409) {
        // horário foi ocupado: volta para escolher outro, com a lista atualizada
        setReload((n) => n + 1);
        back();
        setTimeout(() => setError(j.error ?? "Esse horário acabou de ser ocupado. Escolha outro."), 50);
        return;
      }
      setError(j.error ?? "Não foi possível agendar.");
      return;
    }
    setDone(j.appointment);
    requestAnimationFrame(() => window.scrollTo({ top: 0 }));
  }

  if (!info) return <p className="text-center text-stone-400">Carregando…</p>;

  if (done)
    return (
      <div className="card space-y-3">
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="mx-auto mb-2 h-16 w-16 rounded-full" />
          <div className="mb-1 text-4xl text-emerald-600">✓</div>
          <h1 className="text-xl font-semibold text-brand-700">Horário marcado!</h1>
        </div>
        <Summary
          service={done.service}
          professional={done.professional}
          date={done.start}
          start={done.start.slice(11, 16)}
          end={done.end.slice(11, 16)}
          b={info.business}
        />
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <div className="font-medium">Próximo passo</div>
          Você receberá a confirmação no WhatsApp em instantes. Perto do dia, mandamos um lembrete por lá também.
        </div>
        {info.business.whatsappUrl && (
          <p className="text-center text-sm text-stone-500">
            Precisa remarcar ou cancelar?{" "}
            <a href={info.business.whatsappUrl} target="_blank" rel="noreferrer" className="text-brand-700 underline">Fale com a gente no WhatsApp</a>
          </p>
        )}
      </div>
    );

  return (
    <div ref={top} className="space-y-4">
      <header className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt={`Logo ${info.business.name}`} className={`mx-auto mb-2 rounded-full ${step === 1 ? "h-24 w-24" : "h-12 w-12"}`} />
        <h1 className="text-2xl font-semibold text-brand-700">{info.business.name}</h1>
        {info.business.tagline && <p className="text-sm font-medium text-stone-700">{info.business.tagline}</p>}
        {step === 1 && info.business.highlights.length > 0 && (
          <p className="mt-1.5 flex flex-wrap justify-center gap-1">
            {info.business.highlights.map((h) => (
              <span key={h} className="rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-700">{h}</span>
            ))}
          </p>
        )}
        {step === 1 && <Contacts b={info.business} />}
        <p className="mt-2 text-sm text-stone-500">Agende seu horário em poucos toques</p>
      </header>

      {/* progresso */}
      <ol className="flex items-center gap-1.5 text-xs">
        {STEPS.map((label, i) => {
          const n = (i + 1) as Step;
          const can = n < step;
          return (
            <li key={label} className="flex flex-1 flex-col gap-1">
              <span className={`h-1.5 rounded-full ${n <= step ? "bg-brand-600" : "bg-stone-200"}`} />
              <button
                type="button"
                disabled={!can}
                onClick={() => can && back(step - n)}
                className={`text-left ${n === step ? "font-semibold text-brand-700" : can ? "text-stone-600 underline-offset-2 hover:underline" : "text-stone-400"}`}
              >
                {n}. {label}
              </button>
            </li>
          );
        })}
      </ol>

      {step > 1 && (
        <div className="flex items-center gap-2">
          <button type="button" className="btn-ghost" onClick={() => back()}>← Voltar</button>
          <div className="min-w-0 flex-1 truncate text-right text-sm text-stone-600">
            {service?.name}
            {step === 3 && date && ` · ${fmtDay(date)}`}
          </div>
        </div>
      )}

      {step === 1 && (
        <section className="card">
          <h2 className="mb-3 font-semibold">Qual serviço você quer?</h2>
          <div className="space-y-4">
            {groupByCategory(info.services, info.business.highlights).map((g) => (
            <div key={g.title || "outros"} className="space-y-2">
            {g.title && <h3 className="text-xs font-semibold uppercase tracking-wide text-brand-700">{g.title}</h3>}
            {g.list.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  if (service?.id !== s.id) {
                    setService(s);
                    setProf("");
                    setSlot(null);
                  }
                  if (!date) setDate(days.find((d) => !isClosed(d.iso))?.iso ?? days[0]?.iso ?? "");
                  goTo(2);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-left ${service?.id === s.id ? "border-brand-500 bg-brand-50" : "border-stone-200 hover:bg-stone-50"}`}
              >
                <span>
                  <span className="font-medium">{s.name}</span>
                  <span className="block text-xs text-stone-500">{s.durationMin} min{s.description && ` · ${s.description}`}</span>
                </span>
                <span className="shrink-0 text-right text-sm">
                  {s.priceFrom && <span className="block text-xs text-stone-500">a partir de</span>}
                  {money(s.priceCents)}
                </span>
              </button>
            ))}
            </div>
            ))}
          </div>
        </section>
      )}

      {step === 2 && service && (
        <section className="card">
          <h2 className="mb-3 font-semibold">Escolha o dia e o horário</h2>
          {service.professionals.length > 1 && (
            <select className="input mb-3" value={prof} onChange={(e) => setProf(e.target.value ? Number(e.target.value) : "")}>
              <option value="">Qualquer profissional</option>
              {service.professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          )}
          {/* 10 dias à vista, 5 por linha, sem rolar para o lado */}
          <div className="grid grid-cols-5 gap-1.5">
            {days.slice(0, allDays ? days.length : 10).map((d) => {
              const n = notes.get(d.iso);
              const closed = n?.closed ?? false;
              return (
                <button
                  key={d.iso}
                  disabled={closed}
                  title={n ? closedText(n) : undefined}
                  aria-label={`${d.wd} ${d.day} ${d.mon}${n ? `, ${closedText(n)}` : ""}`}
                  onClick={() => { setDate(d.iso); setError(""); }}
                  className={`flex flex-col items-center rounded-lg border py-1.5 ${
                    closed
                      ? "cursor-not-allowed border-stone-100 bg-stone-100 text-stone-400"
                      : date === d.iso
                        ? "border-brand-500 bg-brand-600 text-white"
                        : "border-stone-200 hover:bg-stone-50"
                  }`}
                >
                  <span className="text-xs">{d.wd}</span>
                  <span className={`text-lg font-semibold leading-tight ${closed ? "line-through" : ""}`}>{d.day}</span>
                  <span className="text-[10px] opacity-70">{closed ? "fechado" : d.mon}{n?.partial && " •"}</span>
                </button>
              );
            })}
          </div>
          {/* avisos dos dias à vista: "25/dez · Fechado - Natal" */}
          {(() => {
            const shown = days.slice(0, allDays ? days.length : 10).filter((d) => notes.get(d.iso)?.reason || notes.get(d.iso)?.partial);
            return shown.length > 0 && (
              <ul className="mt-2 space-y-0.5 text-xs text-stone-500">
                {shown.map((d) => (
                  <li key={d.iso}>
                    <span className="font-medium text-stone-600">{d.day}/{d.mon}</span> · {closedText(notes.get(d.iso)!)}
                  </li>
                ))}
              </ul>
            );
          })()}
          {days.length > 10 && (
            <button type="button" onClick={() => setAllDays((v) => !v)} className="mt-2 text-sm text-brand-700 underline-offset-2 hover:underline">
              {allDays ? "Ver menos dias" : "Ver mais dias →"}
            </button>
          )}

          <div className="mt-3 min-h-24">
            {!date && <p className="text-sm text-stone-500">Toque num dia para ver os horários livres.</p>}
            {date && slots === null && <p className="text-sm text-stone-400">Buscando horários…</p>}
            {date && notes.get(date)?.partial && slots && slots.length > 0 && (
              <p className="mb-2 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800">{closedText(notes.get(date)!)} neste dia.</p>
            )}
            {date && slots?.length === 0 && !error && (
              <p className="text-sm text-stone-500">
                {isClosed(date) ? `${closedText(notes.get(date)!)}. Escolha outro dia.` : "Sem horários livres neste dia. Tente outro dia."}
              </p>
            )}
            {date && slots && slots.length > 0 && (
              <TimeChips
                slots={slots}
                byProfessional={!prof && service.professionals.length > 1}
                onPick={(s) => {
                  setSlot(s);
                  goTo(3);
                }}
              />
            )}
          </div>
        </section>
      )}

      {step === 3 && service && slot && (
        <section className="card space-y-3">
          <h2 className="font-semibold">Seus dados</h2>
          <Summary
            service={service.name}
            professional={slot.professionalName}
            date={date}
            start={slot.label}
            end={plusMin(slot.label, service.durationMin)}
            price={`${service.priceFrom ? "a partir de " : ""}${money(service.priceCents)}`}
            b={info.business}
          />
          <input className="input" placeholder="Seu nome" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="input" placeholder="WhatsApp com DDD" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <div>
            <label className="label" htmlFor="msg">Mensagem para {slot.professionalName.split(" ")[0]} (opcional)</label>
            <textarea
              id="msg"
              className="input min-h-20 resize-y"
              maxLength={500}
              placeholder={`Algo que ${slot.professionalName.split(" ")[0]} precisa saber antes do atendimento`}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <p className="mt-1 text-xs text-stone-500">Só {slot.professionalName.split(" ")[0]} vê esta mensagem.</p>
          </div>
          <button className="btn w-full py-3" disabled={busy || name.trim().length < 2 || phone.replace(/\D/g, "").length < 10} onClick={book}>
            {busy ? "Agendando…" : `Confirmar ${slot.label} com ${slot.professionalName}`}
          </button>
        </section>
      )}

      {error && <p className="text-center text-sm text-red-600">{error}</p>}
    </div>
  );
}

/** Horários em botões, 4 por linha, separados por período (e por profissional quando é "qualquer"). */
function TimeChips({ slots, byProfessional, onPick }: { slots: Slot[]; byProfessional: boolean; onPick: (s: Slot) => void }) {
  const groups = byProfessional
    ? [...new Map(slots.map((s) => [s.professionalId, s.professionalName])).entries()].map(([id, name]) => ({
        title: name,
        list: slots.filter((s) => s.professionalId === id),
      }))
    : [{ title: "", list: slots }];
  const periods = (list: Slot[]) =>
    [
      { name: "Manhã", list: list.filter((s) => s.label < "12:00") },
      { name: "Tarde", list: list.filter((s) => s.label >= "12:00" && s.label < "18:00") },
      { name: "Noite", list: list.filter((s) => s.label >= "18:00") },
    ].filter((p) => p.list.length);

  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div key={g.title || "todos"}>
          {g.title && <h3 className="mb-1.5 text-sm font-semibold text-stone-700">{g.title}</h3>}
          <div className="space-y-2.5">
            {periods(g.list).map((p) => (
              <div key={p.name}>
                <div className="mb-1 text-xs font-medium text-brand-700">{p.name}</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {p.list.map((s) => (
                    <button
                      key={`${s.professionalId}-${s.start}`}
                      type="button"
                      onClick={() => onPick(s)}
                      className="rounded-md border border-emerald-200 bg-emerald-50 py-2 text-sm font-medium tabular-nums text-emerald-800 hover:bg-emerald-100 active:bg-brand-600 active:text-white"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Resumo do agendamento: data com ano, início e fim, profissional e endereço. */
function Summary({ service, professional, date, start, end, price, b }: {
  service: string; professional: string; date: string; start: string; end: string; price?: string; b: Business;
}) {
  return (
    <dl className="space-y-1.5 rounded-lg bg-brand-50 p-3 text-sm">
      <Row k="Serviço" v={service} />
      <Row k="Profissional" v={professional} />
      <Row k="Data" v={<span className="first-letter:uppercase">{fmtFull(date)}</span>} />
      <Row k="Horário" v={`${start} às ${end}`} />
      {price && <Row k="Valor" v={price} />}
      {b.address && (
        <Row
          k="Endereço"
          v={b.mapsUrl ? <a href={b.mapsUrl} target="_blank" rel="noreferrer" className="text-brand-700 underline">{b.address}</a> : b.address}
        />
      )}
    </dl>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <dt className="w-24 shrink-0 text-stone-500">{k}</dt>
      <dd className="min-w-0 flex-1 font-medium">{v}</dd>
    </div>
  );
}

/** Endereço com mapa, WhatsApp, Instagram e horário de funcionamento (editáveis em Configurações). */
function Contacts({ b }: { b: Business }) {
  const items = [
    b.address && { icon: "📍", text: b.address, href: b.mapsUrl, label: "Ver no mapa" },
    b.openingHours && { icon: "🕘", text: b.openingHours },
    b.whatsapp && { icon: "💬", text: b.whatsapp, href: b.whatsappUrl, label: "WhatsApp" },
    b.instagram && { icon: "📷", text: b.instagram, href: b.instagramUrl, label: "Instagram" },
  ].filter(Boolean) as { icon: string; text: string; href?: string; label?: string }[];
  if (!items.length) return null;
  return (
    <ul className="mt-3 space-y-1 rounded-lg border border-stone-200 bg-white p-3 text-left text-sm text-stone-700">
      {items.map((it) => (
        <li key={it.icon} className="flex gap-2">
          <span aria-hidden>{it.icon}</span>
          {it.href ? (
            <a href={it.href} target="_blank" rel="noreferrer" className="min-w-0 hover:text-brand-700">
              {it.text} <span className="whitespace-nowrap text-xs text-brand-700 underline">{it.label} ↗</span>
            </a>
          ) : (
            <span className="min-w-0">{it.text}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Agrupa os serviços por categoria, na ordem das especialidades; sem categoria vai para "Outros". */
function groupByCategory(services: Service[], order: string[]) {
  const cats = [...new Set(services.map((s) => s.category.trim()))];
  if (cats.length === 1 && !cats[0]) return [{ title: "", list: services }];
  const rank = (c: string) => (c ? (order.indexOf(c) >= 0 ? order.indexOf(c) : order.length) : order.length + 1);
  return cats
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((c) => ({ title: c || "Outros", list: services.filter((s) => s.category.trim() === c) }));
}
