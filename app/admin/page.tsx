import { redirect } from "next/navigation"
import { ShieldCheck } from "lucide-react"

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
          <CardTitle>Panel admin</CardTitle>
          <CardDescription>
            Modul admin akan memisahkan verifikasi pembayaran dan persetujuan payout.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
            <ShieldCheck className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Belum ada antrean admin.
            </p>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
