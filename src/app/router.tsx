import { createBrowserRouter, Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useStore } from '../store'
import { AppLayout } from './AppLayout'
import { LoginPage } from '../features/auth/LoginPage'
import { PipelinePage } from '../features/pipeline/PipelinePage'
import { PrintShopsPage } from '../features/print-shops/PrintShopsPage'
import { ProspectingPage } from '../features/prospecting/ProspectingPage'
import { PostSalesPage } from '../features/post-sales/PostSalesPage'
import { ManagementPage } from '../features/management/ManagementPage'
import { ActivitiesPage } from '../features/activities/ActivitiesPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { StyleguidePage } from '../features/styleguide/StyleguidePage'
import { DashboardPage } from '../features/dashboard/DashboardPage'

function RequireAuth({ children }: { children: ReactNode }) {
  const loggedIn = useStore((s) => s.loggedIn)
  return loggedIn ? <>{children}</> : <Navigate to="/login" replace />
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/styleguide', element: <StyleguidePage /> },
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
      { path: 'pos-venda', element: <PostSalesPage mode="assinaturas" /> },
      { path: 'chamados', element: <PostSalesPage mode="chamados" /> },
      { path: 'gestao', element: <ManagementPage /> },
      { path: 'atividades', element: <ActivitiesPage /> },
      { path: 'configuracoes', element: <SettingsPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
