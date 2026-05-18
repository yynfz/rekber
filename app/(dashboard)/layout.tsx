import Link from "next/link"
import {
  Banknote,
  CircleGauge,
  HandCoins,
  LifeBuoy,
  ReceiptText,
  Settings,
  ShieldCheck,
} from "lucide-react"

import { ProfileMenu } from "@/app/(dashboard)/profile-menu"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { getCurrentProfile } from "@/lib/profile"
import { getEffectiveRole, isAdminRole } from "@/lib/role-view"

const navigation = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: CircleGauge,
  },
  {
    href: "/transactions",
    label: "Transaksi",
    icon: ReceiptText,
  },
  {
    href: "/payments",
    label: "Pembayaran",
    icon: Banknote,
  },
  {
    href: "/payouts",
    label: "Payout",
    icon: HandCoins,
  },
  {
    href: "/disputes",
    label: "Sengketa",
    icon: LifeBuoy,
  },
  {
    href: "/settings",
    label: "Pengaturan",
    icon: Settings,
  },
  {
    href: "/admin",
    label: "Admin",
    icon: ShieldCheck,
  },
]

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const claims = await requireUser()
  const profile = await getCurrentProfile(claims)
  const displayName = profile?.fullName ?? profile?.email ?? claims.email ?? "User"
  const actualRole = profile?.role ?? "buyer"
  const effectiveRole = await getEffectiveRole(profile?.role)
  const canSwitchRole = isAdminRole(profile?.role)
  const visibleNavigation = navigation.filter(
    (item) => item.href !== "/admin" || canSwitchRole,
  )

  return (
    <div className="min-h-svh bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r bg-card lg:block">
        <div className="flex h-16 items-center border-b px-6">
          <Link href="/dashboard" className="font-semibold">
            Rekber Mufakat
          </Link>
        </div>
        <nav className="grid gap-1 p-3 pb-28">
          {visibleNavigation.map((item) => {
            const Icon = item.icon

            return (
              <Button
                key={item.href}
                asChild
                variant="ghost"
                className="justify-start"
              >
                <Link href={item.href}>
                  <Icon />
                  {item.label}
                </Link>
              </Button>
            )
          })}
        </nav>
        <div className="absolute inset-x-0 bottom-0 border-t p-3">
          <ProfileMenu
            displayName={displayName}
            actualRole={actualRole}
            effectiveRole={effectiveRole}
            canSwitchRole={canSwitchRole}
          />
        </div>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur lg:px-8">
          <nav className="flex min-w-0 gap-1 overflow-x-auto lg:hidden">
            {visibleNavigation.map((item) => {
              const Icon = item.icon

              return (
                <Button key={item.href} asChild variant="ghost" size="icon">
                  <Link href={item.href} aria-label={item.label}>
                    <Icon />
                  </Link>
                </Button>
              )
            })}
          </nav>
          <div className="hidden min-w-0 lg:block" />
          <div className="w-52">
            <ProfileMenu
              displayName={displayName}
              actualRole={actualRole}
              effectiveRole={effectiveRole}
              canSwitchRole={canSwitchRole}
            />
          </div>
        </header>
        <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
