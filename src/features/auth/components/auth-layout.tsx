import type { ReactNode } from 'react'
import { BrandLogo } from '@/shared/components/brand-logo'

type AuthLayoutProps = {
  title: string
  description?: string
  children: ReactNode
}

/** Centered card for the sign-in and set-password pages. */
export function AuthLayout({ title, description, children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 px-4 py-10">
      <BrandLogo className="h-7" />
      <section className="w-full max-w-sm space-y-6 rounded-xl bg-card p-6 ring-1 ring-foreground/10">
        <div className="space-y-1">
          <h1 className="text-xl leading-[1.3] font-bold tracking-tight text-foreground">
            {title}
          </h1>
          {description ? (
            <p className="text-sm text-pretty text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {children}
      </section>
    </main>
  )
}
