"use client";

import { ActionForm } from "@/components/action-form";
import { createAppointmentAction } from "./actions";

export function NewAppointment({
  date,
  services,
  professionals,
}: {
  date: string;
  services: { id: number; name: string }[];
  professionals: { id: number; name: string }[];
}) {
  return (
    <ActionForm action={createAppointmentAction} submit="Agendar" resetOnOk>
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
          <select name="serviceId" className="input" required>
            {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Profissional</label>
          <select name="professionalId" className="input">
            <option value="">Qualquer</option>
            {professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Data</label>
          <input type="date" name="date" defaultValue={date} className="input" required />
        </div>
        <div>
          <label className="label">Hora</label>
          <input type="time" name="time" step={300} className="input" required />
        </div>
        <div className="md:col-span-2">
          <label className="label">Observação</label>
          <input name="notes" className="input" />
        </div>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" name="notify" defaultChecked /> Avisar o cliente pelo WhatsApp
      </label>
    </ActionForm>
  );
}
