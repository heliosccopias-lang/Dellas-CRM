import { useNavigate } from 'react-router-dom'
import { Button, Card } from '../../components/ui'
import { useStore } from '../../store'

export function LoginPage() {
  const login = useStore((s) => s.login)
  const navigate = useNavigate()
  return (
    <div className="flex min-h-full items-center justify-center p-6">
      <Card className="p-8">
        <Button
          onClick={() => {
            login('t1')
            navigate('/')
          }}
        >
          Entrar no sistema →
        </Button>
      </Card>
    </div>
  )
}
