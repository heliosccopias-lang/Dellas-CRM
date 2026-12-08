import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import { Button, Card, Toaster } from './components/ui'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Card className="m-8 p-8">
      <h1 className="text-3xl font-semibold text-ink">SCsync CRM</h1>
      <Button className="mt-4">Componentes prontos</Button>
    </Card>
    <Toaster />
  </StrictMode>,
)
