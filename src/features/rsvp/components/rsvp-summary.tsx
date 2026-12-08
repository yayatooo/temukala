import { CircleCheck, CircleHelp, CircleX, Users } from 'lucide-react'
import { StatCard } from '@/shared/components/stat-card'
import { RSVP_STATUS_LABELS, type RsvpSummary } from '../rsvp.schema'
import { formatCount, formatPeople } from './rsvp-labels'

/**
 * Registered guests and confirmed people, counted separately (PRD §9). Used on the guest page
 * and the dashboard.
 */
export function RsvpSummaryCards({ summary }: { summary: RsvpSummary }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="Tamu terdaftar" value={formatCount(summary.guests)} icon={Users} />
      <StatCard
        label={RSVP_STATUS_LABELS.attending}
        value={formatPeople(summary.attendingPeople)}
        description={`dari ${formatCount(summary.attending)} tamu`}
        icon={CircleCheck}
      />
      <StatCard
        label={RSVP_STATUS_LABELS.declined}
        value={formatCount(summary.declined)}
        description="tamu"
        icon={CircleX}
      />
      <StatCard
        label={RSVP_STATUS_LABELS.pending}
        value={formatCount(summary.pending)}
        description="tamu"
        icon={CircleHelp}
      />
    </div>
  )
}
