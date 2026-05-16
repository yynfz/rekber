import { redirect } from "next/navigation"
import { ShieldCheck, Store } from "lucide-react"

import { approveBuyerSellerClaim } from "@/app/actions/admin"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { requireUser } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { UserRole } from "@/prisma/generated/client/client"

const adminRoles = new Set<UserRole>([UserRole.admin, UserRole.super_admin])

export default async function AdminPage() {
  const claims = await requireUser()
  const profile = await prisma.profile.findUnique({
    where: {
      id: claims.sub,
    },
    select: {
      role: true,
    },
  })

  if (!profile || !adminRoles.has(profile.role)) {
    redirect("/dashboard")
  }

  const pendingBuyerSellers = await prisma.profile.findMany({
    where: {
      role: UserRole.buyer_seller,
      isVerified: false,
    },
    orderBy: {
      updatedAt: "asc",
    },
    select: {
      id: true,
      fullName: true,
      username: true,
      email: true,
      updatedAt: true,
    },
  })

  return (
    <main className="mx-auto grid min-h-svh w-full max-w-6xl gap-6 px-4 py-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Admin</h1>
        <p className="text-sm text-muted-foreground">
          Operasi sensitif untuk verifikasi, payout, dan resolusi.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Verifikasi buyer & seller</CardTitle>
          <CardDescription>
            Tinjau akun yang mengajukan akses seller sebelum dianggap
            terverifikasi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pendingBuyerSellers.length > 0 ? (
            <div className="overflow-hidden rounded-md border">
              {pendingBuyerSellers.map((pendingProfile) => (
                <div
                  key={pendingProfile.id}
                  className="grid gap-4 border-b p-4 last:border-b-0 md:grid-cols-[1fr_auto]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Store className="size-4 text-primary" />
                      <h3 className="font-medium">
                        {pendingProfile.fullName ??
                          pendingProfile.username ??
                          pendingProfile.email ??
                          "Akun tanpa nama"}
                      </h3>
                      <span className="rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                        Menunggu verifikasi
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {pendingProfile.username
                        ? `@${pendingProfile.username}`
                        : "Username belum dibuat"}
                      {pendingProfile.email ? ` · ${pendingProfile.email}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Diajukan/diubah {pendingProfile.updatedAt.toLocaleString("id-ID")}
                    </p>
                  </div>
                  <form action={approveBuyerSellerClaim}>
                    <input
                      name="profileId"
                      type="hidden"
                      value={pendingProfile.id}
                    />
                    <Button type="submit">
                      <ShieldCheck />
                      Setujui
                    </Button>
                  </form>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
              <ShieldCheck className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Belum ada pengajuan buyer & seller.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
