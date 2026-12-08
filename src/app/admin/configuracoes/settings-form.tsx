"use client";

import { ActionForm } from "@/components/action-form";
import { saveSettingsAction } from "../actions";

type St = {
  businessName: string; address: string; phone: string; knowledge: string; slotStepMin: number;
  minAdvanceMin: number; maxDaysAhead: number; reminderHours: number; dailyAgendaHour: number; aiEnabled: boolean;
};

export function SettingsForm({ st }: { st: St }) {
  return (
    <ActionForm action={saveSettingsAction} className="card space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <F label="Nome do negócio" name="businessName" v={st.businessName} />
        <F label="Endereço" name="address" v={st.address} />
        <F label="Telefone de contato" name="phone" v={st.phone} />
      </div>
      <div>
        <label className="label">O que a secretária precisa saber (pagamento, estacionamento, regras de atraso, cuidados…)</label>
        <textarea name="knowledge" defaultValue={st.knowledge} rows={8} className="input" />
        <p className="mt-1 text-xs text-stone-500">A IA só responde dúvidas com o que estiver aqui. O que faltar, ela passa para a equipe.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-5">
        <F label="Intervalo entre horários (min)" name="slotStepMin" v={st.slotStepMin} type="number" />
        <F label="Antecedência mínima (min)" name="minAdvanceMin" v={st.minAdvanceMin} type="number" />
        <F label="Agenda aberta por (dias)" name="maxDaysAhead" v={st.maxDaysAhead} type="number" />
        <F label="Lembrete antes (horas)" name="reminderHours" v={st.reminderHours} type="number" />
        <F label="Agenda do dia às (hora)" name="dailyAgendaHour" v={st.dailyAgendaHour} type="number" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="aiEnabled" defaultChecked={st.aiEnabled} /> Secretária com IA ligada no WhatsApp
      </label>
    </ActionForm>
  );
}

function F({ label, name, v, type = "text" }: { label: string; name: string; v: string | number; type?: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input name={name} type={type} defaultValue={v} className="input" />
    </div>
  );
}
