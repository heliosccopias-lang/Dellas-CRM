import { useState, type ReactNode } from 'react'
import { Bell, Building, Layers, ListOrdered, MapPin, Printer, RotateCcw, Target, Users } from 'lucide-react'
import { PageHeader } from '../../components/layout'
import { Avatar, Badge, Button, Card, CardHeader, ConfirmDialog, TextField, toast } from '../../components/ui'
import { CITIES, OPPORTUNITY_STAGES, planLabel, printShopTypeLabel, stageDefaultProbability } from '../../lib/labels'
import { cn } from '../../lib/utils'
import { useStore } from '../../store'
import type { Plan } from '../../types'

function Section({ icon: Icon, title, subtitle, children, className }: { icon: typeof Bell; title: string; subtitle?: string; children: ReactNode; className?: string }) {
  return (
    <Card className={cn('flex flex-col gap-4 p-6', className)}>
      <div className="flex items-start gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-ink">
          <Icon size={18} aria-hidden />
        </span>
        <CardHeader title={title} subtitle={subtitle} />
      </div>
      {children}
    </Card>
  )
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-full bg-surface-muted px-4 py-2.5 text-sm text-ink">
      {label}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-brand' : 'bg-line')}
      >
        <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </label>
  )
}

function PlanEditor({ plan }: { plan: Plan }) {
  const updatePlan = useStore((s) => s.updatePlan)
  const [price, setPrice] = useState(String(plan.monthlyPrice))
  const [desc, setDesc] = useState(plan.description)
  const dirty = Number(price) !== plan.monthlyPrice || desc !== plan.description
  return (
    <Card inner className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-ink">Agenda Fit {plan.name}</p>
        {plan.perUnit && <Badge tone="outline">Por unidade · mín. {plan.minUnits}</Badge>}
      </div>
      <TextField label={`Preço mensal (R$)${plan.perUnit ? ' por unidade' : ''}`} type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
      <TextField label="Descrição" value={desc} onChange={(e) => setDesc(e.target.value)} />
      <Button
        size="sm"
        variant={dirty ? 'primary' : 'secondary'}
        disabled={!dirty}
        className="self-end"
        onClick={() => {
          updatePlan({ ...plan, monthlyPrice: Number(price) || 0, description: desc })
          toast(`Plano ${plan.name} atualizado`, 'Novas oportunidades e propostas usam o novo preço.')
        }}
      >
        Salvar plano
      </Button>
    </Card>
  )
}

export function SettingsPage() {
  const s = useStore()
  const [confirmReset, setConfirmReset] = useState(false)
  const [notif, setNotif] = useState({ visitas: true, leadsFrios: true, chamados48h: true, fidelidade: true, resumoDiario: false })
  const tenant = s.tenants.find((t) => t.id === s.tenantId)

  return (
    <>
      <PageHeader
        badge="Sistema"
        title="Configurações"
        subtitle="Unidade, equipe, funil, planos do Agenda Fit, ICPs e notificações."
        actions={
          <Button variant="dark" onClick={() => setConfirmReset(true)}>
            <RotateCcw size={15} aria-hidden /> Restaurar dados de exemplo
          </Button>
        }
      />
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <Section icon={Building} title="Dados da unidade" subtitle="Unidade de operação atual (multi-tenant).">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-muted">Unidade</dt>
              <dd className="font-semibold text-ink">{tenant?.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Local</dt>
              <dd className="font-semibold text-ink">{tenant?.location}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Segmento</dt>
              <dd className="font-semibold text-ink">{tenant?.segment}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Produto vendido</dt>
              <dd className="font-semibold text-ink">Agenda Fit · agendamento e cobrança</dd>
            </div>
          </dl>
        </Section>

        <Section icon={Users} title="Equipe e papéis" subtitle="Comercial entra na carga e no comparativo; pós-venda cuida de implantação e suporte.">
          <ul className="flex flex-col gap-2">
            {s.reps.map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-full bg-surface-muted py-1.5 pr-4 pl-1.5">
                <Avatar name={r.name} size={32} />
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-sm font-semibold text-ink">{r.name}</p>
                  <p className="truncate text-xs text-muted">{r.role}</p>
                </div>
                <Badge tone={r.team === 'comercial' ? 'soft' : 'outline'}>{r.team === 'comercial' ? `Comercial · cap. ${r.capacity}` : 'Pós-venda'}</Badge>
              </li>
            ))}
          </ul>
        </Section>

        <Section icon={ListOrdered} title="Etapas do funil" subtitle="Contato → Visita → Proposta → Fechado.">
          <ol className="flex flex-col gap-2">
            {OPPORTUNITY_STAGES.map((st, i) => (
              <li key={st.id} className="flex items-center gap-3 rounded-full bg-surface-muted px-4 py-2.5 text-sm">
                <span className="h-3 w-3 rounded-full" style={{ background: st.color }} aria-hidden />
                <span className="font-semibold text-ink">
                  {i + 1}. {st.label}
                </span>
                <span className="ml-auto text-xs text-muted">Probabilidade padrão {stageDefaultProbability[st.id]}%</span>
              </li>
            ))}
          </ol>
        </Section>

        <Section icon={Bell} title="Notificações" subtitle="Alertas que aparecem no sino e no Painel.">
          <div className="flex flex-col gap-2">
            <Switch label="Lembrete de visita (1 h antes)" checked={notif.visitas} onChange={(v) => setNotif({ ...notif, visitas: v })} />
            <Switch label="Lead do Google Maps sem contato há 7 dias" checked={notif.leadsFrios} onChange={(v) => setNotif({ ...notif, leadsFrios: v })} />
            <Switch label="Chamado aberto há mais de 48 h" checked={notif.chamados48h} onChange={(v) => setNotif({ ...notif, chamados48h: v })} />
            <Switch label="Fidelidade vencendo em 30 dias" checked={notif.fidelidade} onChange={(v) => setNotif({ ...notif, fidelidade: v })} />
            <Switch label="Resumo diário por e-mail" checked={notif.resumoDiario} onChange={(v) => setNotif({ ...notif, resumoDiario: v })} />
          </div>
        </Section>

        <Section icon={Layers} title="Catálogo de planos" subtitle="Preços usados em oportunidades, propostas e assinaturas novas." className="xl:col-span-2">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {s.plans.map((p) => (
              <PlanEditor key={p.id + p.monthlyPrice} plan={p} />
            ))}
          </div>
        </Section>

        <Section icon={Target} title="ICPs por plano">
          <div className="flex flex-col gap-3">
            {s.icps.map((icp) => (
              <div key={icp.id}>
                <p className="mb-1.5 text-xs font-bold tracking-[0.06em] text-muted uppercase">Plano {planLabel[icp.planId]}</p>
                <div className="flex flex-wrap gap-1.5">
                  {icp.criteria.map((c) => (
                    <Badge key={c} tone="outline">
                      {c}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <div className="flex flex-col gap-5">
          <Section icon={Printer} title="Tipos de gráfica">
            <div className="flex flex-wrap gap-1.5">
              {Object.values(printShopTypeLabel).map((t) => (
                <Badge key={t} tone="soft">
                  {t}
                </Badge>
              ))}
            </div>
          </Section>
          <Section icon={MapPin} title="Cidades atendidas">
            <div className="flex flex-wrap gap-1.5">
              {CITIES.map((c) => (
                <Badge key={c} tone="outline">
                  {c}
                </Badge>
              ))}
            </div>
          </Section>
        </div>
      </div>
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Restaurar dados de exemplo"
        message="Isto apaga tudo o que você cadastrou ou alterou neste navegador e volta aos dados de demonstração. Continuar?"
        confirmLabel="Restaurar"
        onConfirm={() => {
          s.resetData()
          toast('Dados de exemplo restaurados')
        }}
      />
    </>
  )
}
