"use client";

import { ActionForm } from "@/components/action-form";
import { saveHoursAction } from "../../actions";

export function HoursForm({ professionalId, days }: { professionalId: number; days: { wd: number; name: string; value: string }[] }) {
  return (
    <ActionForm action={saveHoursAction}>
      <input type="hidden" name="professionalId" value={professionalId} />
      <div className="grid gap-2 md:grid-cols-2">
        {days.map((d) => (
          <label key={d.wd} className="flex items-center gap-2 text-sm">
            <span className="w-16 capitalize">{d.name}</span>
            <input name={`weekday-${d.wd}`} defaultValue={d.value} className="input" placeholder="folga" />
          </label>
        ))}
      </div>
    </ActionForm>
  );
}
