import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CalendarCheck, Plus, Sparkles, Trash2, Wallet } from 'lucide-react'
import logoFull from '../../assets/logo-full.png'
import logoMark from '../../assets/logo-mark.png'
import { PageHeader } from '../../components/layout'
import {
  Avatar,
  AvatarStack,
  Badge,
  Button,
  Card,
  CardHeader,
  Chip,
  ConfirmDialog,
  EmptyState,
  FilterBar,
  FilterSelect,
  HatchBar,
  IconButton,
  KpiCard,
  KpiRow,
  Modal,
  Pill,
  SearchInput,
  SelectField,
  Skeleton,
  Table,
  Tabs,
  TextArea,
  TextField,
  toast,
  Toaster,
} from '../../components/ui'

const TOKENS = [
  ['--accent-600', 'Laranja · destaque (botão primário, item ativo)'],
  ['--accent-700', 'Laranja · hover'],
  ['--accent-ink', 'Laranja escuro · texto sobre branco'],
  ['--accent-300', 'Listras hachuradas'],
  ['--accent-100', 'Fundo de ícones de KPI, chips'],
  ['--accent-50', 'Item ativo do menu (fundo)'],
  ['--money', 'Valores monetários'],
  ['--dark-950', 'Preto · superfícies de contraste'],
  ['--dark-800', 'Preto · hover'],
  ['--text-strong', 'Títulos'],
  ['--text', 'Texto corrido'],
  ['--text-muted', 'Legendas'],
  ['--surface-solid', 'Branco · sidebar, topbar, modais'],
  ['--surface-muted', 'Inputs e áreas internas'],
  ['--border', 'Bordas'],
  ['--danger', 'Só alertas críticos'],
  ['--warning', 'Só avisos'],
]
const STAGES = ['--stage-1', '--stage-2', '--stage-3', '--stage-4', '--stage-5']

export function StyleguidePage() {
  const [tab, setTab] = useState<'a' | 'b' | 'c'>('a')
  const [modal, setModal] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState('')
  const [chip, setChip] = useState(true)

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-8 sm:px-8">
      <div className="flex items-center justify-between">
        <img src={logoFull} alt="SCsync" className="h-14 w-auto" />
        <Link to="/" className="text-sm font-semibold text-brand-ink hover:underline">
          ← Voltar ao CRM
        </Link>
      </div>
      <PageHeader badge="Styleguide" aux="SCsync CRM" title="Paleta & componentes de UI" subtitle="Laranja, preto e branco · Manrope · raios grandes · pílulas · cards translúcidos · hachurado." />

      <Card className="p-6">
        <CardHeader title="Paleta (tokens em src/styles/tokens.css)" />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {TOKENS.map(([t, d]) => (
            <div key={t} className="flex items-center gap-3 rounded-[18px] border border-line bg-white p-3">
              <span className="h-11 w-11 shrink-0 rounded-full border border-line" style={{ background: `var(${t})` }} />
              <div className="min-w-0 leading-tight">
                <p className="truncate font-mono text-xs font-semibold text-ink">{t}</p>
                <p className="text-[11px] text-muted">{d}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-5 mb-2 text-xs font-bold tracking-[0.08em] text-muted uppercase">Escala do funil (Contato → Fechado)</p>
        <div className="flex overflow-hidden rounded-full">
          {STAGES.map((s) => (
            <div key={s} className="h-8 flex-1" style={{ background: `var(${s})` }} title={s} />
          ))}
        </div>
        <p className="mt-5 mb-2 text-xs font-bold tracking-[0.08em] text-muted uppercase">Logo</p>
        <div className="flex items-center gap-4">
          <img src={logoMark} alt="" className="h-10 w-auto" />
          <span className="rounded-[18px] bg-dark-950 p-3">
            <span className="block rounded-[12px] bg-white px-3 py-2">
              <img src={logoFull} alt="" className="h-10 w-auto" />
            </span>
          </span>
        </div>
      </Card>

      <Card className="p-6">
        <CardHeader title="Tipografia (Manrope)" />
        <div className="mt-4 flex flex-col gap-2">
          <p className="text-[36px] leading-tight font-semibold tracking-[-0.02em] text-ink">Título de página 36 / 600</p>
          <p className="text-lg font-semibold text-ink">Título de card 18 / 600</p>
          <p className="text-sm text-body">Texto corrido 14 / 400 — a gráfica recebe pedidos pelo WhatsApp e controla no caderno.</p>
          <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Label caixa-alta 11 / 700</p>
          <p className="text-[34px] leading-none font-semibold tracking-[-0.02em] text-ink">
            <span className="text-lg font-medium text-muted">R$ </span>1.396<span className="text-base font-light text-muted">/mês</span>
          </p>
        </div>
      </Card>

      <Card className="flex flex-col gap-5 p-6">
        <CardHeader title="Botões, ícones, badges e chips" />
        <div className="flex flex-wrap items-center gap-2">
          <Button>
            <Plus size={16} /> Primário
          </Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="dark">Escuro</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">
            <Trash2 size={15} /> Perigo
          </Button>
          <Button size="sm">Pequeno</Button>
          <Button size="lg">Grande</Button>
          <Button disabled>Desabilitado</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <IconButton label="Notificações">
            <Bell size={18} />
          </IconButton>
          <IconButton label="Pequeno" size="sm">
            <Plus size={14} />
          </IconButton>
          <span className="rounded-full bg-dark-950 p-2">
            <IconButton label="Escuro" tone="dark" size="sm">
              <Plus size={14} />
            </IconButton>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">brand</Badge>
          <Badge tone="soft">soft</Badge>
          <Badge tone="dark">
            <Sparkles size={10} /> Dossiê IA
          </Badge>
          <Badge tone="muted">muted</Badge>
          <Badge tone="outline">outline</Badge>
          <Badge tone="hatch">Rascunho pronto</Badge>
          <Badge tone="warning">Vence em 30 dias</Badge>
          <Badge tone="danger">Perdido</Badge>
          <Badge tone="dark" caps>
            Funil comercial · gráficas
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip active={chip} onClick={() => setChip(!chip)}>
            Chip ativo (clique)
          </Chip>
          <Chip>Chip</Chip>
          <Pill color="var(--stage-3)">Pill com bolinha</Pill>
        </div>
      </Card>

      <KpiRow>
        <KpiCard label="KPI padrão" icon={<CalendarCheck size={17} />} value={12} caption="+3 nesta semana" />
        <KpiCard label="KPI escuro" icon={<Wallet size={17} />} tone="dark" prefix="R$" value="1.695" unit="/mês" caption="MRR" />
        <KpiCard label="KPI aviso" icon={<Bell size={17} />} tone="warning" highlight value={2} unit="em 30 dias" caption="Fidelidade a vencer" />
        <KpiCard label="KPI alerta" icon={<Bell size={17} />} tone="danger" value={3} caption="Chamados > 48 h" />
      </KpiRow>

      <Card className="flex flex-col gap-5 p-6">
        <CardHeader title="Formulários, filtros e abas" />
        <Tabs
          label="Exemplo"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'a', label: 'Aba ativa', count: 4 },
            { id: 'b', label: 'Outra aba' },
            { id: 'c', label: 'Com badge', badge: <span className="rounded-full bg-dark-950 px-1.5 py-px text-[10px] font-bold text-white">IA</span> },
          ]}
        />
        <FilterBar info="Exibindo 3 de 10 registros">
          <SearchInput value={q} onChange={setQ} placeholder="Buscar…" />
          <FilterSelect label="Status" value={sel} onChange={setSel} options={[{ value: 'a', label: 'Ativo' }]} />
        </FilterBar>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <TextField label="Campo de texto" placeholder="Digite…" />
          <SelectField label="Seleção" options={[{ value: '1', label: 'Profissional' }]} />
          <TextField label="Data" type="date" />
          <TextArea className="sm:col-span-3" label="Área de texto" placeholder="Observações da visita…" />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card className="flex flex-col gap-4 p-6">
          <CardHeader title="Hachurado, avatares e skeleton" />
          <HatchBar value={62} label="Capacidade 62%" />
          <HatchBar value={140} label="Capacidade 140%" />
          <div className="flex items-center gap-4">
            <Avatar name="Patrícia Nogueira" size={40} />
            <AvatarStack names={['Patrícia Nogueira', 'Diego Martins', 'Renata Alves', 'Lucas Ferraz', 'Felipe Rocha', 'Bruna Teixeira']} />
          </div>
          <Skeleton className="h-16" />
        </Card>
        <Card className="flex flex-col gap-4 p-6">
          <CardHeader title="Estado vazio, modal e aviso" />
          <EmptyState compact title="Nenhum registro" description="Card hachurado de estado vazio." />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setModal(true)}>
              Abrir modal
            </Button>
            <Button variant="secondary" onClick={() => setConfirm(true)}>
              Confirmar exclusão
            </Button>
            <Button variant="secondary" onClick={() => toast('Aviso de exemplo', 'Toast escuro com ícone laranja.')}>
              Mostrar toast
            </Button>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <CardHeader title="Tabela" />
        <Table
          caption="Exemplo"
          rowKey={(r) => r.id}
          rows={[
            { id: '1', name: 'Gráfica Exemplo A', plan: 'Profissional', value: 'R$ 399/mês' },
            { id: '2', name: 'Gráfica Exemplo B', plan: 'Básico', value: 'R$ 249/mês' },
          ]}
          columns={[
            { key: 'n', header: 'Gráfica', render: (r) => <span className="font-semibold text-ink">{r.name}</span> },
            { key: 'p', header: 'Plano', render: (r) => <Badge tone="soft">{r.plan}</Badge> },
            { key: 'v', header: 'Valor', render: (r) => <span className="font-bold text-money">{r.value}</span> },
          ]}
        />
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title="Modal de exemplo" footer={<Button onClick={() => setModal(false)}>Ok</Button>}>
        <p className="px-6 py-5 text-sm">Modal centralizado sobre fundo escurecido com blur, raio de 24 px.</p>
      </Modal>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Excluir registro" message="Tem certeza? Esta ação não pode ser desfeita." onConfirm={() => toast('Excluído (exemplo)', undefined, 'info')} />
      <Toaster />
    </div>
  )
}
