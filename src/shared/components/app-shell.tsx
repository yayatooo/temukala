import { Link, type LinkProps } from '@tanstack/react-router'
import { cn } from 'cn'
import { type LucideIcon, Menu } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { BrandLogo } from '@/shared/components/brand-logo'
import { Button } from '@/shared/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'

export type AppShellNavItem = {
  label: string
  to: LinkProps['to']
  icon: LucideIcon
  /** Only mark active on an exact path match (use for the section's home link). */
  exact?: boolean
}

type AppShellProps = {
  /** Shown under the logo, e.g. "Admin" or "Dashboard". */
  sectionLabel: string
  navItems: AppShellNavItem[]
  /** Bottom of the sidebar, e.g. the signed-in user and a logout button. */
  footer?: ReactNode
  children: ReactNode
  className?: string
}

/** Layout for the admin platform and customer dashboard: sidebar on desktop, top bar + sheet on mobile. */
export function AppShell({ sectionLabel, navItems, footer, children, className }: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <div className={cn('flex min-h-svh bg-background', className)}>
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:flex">
        <SidebarBrand sectionLabel={sectionLabel} />
        <NavList items={navItems} label={sectionLabel} />
        {footer ? <div className="mt-auto border-t border-sidebar-border p-3">{footer}</div> : null}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-sidebar-border bg-sidebar px-2 md:hidden">
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Buka menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 gap-0 bg-sidebar p-0">
              <SheetTitle className="sr-only">Menu {sectionLabel}</SheetTitle>
              <SheetDescription className="sr-only">Navigasi utama</SheetDescription>
              <SidebarBrand sectionLabel={sectionLabel} />
              <NavList
                items={navItems}
                label={sectionLabel}
                onNavigate={() => setMobileNavOpen(false)}
              />
              {footer ? (
                <div className="mt-auto border-t border-sidebar-border p-3">{footer}</div>
              ) : null}
            </SheetContent>
          </Sheet>
          <BrandLogo className="h-5" />
        </header>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  )
}

function SidebarBrand({ sectionLabel }: { sectionLabel: string }) {
  return (
    <div className="flex h-16 flex-col justify-center gap-1 px-5">
      <BrandLogo className="h-5" />
      <span className="text-xs font-medium text-muted-foreground">{sectionLabel}</span>
    </div>
  )
}

type NavListProps = {
  items: AppShellNavItem[]
  label: string
  onNavigate?: () => void
}

function NavList({ items, label, onNavigate }: NavListProps) {
  return (
    <nav aria-label={label} className="flex flex-col gap-1 px-3 py-3">
      {items.map((item) => (
        <Link
          key={item.label}
          to={item.to}
          activeOptions={{ exact: item.exact ?? false }}
          onClick={onNavigate}
          className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-11 data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground"
        >
          <item.icon className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{item.label}</span>
        </Link>
      ))}
    </nav>
  )
}
