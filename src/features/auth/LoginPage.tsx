import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, CalendarCheck, Eye, EyeOff, FileText, KanbanSquare, LifeBuoy, MapPin, Sparkles } from 'lucide-react'
import logoFull from '../../assets/logo-full.png'
import { Button, SelectField, TextField, toast, Toaster } from '../../components/ui'
import { SYSTEM_NAME } from '../../lib/labels'
import { useStore } from '../../store'

const PILLARS = [
  { n: 1, title: 'Prospecção com IA + Google Maps', text: 'Dossiê de cada gráfica antes da primeira ligação.', icon: Sparkles },
  { n: 2, title: 'Funil de Visitas', text: 'Contato → Visita → Proposta → Fechado, arrastando.', icon: KanbanSquare },
  { n: 3, title: 'Propostas por Plano', text: 'Básico, Profissional e Rede com preço calculado.', icon: FileText },
  { n: 4, title: 'Implantação & Suporte', text: 'Ganhou? A assinatura nasce no pós-venda.', icon: LifeBuoy },
]

export function LoginPage() {
  const login = useStore((s) => s.login)
  const loggedIn = useStore((s) => s.loggedIn)
  const tenants = useStore((s) => s.tenants)
  const navigate = useNavigate()
  const [email, setEmail] = useState('patricia.nogueira@exemplo.com.br')
  const [password, setPassword] = useState('demo1234')
  const [show, setShow] = useState(false)
  const [keep, setKeep] = useState(true)
  const [tenantId, setTenantId] = useState(tenants[0]?.id ?? 't1')
  const tenant = tenants.find((t) => t.id === tenantId)

  if (loggedIn) return <Navigate to="/" replace />

  const submit = (e: FormEvent) => {
    e.preventDefault()
    login(tenantId)
    navigate('/')
  }

  return (
    <div className="grid min-h-full grid-cols-1 lg:grid-cols-[1.15fr_1fr]">
      {/* Coluna esquerda: proposta de valor */}
      <section className="relative flex flex-col gap-8 overflow-hidden bg-dark-950 px-6 py-8 text-white sm:px-10 lg:px-14 lg:py-12">
        <div className="hatch pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full opacity-25" aria-hidden />
        <div className="relative flex items-center justify-between gap-4">
          <span className="inline-flex items-center rounded-[18px] bg-white px-4 py-2.5">
            <img src={logoFull} alt={SYSTEM_NAME} className="h-12 w-auto" />
          </span>
        </div>
        <div className="relative max-w-xl">
          <span className="rounded-full bg-brand px-3 py-1 text-[10.5px] font-bold tracking-[0.1em] text-on-brand uppercase">Gestão comercial 360º · Gráficas</span>
          <h1 className="mt-5 text-[36px] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-[48px]">
            Agenda organizada,
            <br />
            <span className="text-brand">COBRANÇA EM DIA</span>
          </h1>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/75">
            O {SYSTEM_NAME} organiza a venda do <strong className="text-white">Agenda Fit</strong> para as gráficas de São Caetano do Sul, São Paulo e Grande ABC: tira os pedidos, prazos de entrega e
            cobranças da gráfica do caderno e do WhatsApp.
          </p>
        </div>
        <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PILLARS.map((p) => (
            <div key={p.n} className="flex gap-3 rounded-[18px] border border-white/10 bg-white/5 p-4 backdrop-blur">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand">
                <p.icon size={16} aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold">
                  {p.n}. {p.title}
                </p>
                <p className="mt-0.5 text-xs text-white/60">{p.text}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="relative mt-auto flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {['Agendamento', 'Cobrança recorrente', 'Lembretes automáticos'].map((x) => (
              <span key={x} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-white/80">
                <CalendarCheck size={12} aria-hidden /> {x}
              </span>
            ))}
          </div>
          <p className="text-xs text-white/45">© {new Date().getFullYear()} SCsync · Agenda Fit — dados de demonstração</p>
        </div>
      </section>

      {/* Coluna direita: acesso */}
      <section className="order-first flex items-center justify-center px-5 py-10 sm:px-10 lg:order-none">
        <form onSubmit={submit} className="flex w-full max-w-md flex-col gap-5 rounded-[24px] border border-line/70 bg-surface p-7 shadow-[var(--shadow-soft)] backdrop-blur-[12px] sm:p-9">
          <div>
            <p className="text-[11px] font-bold tracking-[0.1em] text-muted uppercase">{SYSTEM_NAME}</p>
            <h2 className="mt-1 text-[28px] font-semibold tracking-[-0.02em] text-ink">Acesso ao Sistema</h2>
            <p className="mt-1 text-sm text-muted">Entre com seu e-mail corporativo.</p>
          </div>
          <TextField label="E-mail corporativo" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <div className="relative">
            <TextField label="Senha" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button
              type="button"
              onClick={() => setShow(!show)}
              aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
              className="absolute right-2 bottom-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:text-ink"
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <div className="flex items-center justify-between gap-3 text-sm">
            <label className="inline-flex cursor-pointer items-center gap-2 text-body">
              <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="h-4 w-4 accent-[var(--accent-600)]" />
              Manter conectado
            </label>
            <button type="button" onClick={() => toast('Recuperação de senha', 'Demonstração: use as credenciais já preenchidas.', 'info')} className="font-semibold text-brand-ink hover:underline">
              Esqueci minha senha
            </button>
          </div>
          <Button type="submit" size="lg" className="w-full">
            Entrar no sistema <ArrowRight size={17} aria-hidden />
          </Button>
          <div className="rounded-[18px] bg-surface-muted p-4">
            <SelectField label="Unidade de operação (multi-tenant)" value={tenantId} onChange={(e) => setTenantId(e.target.value)} options={tenants.map((t) => ({ value: t.id, label: t.name }))} />
            <p className="mt-2 text-xs text-muted">
              <MapPin size={12} className="mr-1 inline align-[-2px]" aria-hidden />
              Operando como <span className="font-semibold text-ink">{tenant?.name}</span> · {tenant?.location}
            </p>
          </div>
          <p className="text-center text-xs text-muted">Credenciais de demonstração já preenchidas.</p>
        </form>
      </section>
      <Toaster />
    </div>
  )
}
