export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const brlNum = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const pct = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

export const formatBRL = (v: number) => brl.format(v)
export const formatNumber = (v: number) => brlNum.format(v)
export const formatPct = (v: number) => `${pct.format(v)}%`

export function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatRelative(iso: string, now = new Date()): string {
  const d = new Date(iso)
  const time = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((startOf(d) - startOf(now)) / 86400000)
  if (diff === 0) return `Hoje, ${time}`
  if (diff === 1) return `Amanhã, ${time}`
  if (diff === -1) return `Ontem, ${time}`
  return `${formatDate(iso)}, ${time}`
}

export function daysBetween(a: string | Date, b: string | Date): number {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000)
}

export function initials(name: string): string {
  const parts = name.replace(/^(Sr\.|Sra\.)\s*/, '').split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export function uid(prefix = ''): string {
  return prefix + Math.random().toString(36).slice(2, 9)
}
