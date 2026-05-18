import Link from "next/link"
import { LifeBuoy, ReceiptText } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/prisma"
import { DisputeStatus } from "@/prisma/generated/client/client"

function formatStatus(status: string) {
  return status.replaceAll("_", " ")
}

export default async function AdminDisputesPage() {
  await requireAdmin()
  const disputes = await prisma.dispute.findMany({
    where: {
      status: {
        in: [DisputeStatus.open, DisputeStatus.under_review],
      },
    },
    orderBy: {
      createdAt: "asc",
    },
    include: {
      transaction: {
        select: {
          id: true,
          code: true,
          title: true,
          status: true,
        },
      },
      opener: {
        select: {
          fullName: true,
          username: true,
          email: true,
        },
      },
    },
  })

  return (
    <main className="mx-auto grid min-h-svh w-full max-w-6xl gap-6 px-4 py-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">
          Sengketa admin
        </h1>
        <p className="text-sm text-muted-foreground">
          Tinjau sengketa terbuka dan yang sedang diproses.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Daftar sengketa</CardTitle>
          <CardDescription>
            Sengketa yang membutuhkan perhatian admin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {disputes.length > 0 ? (
            <div className="overflow-hidden rounded-md border">
              {disputes.map((dispute) => (
                <div
                  key={dispute.id}
                  className="grid gap-4 border-b p-4 last:border-b-0 md:grid-cols-[1fr_auto]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <LifeBuoy className="size-4 text-primary" />
                      <h2 className="font-medium">
                        {dispute.transaction.title}
                      </h2>
                      <span className="rounded-md bg-secondary px-2 py-0.5 text-xs capitalize text-secondary-foreground">
                        {formatStatus(dispute.status)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {dispute.transaction.code} · Dibuka oleh{" "}
                      {dispute.opener.fullName ??
                        dispute.opener.username ??
                        dispute.opener.email}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                      {dispute.reason}
                    </p>
                  </div>
                  <Button asChild variant="outline">
                    <Link href={`/admin/disputes/${dispute.id}`}>Detail</Link>
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
              <ReceiptText className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Belum ada sengketa aktif.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
