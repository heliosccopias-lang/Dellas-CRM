"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Prof = { id: number; name: string };
type Service = { id: number; name: string; durationMin: number; priceCents: number; priceFrom: boolean; description: string; professionals: Prof[] };
type Slot = { professionalId: number; professionalName: string; start: string; label: string };
type Info = { business: { name: string; address: string; maxDaysAhead: number }; services: Service[] };
type Step = 1 | 2 | 3;

const money = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MON = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const WD_LONG = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const STEPS = ["Serviço", "Dia e horário", "Seus dados"];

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
  const [done, setDone] = useState<{ when: string; service: string; professional: string } | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/public/services").then((r) => r.json()).then(setInfo);
  }, []);

  // hoje + os próximos dias, até o limite de Configurações (no máximo 20)
  const days = useMemo(() => nextDays(Math.min((info?.business.maxDaysAhead ?? 14) + 1, 20)), [info]);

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
      <div className="card text-center">
        <div className="mb-2 text-4xl">✓</div>
        <h1 className="text-xl font-semibold text-brand-700">Horário marcado!</h1>
        <p className="mt-2">{done.service} com {done.professional}</p>
        <p className="font-medium">{done.when}</p>
        <p className="mt-3 text-sm text-stone-500">Você vai receber a confirmação e um lembrete no WhatsApp.</p>
        {info.business.address && <p className="mt-1 text-sm text-stone-500">{info.business.address}</p>}
      </div>
    );

  return (
    <div ref={top} className="space-y-4">
      <header className="text-center">
        <h1 className="text-2xl font-semibold text-brand-700">{info.business.name}</h1>
        <p className="text-sm text-stone-500">Agende seu horário em poucos toques</p>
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
          <div className="space-y-2">
            {info.services.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  if (service?.id !== s.id) {
                    setService(s);
                    setProf("");
                    setSlot(null);
                  }
                  if (!date && days[0]) setDate(days[0].iso);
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
            {days.slice(0, allDays ? days.length : 10).map((d) => (
              <button
                key={d.iso}
                onClick={() => { setDate(d.iso); setError(""); }}
                className={`flex flex-col items-center rounded-lg border py-1.5 ${date === d.iso ? "border-brand-500 bg-brand-600 text-white" : "border-stone-200 hover:bg-stone-50"}`}
              >
                <span className="text-xs">{d.wd}</span>
                <span className="text-lg font-semibold leading-tight">{d.day}</span>
                <span className="text-[10px] opacity-70">{d.mon}</span>
              </button>
            ))}
          </div>
          {days.length > 10 && (
            <button type="button" onClick={() => setAllDays((v) => !v)} className="mt-2 text-sm text-brand-700 underline-offset-2 hover:underline">
              {allDays ? "Ver menos dias" : "Ver mais dias →"}
            </button>
          )}

          <div className="mt-3 min-h-24">
            {!date && <p className="text-sm text-stone-500">Toque num dia para ver os horários livres.</p>}
            {date && slots === null && <p className="text-sm text-stone-400">Buscando horários…</p>}
            {date && slots?.length === 0 && !error && <p className="text-sm text-stone-500">Sem horários livres neste dia. Tente outro dia.</p>}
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
          <div className="rounded-lg bg-brand-50 p-3 text-sm">
            <div className="font-medium">{service.name} com {slot.professionalName}</div>
            <div className="first-letter:uppercase">{fmtDay(date)} às {slot.label}</div>
            <div className="text-stone-600">{service.priceFrom && "a partir de "}{money(service.priceCents)}</div>
          </div>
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
