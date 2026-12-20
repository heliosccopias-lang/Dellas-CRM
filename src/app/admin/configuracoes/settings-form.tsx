"use client";

import { ActionForm } from "@/components/action-form";
import { saveSettingsAction } from "../actions";

type St = {
  businessName: string; address: string; phone: string; instagram: string; mapsUrl: string; openingHours: string; tagline: string; highlights: string; knowledge: string; slotStepMin: number;
  minAdvanceMin: number; maxDaysAhead: number; reminderHours: number; dailyAgendaHour: number; aiEnabled: boolean;
};

export function SettingsForm({ st, autoHours }: { st: St; autoHours: string }) {
  return (
    <ActionForm action={saveSettingsAction} className="card space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <F label="Nome do negócio" name="businessName" v={st.businessName} />
        <F label="WhatsApp do salão (com DDD)" name="phone" v={st.phone} placeholder="(11) 99999-9999" />
        <F label="Instagram" name="instagram" v={st.instagram} placeholder="@dellas" />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <F label="Endereço" name="address" v={st.address} />
        <F label="Link do mapa (opcional)" name="mapsUrl" v={st.mapsUrl} placeholder="Vazio = busca o endereço no Google Maps" />
      </div>
      <div>
        <F label="Horário de funcionamento (opcional)" name="openingHours" v={st.openingHours} placeholder={autoHours || "Ex.: Ter a Sex, 9h às 19h · Sáb, 9h às 13h"} />
        <p className="mt-1 text-xs text-stone-500">
          Se ficar vazio, a página de agendamento mostra o horário calculado pelos expedientes das profissionais{autoHours && `: ${autoHours}`}.
          Endereço, WhatsApp, Instagram e horário aparecem no topo da página de agendamento.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <F label="Frase de apresentação" name="tagline" v={st.tagline} placeholder="As melhores profissionais de beleza de SCS em um só lugar!" />
          <p className="mt-1 text-xs text-stone-500">Aparece embaixo do nome, no topo da página de agendamento.</p>
        </div>
        <div>
          <label className="label">Especialidades (uma por linha)</label>
          <textarea name="highlights" defaultValue={st.highlights} rows={3} className="input" placeholder={"Manicure\nCabeleireira\nPodologia"} />
          <p className="mt-1 text-xs text-stone-500">Também dá a ordem das categorias de serviço no site.</p>
        </div>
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

function F({ label, name, v, type = "text", placeholder }: { label: string; name: string; v: string | number; type?: string; placeholder?: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input name={name} type={type} defaultValue={v} placeholder={placeholder} className="input" />
    </div>
  );
}
