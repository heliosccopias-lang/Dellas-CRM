import { createBrowserRouter, Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useStore } from '../store'
import { AppLayout } from './AppLayout'
import { Placeholder } from '../features/Placeholder'
import { LoginPage } from '../features/auth/LoginPage'
import { PipelinePage } from '../features/pipeline/PipelinePage'
import { PrintShopsPage } from '../features/print-shops/PrintShopsPage'
import { ProspectingPage } from '../features/prospecting/ProspectingPage'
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
      { path: 'prospeccao', element: <ProspectingPage /> },
      { path: 'crm', element: <PipelinePage /> },
      { path: 'propostas', element: <PipelinePage key="propostas" proposalsOnly /> },
      { path: 'graficas', element: <PrintShopsPage /> },
      { path: 'pos-venda', element: <Placeholder title="Assinaturas & Pós-Venda" badge="Pós-venda" /> },
      { path: 'chamados', element: <Placeholder title="Chamados de Suporte" badge="Pós-venda" /> },
      { path: 'gestao', element: <Placeholder title="Painel de Gestão Comercial" badge="Exclusivo gestor comercial" /> },
      { path: 'atividades', element: <Placeholder title="Atividades Comerciais" badge="Agenda comercial" /> },
      { path: 'configuracoes', element: <Placeholder title="Configurações" badge="Sistema" /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
