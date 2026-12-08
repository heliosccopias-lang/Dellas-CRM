import {
  Activity,
  BarChart3,
  Building2,
  FileText,
  Headset,
  KanbanSquare,
  LayoutDashboard,
  Repeat,
  Settings,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import type { NavigationTab } from '../types'

export interface NavItem {
  id: NavigationTab
  label: string
  path: string
  icon: LucideIcon
  badge?: string
}
export interface NavSection {
  id: string
  title: string
  items: NavItem[]
}

export const NAV: NavSection[] = [
  { id: 'principal', title: 'Principal', items: [{ id: 'dashboard', label: 'Painel de Controle', path: '/', icon: LayoutDashboard }] },
  {
    id: 'comercial',
    title: 'Comercial & Prospecção',
    items: [
      { id: 'prospecting', label: 'Prospecção', path: '/prospeccao', icon: Sparkles, badge: 'IA' },
      // Espaço reservado: o item "Google Maps Scraper" será adicionado aqui pelo prompt 02-google-maps-adaptado.md
      { id: 'crm_pipeline', label: 'CRM / Funil', path: '/crm', icon: KanbanSquare },
      { id: 'clients', label: 'Gráficas & Contas', path: '/graficas', icon: Building2 },
      { id: 'proposals', label: 'Propostas', path: '/propostas', icon: FileText },
    ],
  },
  {
    id: 'assinaturas',
    title: 'Assinaturas & Suporte',
    items: [
      { id: 'post_sales', label: 'Assinaturas & Pós-Venda', path: '/pos-venda', icon: Repeat },
      { id: 'tickets', label: 'Chamados de Suporte', path: '/chamados', icon: Headset },
    ],
  },
  {
    id: 'gestao',
    title: 'Gestão & Relatórios',
    items: [
      { id: 'management', label: 'Gestão de Vendas', path: '/gestao', icon: BarChart3 },
      { id: 'activities', label: 'Atividades Comerciais', path: '/atividades', icon: Activity },
    ],
  },
  { id: 'sistema', title: 'Sistema', items: [{ id: 'settings', label: 'Configurações', path: '/configuracoes', icon: Settings }] },
]
