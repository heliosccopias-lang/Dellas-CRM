"use client";

import { useEffect, useState, useTransition } from "react";
import { ActionForm } from "@/components/action-form";
import { SlotTable, type TableSlot } from "@/components/slot-table";
import { adminSlotsAction, createAppointmentAction } from "./actions";

export function NewAppointment({
  date: initialDate,
  services,
  professionals,
}: {
  date: string;
  services: { id: number; name: string }[];
  professionals: { id: number; name: string }[];
}) {
  const [serviceId, setServiceId] = useState(services[0]?.id ?? 0);
  const [date, setDate] = useState(initialDate);
  const [slots, setSlots] = useState<TableSlot[] | null>(null);
  const [picked, setPicked] = useState<TableSlot | null>(null);
  const [manual, setManual] = useState(false);
  const [manualProf, setManualProf] = useState("");
  const [manualTime, setManualTime] = useState("");
  const [, startTransition] = useTransition();
  const [reload, setReload] = useState(0);

  useEffect(() => setDate(initialDate), [initialDate]);

  useEffect(() => {
    setSlots(null);
    setPicked(null);
    startTransition(async () => setSlots(await adminSlotsAction(serviceId, date)));
  }, [serviceId, date, reload]);

  const time = manual ? manualTime : (picked?.label ?? "");
  const professionalId = manual ? manualProf : String(picked?.professionalId ?? "");

  return (
    <ActionForm
      action={async (s, f) => {
        const r = await createAppointmentAction(s, f);
        if (r?.ok) setReload((n) => n + 1);
        return r;
      }}
      submit={time ? `Agendar ${time}` : "Agendar"}
    >
      <input type="hidden" name="time" value={time} />
      <input type="hidden" name="professionalId" value={professionalId} />
      <div className="grid gap-3 md:grid-cols-4">
        <div>
          <label className="label">Cliente</label>
          <input name="name" className="input" placeholder="Nome" />
        </div>
        <div>
          <label className="label">WhatsApp</label>
          <input name="phone" className="input" placeholder="(51) 99999-9999" required />
        </div>
        <div>
          <label className="label">Serviço</label>
          <select name="serviceId" className="input" value={serviceId} onChange={(e) => setServiceId(Number(e.target.value))} required>
            {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Data</label>
          <input type="date" name="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" required />
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center gap-3">
          <span className="label mb-0">Horários livres</span>
          <label className="ml-auto flex items-center gap-1.5 text-xs text-stone-600">
            <input type="checkbox" checked={manual} onChange={(e) => setManual(e.target.checked)} /> Encaixe em outro horário
          </label>
        </div>
        {manual ? (
          <div className="flex flex-wrap gap-3">
            <select className="input w-auto" value={manualProf} onChange={(e) => setManualProf(e.target.value)}>
              <option value="">Qualquer profissional</option>
              {professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input type="time" step={300} className="input w-auto" value={manualTime} onChange={(e) => setManualTime(e.target.value)} />
            <p className="w-full text-xs text-stone-500">Precisa estar dentro do expediente e não pode encostar em outro horário.</p>
          </div>
        ) : slots === null ? (
          <p className="text-sm text-stone-400">Buscando horários…</p>
        ) : (
          <SlotTable slots={slots} professionals={professionals} selected={picked} onSelect={setPicked} />
        )}
        {!manual && picked && <p className="mt-2 text-sm text-stone-600">Escolhido: {picked.label} com {picked.professionalName}</p>}
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div>
          <label className="label">Observação</label>
          <input name="notes" className="input" />
        </div>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" name="notify" defaultChecked /> Avisar o cliente pelo WhatsApp
        </label>
      </div>
    </ActionForm>
  );
}
