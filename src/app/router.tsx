import { createBrowserRouter, Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useStore } from '../store'
import { AppLayout } from './AppLayout'
import { Placeholder } from '../features/Placeholder'
import { LoginPage } from '../features/auth/LoginPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'

function RequireAuth({ children }: { children: ReactNode }) {
  const loggedIn = useStore((s) => s.loggedIn)
  return loggedIn ? <>{children}</> : <Navigate to="/login" replace />
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'prospeccao', element: <Placeholder title="Prospecção de Gráficas" badge="Prospecção inteligente com IA" /> },
      { path: 'crm', element: <Placeholder title="CRM de Vendas — Agenda Fit" badge="Funil comercial · gráficas" /> },
      { path: 'propostas', element: <Placeholder title="Propostas" badge="Funil comercial · gráficas" /> },
      { path: 'graficas', element: <Placeholder title="Gráficas & Contas" badge="Gestão unificada de gráficas" /> },
      { path: 'pos-venda', element: <Placeholder title="Assinaturas & Pós-Venda" badge="Pós-venda" /> },
      { path: 'chamados', element: <Placeholder title="Chamados de Suporte" badge="Pós-venda" /> },
      { path: 'gestao', element: <Placeholder title="Painel de Gestão Comercial" badge="Exclusivo gestor comercial" /> },
      { path: 'atividades', element: <Placeholder title="Atividades Comerciais" badge="Agenda comercial" /> },
      { path: 'configuracoes', element: <Placeholder title="Configurações" badge="Sistema" /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
