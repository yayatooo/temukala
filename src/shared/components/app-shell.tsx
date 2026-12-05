// Layout for the admin platform and customer dashboard, based on the shadcn `sidebar-08`
// block (inset sidebar): sidebar + inset content panel on desktop, sheet on mobile.
import { Link, type LinkOptions } from '@tanstack/react-router'
import { ChevronsUpDown, LogOut, type LucideIcon } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import { BrandLogo } from '@/shared/components/brand-logo'
import { Avatar, AvatarFallback } from '@/shared/ui/avatar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/shared/ui/breadcrumb'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { Separator } from '@/shared/ui/separator'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/shared/ui/sidebar'

export type AppShellNavItem = {
  label: string
  icon: LucideIcon
  /** Build with `linkOptions({ to, params })` from @tanstack/react-router. */
  link: LinkOptions
  /** Only mark active on an exact path match (use for a section's home link). */
  exact?: boolean
}

export type AppShellBreadcrumb = {
  label: string
  /** Omit for the current page (last item). */
  link?: LinkOptions
}

export type AppShellUser = {
  name: string
  email: string
}

type AppShellProps = {
  /** Shown under the logo, e.g. "Admin" or "Dashboard". */
  sectionLabel: string
  homeLink: LinkOptions
  navItems: AppShellNavItem[]
  /** Low-emphasis links pinned to the bottom of the sidebar (e.g. help). */
  secondaryNavItems?: AppShellNavItem[]
  breadcrumbs?: AppShellBreadcrumb[]
  user?: AppShellUser
  onSignOut?: () => void
  children: ReactNode
}

export function AppShell({
  sectionLabel,
  homeLink,
  navItems,
  secondaryNavItems,
  breadcrumbs,
  user,
  onSignOut,
  children,
}: AppShellProps) {
  return (
    <SidebarProvider>
      <Sidebar variant="inset">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild className="h-auto py-2">
                <Link {...homeLink}>
                  <span className="grid gap-1.5">
                    <BrandLogo className="h-5" />
                    <span className="text-xs font-medium text-muted-foreground">
                      {sectionLabel}
                    </span>
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Menu</SidebarGroupLabel>
            <SidebarGroupContent>
              <NavLinks items={navItems} />
            </SidebarGroupContent>
          </SidebarGroup>
          {secondaryNavItems?.length ? (
            <SidebarGroup className="mt-auto">
              <SidebarGroupContent>
                <NavLinks items={secondaryNavItems} size="sm" />
              </SidebarGroupContent>
            </SidebarGroup>
          ) : null}
        </SidebarContent>
        {user ? (
          <SidebarFooter>
            <NavUser user={user} onSignOut={onSignOut} />
          </SidebarFooter>
        ) : null}
      </Sidebar>

      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 px-4 md:h-16">
          <SidebarTrigger className="-ml-1 pointer-coarse:size-11" />
          {breadcrumbs?.length ? (
            <>
              <Separator
                orientation="vertical"
                className="mr-2 data-vertical:h-4 data-vertical:self-auto"
              />
              <ShellBreadcrumbs items={breadcrumbs} />
            </>
          ) : null}
        </header>
        <div className="flex-1 px-4 pb-10 md:px-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}

function NavLinks({ items, size }: { items: AppShellNavItem[]; size?: 'sm' }) {
  const { setOpenMobile } = useSidebar()

  return (
    <SidebarMenu>
      {items.map((item) => (
        <SidebarMenuItem key={item.label}>
          <SidebarMenuButton
            asChild
            size={size === 'sm' ? 'sm' : 'default'}
            className="h-9 pointer-coarse:h-11 data-[status=active]:bg-sidebar-accent data-[status=active]:font-medium data-[status=active]:text-sidebar-accent-foreground"
          >
            <Link
              {...item.link}
              activeOptions={{ exact: item.exact ?? false, includeSearch: false }}
              onClick={() => setOpenMobile(false)}
            >
              <item.icon aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  )
}

function NavUser({ user, onSignOut }: { user: AppShellUser; onSignOut?: () => void }) {
  const { isMobile } = useSidebar()
  const initials = getInitials(user.name)

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <UserIdentity name={user.name} email={user.email} initials={initials} />
              <ChevronsUpDown className="ml-auto size-4" aria-hidden="true" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? 'bottom' : 'right'}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5">
                <UserIdentity name={user.name} email={user.email} initials={initials} />
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onSignOut} disabled={!onSignOut}>
              <LogOut aria-hidden="true" />
              Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

function UserIdentity({
  name,
  email,
  initials,
}: {
  name: string
  email: string
  initials: string
}) {
  return (
    <>
      <Avatar className="size-8 rounded-lg">
        <AvatarFallback className="rounded-lg bg-secondary text-xs font-semibold text-secondary-foreground">
          {initials}
        </AvatarFallback>
      </Avatar>
      <span className="grid min-w-0 flex-1 text-left text-sm leading-tight">
        <span className="truncate font-medium">{name}</span>
        <span className="truncate text-xs text-muted-foreground">{email}</span>
      </span>
    </>
  )
}

function ShellBreadcrumbs({ items }: { items: AppShellBreadcrumb[] }) {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <Fragment key={item.label}>
              <BreadcrumbItem className={isLast ? undefined : 'hidden md:block'}>
                {item.link && !isLast ? (
                  <BreadcrumbLink asChild>
                    <Link {...item.link}>{item.label}</Link>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage>{item.label}</BreadcrumbPage>
                )}
              </BreadcrumbItem>
              {isLast ? null : <BreadcrumbSeparator className="hidden md:block" />}
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const first = words[0]?.[0] ?? ''
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? '') : ''
  return (first + last).toUpperCase()
}
