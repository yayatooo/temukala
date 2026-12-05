import { createFileRoute } from '@tanstack/react-router'
import { P1Review } from './-review/p1-review'

// TEMPORARY: `/` shows the P1 component review page until the real landing (M12).
export const Route = createFileRoute('/')({ component: P1Review })
