import { AlertTriangle, Building2, Lightbulb, Phone, UserRound } from 'lucide-react'
import { planLabel } from '../../lib/labels'
import { formatBRL } from '../../lib/utils'
import type { PrintShop, ProspectDossier } from '../../types'
import { Badge, Card } from '../ui'

export function DossierView({ dossier, shop }: { dossier: ProspectDossier; shop?: PrintShop }) {
  return (
    <div className="flex flex-col gap-4">
      <Card inner className="p-5">
        <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-muted uppercase">
          <Building2 size={14} aria-hidden /> Perfil da gráfica
        </div>
        <p className="mt-2 text-sm leading-relaxed text-body">{dossier.profile}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone="outline">Plano sugerido: {planLabel[dossier.suggestedPlanId]}</Badge>
          <Badge tone="outline">Estimativa: {formatBRL(dossier.estimatedMonthlyValue)}/mês</Badge>
          {shop?.website && <Badge tone="outline">{shop.website}</Badge>}
        </div>
      </Card>
      <div className="rounded-[18px] border border-danger/25 bg-danger-50/60 p-5">
        <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-danger uppercase">
          <AlertTriangle size={14} aria-hidden /> Dores & desafios da operação
        </div>
        <ul className="mt-2 flex flex-col gap-1.5">
          {dossier.pains.map((p) => (
            <li key={p} className="flex gap-2 text-sm text-body">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-danger" aria-hidden />
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-[18px] bg-brand p-5 text-on-brand">
        <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] uppercase">
          <Lightbulb size={14} aria-hidden /> Pitch recomendado
        </div>
        <p className="mt-2 text-sm leading-relaxed font-medium">{dossier.pitch}</p>
      </div>
      <Card inner className="p-5">
        <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-muted uppercase">
          <UserRound size={14} aria-hidden /> Decisor & contatos
        </div>
        <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted">Decisor</dt>
            <dd className="font-semibold text-ink">
              {dossier.decisionMaker.name} · {dossier.decisionMaker.role}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Telefone público</dt>
            <dd className="flex items-center gap-1.5 font-semibold text-ink">
              <Phone size={13} aria-hidden /> {dossier.decisionMaker.phone}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">E-mail</dt>
            <dd className="font-semibold text-ink">{dossier.decisionMaker.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Endereço</dt>
            <dd className="font-semibold text-ink">{shop ? `${shop.address} · ${shop.neighborhood}, ${shop.city}/SP` : '—'}</dd>
          </div>
        </dl>
      </Card>
    </div>
  )
}
