import { PageHeader } from '../components/layout'
import { EmptyState } from '../components/ui'

export function Placeholder({ title, badge }: { title: string; badge: string }) {
  return (
    <>
      <PageHeader badge={badge} title={title} subtitle="Tela em construção." />
      <EmptyState title="Em construção" description="Esta tela será implementada nas próximas etapas." />
    </>
  )
}
