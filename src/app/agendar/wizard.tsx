"use client";

import { useEffect, useMemo, useState } from "react";

type Prof = { id: number; name: string };
type Service = { id: number; name: string; durationMin: number; priceCents: number; priceFrom: boolean; description: string; professionals: Prof[] };
type Slot = { professionalId: number; professionalName: string; start: string; label: string };
type Info = { business: { name: string; address: string; maxDaysAhead: number }; services: Service[] };

const money = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function nextDays(n: number) {
  // datas no fuso de Brasília
  const now = new Date(Date.now() - 3 * 3600_000);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i));
    return { iso: d.toISOString().slice(0, 10), wd: WD[d.getUTCDay()], day: d.getUTCDate() };
  });
}

export function BookingWizard() {
  const [info, setInfo] = useState<Info | null>(null);
  const [service, setService] = useState<Service | null>(null);
  const [prof, setProf] = useState<number | "">("");
  const [date, setDate] = useState<string>("");
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ when: string; service: string; professional: string } | null>(null);

  useEffect(() => {
    fetch("/api/public/services").then((r) => r.json()).then(setInfo);
  }, []);

  const days = useMemo(() => nextDays(Math.min(info?.business.maxDaysAhead ?? 14, 21)), [info]);

  useEffect(() => {
    if (!service || !date) return;
    setSlots(null);
    setSlot(null);
    const q = new URLSearchParams({ serviceId: String(service.id), date, ...(prof ? { professionalId: String(prof) } : {}) });
    fetch(`/api/public/slots?${q}`)
      .then((r) => r.json())
      .then((j) => (j.error ? (setError(j.error), setSlots([])) : setSlots(j.slots)));
  }, [service, date, prof]);

  async function book() {
    if (!service || !slot) return;
    setBusy(true);
    setError("");
    const r = await fetch("/api/public/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId: service.id, professionalId: slot.professionalId, start: slot.start, name, phone }),
    });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) {
      setError(j.error ?? "Não foi possível agendar.");
      if (r.status === 409) setDate((d) => d); // força recarregar horários
      return;
    }
    setDone(j.appointment);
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

  const unique = new Map<string, Slot[]>();
  for (const s of slots ?? []) unique.set(s.label, [...(unique.get(s.label) ?? []), s]);

  return (
    <div className="space-y-5">
      <header className="text-center">
        <h1 className="text-2xl font-semibold text-brand-700">{info.business.name}</h1>
        <p className="text-sm text-stone-500">Agende seu horário em poucos toques</p>
      </header>

      <section className="card">
        <h2 className="mb-2 text-sm font-semibold text-stone-500">1. Serviço</h2>
        <div className="space-y-2">
          {info.services.map((s) => (
            <button
              key={s.id}
              onClick={() => { setService(s); setProf(""); setError(""); }}
              className={`flex w-full items-center justify-between rounded-lg border p-3 text-left ${service?.id === s.id ? "border-brand-500 bg-brand-50" : "border-stone-200 hover:bg-stone-50"}`}
            >
              <span>
                <span className="font-medium">{s.name}</span>
                <span className="block text-xs text-stone-500">{s.durationMin} min{s.description && ` · ${s.description}`}</span>
              </span>
              <span className="text-sm">{s.priceFrom && "a partir de "}{money(s.priceCents)}</span>
            </button>
          ))}
        </div>
      </section>

      {service && (
        <section className="card">
          <h2 className="mb-2 text-sm font-semibold text-stone-500">2. Dia</h2>
          {service.professionals.length > 1 && (
            <select className="input mb-3" value={prof} onChange={(e) => setProf(e.target.value ? Number(e.target.value) : "")}>
              <option value="">Qualquer profissional</option>
              {service.professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          )}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {days.map((d) => (
              <button
                key={d.iso}
                onClick={() => { setDate(d.iso); setError(""); }}
                className={`flex w-14 shrink-0 flex-col items-center rounded-lg border py-2 ${date === d.iso ? "border-brand-500 bg-brand-600 text-white" : "border-stone-200 hover:bg-stone-50"}`}
              >
                <span className="text-xs">{d.wd}</span>
                <span className="text-lg font-semibold">{d.day}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {service && date && (
        <section className="card">
          <h2 className="mb-2 text-sm font-semibold text-stone-500">3. Horário</h2>
          {slots === null && <p className="text-sm text-stone-400">Buscando horários…</p>}
          {slots?.length === 0 && <p className="text-sm text-stone-500">Sem horários livres neste dia. Tente outro dia.</p>}
          <div className="grid grid-cols-4 gap-2">
            {[...unique].map(([label, list]) => (
              <button
                key={label}
                onClick={() => setSlot(list[0])}
                className={`rounded-lg border py-2 text-sm ${slot?.label === label ? "border-brand-500 bg-brand-600 text-white" : "border-stone-200 hover:bg-stone-50"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {slot && !prof && service.professionals.length > 1 && (
            <p className="mt-2 text-xs text-stone-500">Com {slot.professionalName}</p>
          )}
        </section>
      )}

      {slot && (
        <section className="card space-y-3">
          <h2 className="text-sm font-semibold text-stone-500">4. Seus dados</h2>
          <input className="input" placeholder="Seu nome" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="input" placeholder="WhatsApp com DDD" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <button className="btn w-full" disabled={busy || name.trim().length < 2 || phone.replace(/\D/g, "").length < 10} onClick={book}>
            {busy ? "Agendando…" : `Confirmar ${slot.label}`}
          </button>
        </section>
      )}

      {error && <p className="text-center text-sm text-red-600">{error}</p>}
    </div>
  );
}
