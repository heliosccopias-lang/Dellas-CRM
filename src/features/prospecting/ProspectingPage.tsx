import { useState } from 'react'
import { BookOpen, CalendarCheck, Check, Layers, Plus, Sparkles, Star, Target } from 'lucide-react'
import { PageHeader } from '../../components/layout'
import { Badge, Button, Card, EmptyState, KpiCard, KpiRow, Tabs } from '../../components/ui'
import { DOSSIER_STAGES, originLabel, planLabel } from '../../lib/labels'
import { cn, formatBRL } from '../../lib/utils'
import { useStore } from '../../store'
import { prospectingKpis } from '../../store/selectors'
import { useUi } from '../../store/ui'

type Tab = 'pipeline' | 'planos' | 'icp'

export function ProspectingPage() {
  const s = useStore()
  const open = useUi((x) => x.open)
  const [tab, setTab] = useState<Tab>('pipeline')
  const k = prospectingKpis(s)

  return (
    <>
      <PageHeader
        badge="Prospecção inteligente com IA"
        title="Prospecção de Gráficas"
        subtitle="Dossiês de IA para as gráficas achadas no Google Maps: perfil, dores, pitch e decisor (dono ou gerente) antes da primeira ligação."
        actions={
          <Button onClick={() => open({ kind: 'new-prospect' })}>
            <Plus size={16} aria-hidden /> Novo Prospect
          </Button>
        }
      />
      <KpiRow>
        <KpiCard label="Planos no catálogo" icon={<Layers size={17} />} value={k.plans} caption="Básico · Profissional · Rede" />
        <KpiCard label="ICPs por plano" icon={<Target size={17} />} value={k.icps} caption="Perfil ideal de cada plano" />
        <KpiCard label="Dossiês gerados no mês" icon={<Sparkles size={17} />} tone="dark" value={k.monthDossiers} caption={`${k.totalDossiers} no total`} />
        <KpiCard label="Contato → visita" icon={<CalendarCheck size={17} />} value={k.contactToVisit} unit="%" caption="Prospects em contato que marcaram visita" />
      </KpiRow>
      <Tabs
        label="Seções da prospecção"
        value={tab}
        onChange={setTab}
        className="self-start"
        items={[
          { id: 'pipeline', label: 'Pipeline de Prospecção', count: s.dossiers.length },
          { id: 'planos', label: 'Planos & Produtos', count: s.plans.length },
          { id: 'icp', label: 'ICP por Plano', badge: <span className="rounded-full bg-dark-950 px-1.5 py-px text-[10px] font-bold text-white">IA</span> },
        ]}
      />

      {tab === 'pipeline' && (
        <div className="scroll-thin -mx-1 flex gap-4 overflow-x-auto px-1 pb-3" role="tabpanel">
          {DOSSIER_STAGES.map((st) => {
            const list = s.dossiers.filter((d) => d.stage === st.id).sort((a, b) => b.icpScore - a.icpScore)
            return (
              <section key={st.id} aria-label={st.label} className="flex w-[300px] shrink-0 flex-col gap-3 rounded-[24px] border border-line/70 bg-surface p-3 backdrop-blur-[12px]">
                <header className="flex items-center gap-2 px-2 pt-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: st.color }} aria-hidden />
                  <h3 className="text-sm font-semibold text-ink">{st.label}</h3>
                  <span className="rounded-full bg-surface-muted px-2 py-px text-[11px] font-bold text-muted">{list.length}</span>
                </header>
                {!list.length && <EmptyState compact title="Nenhum prospect" className="min-h-[140px]" />}
                {list.map((d) => {
                  const shop = s.printShops.find((p) => p.id === d.printShopId)
                  return (
                    <article key={d.id} className={cn('flex flex-col gap-3 rounded-[18px] border border-line bg-white p-4 transition hover:-translate-y-px hover:border-brand-300', st.id === 'discarded' && 'opacity-75')}>
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="soft">{planLabel[d.suggestedPlanId]}</Badge>
                        <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', d.icpScore >= 75 ? 'bg-dark-950 text-white' : d.icpScore >= 50 ? 'bg-brand-100 text-brand-ink' : 'bg-danger-50 text-danger')}>
                          {d.icpScore}% ICP
                        </span>
                      </div>
                      <div>
                        <p className="leading-snug font-semibold text-ink">{shop?.name}</p>
                        <p className="text-xs text-muted">
                          {shop?.neighborhood} · {shop?.city}/{shop?.state}
                        </p>
                      </div>
                      {shop && (
                        <div className="flex items-center gap-1.5">
                          <Badge tone={shop.origin === 'google_maps' ? 'outline' : 'muted'}>{originLabel[shop.origin]}</Badge>
                          {shop.googleRating && (
                            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-ink">
                              <Star size={12} className="fill-brand text-brand" aria-hidden /> {shop.googleRating.toLocaleString('pt-BR')}
                            </span>
                          )}
                        </div>
                      )}
                      <p className="line-clamp-2 text-xs text-body">{d.pains[0]}</p>
                      <div className="flex items-center justify-between rounded-[14px] bg-surface-muted px-3 py-2 text-xs">
                        <span className="min-w-0 truncate">
                          <span className="text-muted">Contato: </span>
                          <span className="font-semibold text-ink">{d.decisionMaker.role}</span>
                        </span>
                        <span className="shrink-0 font-bold text-money">{formatBRL(d.estimatedMonthlyValue)}/mês</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Button size="sm" variant="secondary" onClick={() => open({ kind: 'dossier', id: d.id })}>
                          <Sparkles size={13} aria-hidden /> Ver Dossiê IA
                        </Button>
                        <Button size="sm" variant="dark" disabled={st.id === 'discarded'} onClick={() => open({ kind: 'dossier', id: d.id, schedule: true })}>
                          <CalendarCheck size={13} aria-hidden /> Visita
                        </Button>
                      </div>
                    </article>
                  )
                })}
              </section>
            )
          })}
        </div>
      )}

      {tab === 'planos' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3" role="tabpanel">
          {s.plans.map((p) => (
            <Card key={p.id} hover className={cn('flex flex-col gap-4 p-6', p.id === 'profissional' && 'border-brand ring-1 ring-brand')}>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-ink">
                  <BookOpen size={18} aria-hidden />
                </span>
                {p.id === 'profissional' && <Badge tone="brand">Mais vendido</Badge>}
              </div>
              <div>
                <h3 className="text-xl font-semibold text-ink">Agenda Fit {p.name}</h3>
                <p className="mt-1 text-sm text-muted">{p.description}</p>
              </div>
              <p className="text-[32px] leading-none font-semibold tracking-[-0.02em] text-ink">
                <span className="text-lg font-medium text-muted">R$ </span>
                {p.monthlyPrice}
                <span className="text-base font-light text-muted">/mês{p.perUnit ? ' por unidade' : ''}</span>
              </p>
              <ul className="flex flex-col gap-2">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2 text-sm text-body">
                    <Check size={15} className="mt-0.5 shrink-0 text-brand-ink" aria-hidden /> {f}
                  </li>
                ))}
              </ul>
              <p className="mt-auto text-xs text-muted">
                {s.subscriptions.filter((x) => x.planId === p.id).length} assinatura(s) ativa(s) · {s.opportunities.filter((o) => o.planId === p.id && o.stage !== 'won' && o.stage !== 'lost').length} oportunidade(s) em aberto
              </p>
            </Card>
          ))}
        </div>
      )}

      {tab === 'icp' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3" role="tabpanel">
          {s.icps.map((icp) => {
            const plan = s.plans.find((p) => p.id === icp.planId)
            const matches = s.dossiers.filter((d) => d.suggestedPlanId === icp.planId && d.stage !== 'discarded')
            const avg = matches.length ? Math.round(matches.reduce((t, d) => t + d.icpScore, 0) / matches.length) : 0
            return (
              <Card key={icp.id} className="flex flex-col gap-4 p-6">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold text-ink">ICP · Plano {plan?.name}</h3>
                  <Badge tone="dark">
                    <Sparkles size={10} aria-hidden /> IA
                  </Badge>
                </div>
                <ul className="flex flex-col gap-2">
                  {icp.criteria.map((c) => (
                    <li key={c} className="flex gap-2 rounded-full bg-surface-muted px-3.5 py-2 text-sm text-ink">
                      <Target size={14} className="mt-0.5 shrink-0 text-brand-ink" aria-hidden /> {c}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto rounded-[18px] bg-dark-950 p-4 text-white">
                  <p className="text-[11px] font-bold tracking-[0.08em] text-white/60 uppercase">Prospects com este perfil</p>
                  <p className="mt-1 text-2xl font-semibold">
                    {matches.length} <span className="text-sm font-light text-white/60">· ICP médio {avg}%</span>
                  </p>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
