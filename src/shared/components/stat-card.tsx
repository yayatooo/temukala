import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '@/shared/ui/card'

type StatCardProps = {
  label: string
  value: ReactNode
  /** Short context under the value, e.g. "97 orang". */
  description?: string
  icon?: LucideIcon
}

export function StatCard({ label, value, description, icon: Icon }: StatCardProps) {
  return (
    <Card className="gap-3 px-5 py-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {Icon ? (
          <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : null}
      </div>
      <p className="text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
        {value}
      </p>
      {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
    </Card>
  )
}
