import Link from "next/link"
import {
  Banknote,
  CircleGauge,
  HandCoins,
  LifeBuoy,
  LogOut,
  ReceiptText,
  Settings,
  ShieldCheck,
} from "lucide-react"

import { signOut } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { getCurrentProfile } from "@/lib/profile"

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

function formatRole(role: string | undefined) {
  if (role === "buyer_seller") {
    return "buyer & seller"
  }

  return role?.replace("_", " ") ?? "buyer"
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const claims = await requireUser()
  const profile = await getCurrentProfile(claims)
  const displayName = profile?.fullName ?? profile?.email ?? claims.email ?? "User"
  const displayRole = formatRole(profile?.role)

  return (
    <div className="min-h-svh bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r bg-card lg:block">
        <div className="flex h-16 items-center border-b px-6">
          <Link href="/dashboard" className="font-semibold">
            Rekber Mufakat
          </Link>
        </div>
        <nav className="grid gap-1 p-3">
          {navigation.map((item) => {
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
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur lg:px-8">
          <nav className="flex min-w-0 gap-1 overflow-x-auto lg:hidden">
            {navigation.map((item) => {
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
          <div className="hidden min-w-0 lg:block">
            <p className="truncate text-sm font-semibold">{displayName}</p>
            <p className="text-xs capitalize text-muted-foreground">
              {displayRole}
            </p>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="outline" size="sm">
              <LogOut />
              Keluar
            </Button>
          </form>
        </header>
        <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
