import { CircleCheck, CircleHelp, CircleX, Users } from 'lucide-react'
import { StatCard } from '@/shared/components/stat-card'
import { formatCount, RSVP_STATUS_LABELS, type RsvpSummary } from '../rsvp.schema'

/**
 * Registered guests and confirmed people, counted separately (PRD §9). Used on the guest page
 * and the dashboard, only once there are guests.
 */
export function RsvpSummaryCards({
  summary,
  showPending = true,
}: {
  summary: RsvpSummary
  /** The dashboard leaves "Belum menjawab" out (its guest table shows who answered). */
  showPending?: boolean
}) {
  return (
    <div
      className={
        showPending
          ? 'grid grid-cols-2 gap-3 lg:grid-cols-4'
          : 'grid grid-cols-2 gap-3 lg:grid-cols-3'
      }
    >
      <StatCard label="Tamu terdaftar" value={formatCount(summary.guests)} icon={Users} />
      <StatCard
        label={RSVP_STATUS_LABELS.attending}
        value={formatCount(summary.attendingPeople)}
        description={`orang · dari ${formatCount(summary.attending)} tamu`}
        icon={CircleCheck}
      />
      <StatCard
        label={RSVP_STATUS_LABELS.declined}
        value={formatCount(summary.declined)}
        description="tamu"
        icon={CircleX}
      />
      {showPending ? (
        <StatCard
          label={RSVP_STATUS_LABELS.pending}
          value={formatCount(summary.pending)}
          description="tamu"
          icon={CircleHelp}
        />
      ) : null}
    </div>
  )
}
