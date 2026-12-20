"use client";

import { ActionForm } from "@/components/action-form";
import { addTimeOffAction } from "../actions";

export function TimeOffForm({ professionalId, reasonPlaceholder = "Folga, férias, feriado…" }: { professionalId?: number; reasonPlaceholder?: string }) {
  return (
    <ActionForm action={addTimeOffAction} submit="Bloquear" resetOnOk>
      <input type="hidden" name="professionalId" value={professionalId ?? ""} />
      <div className="flex flex-wrap items-end gap-2">
        <div><label className="label">De</label><input type="date" name="from" className="input" required /></div>
        <div><label className="label">Hora (opcional)</label><input type="time" name="startTime" className="input" /></div>
        <div><label className="label">Até</label><input type="date" name="to" className="input" /></div>
        <div><label className="label">Hora (opcional)</label><input type="time" name="endTime" className="input" /></div>
        <div><label className="label">Motivo</label><input name="reason" className="input" placeholder={reasonPlaceholder} /></div>
      </div>
    </ActionForm>
  );
}
