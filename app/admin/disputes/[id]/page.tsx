import Link from "next/link"
import { notFound } from "next/navigation"
import { LifeBuoy } from "lucide-react"

import { markDisputeUnderReviewAction } from "@/app/actions/admin"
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

export default async function AdminDisputeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdmin()
  const { id } = await params
  const dispute = await prisma.dispute.findUnique({
    where: {
      id,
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

  if (!dispute) {
    notFound()
  }

  return (
    <main className="mx-auto grid min-h-svh w-full max-w-4xl gap-6 px-4 py-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">
          Detail sengketa
        </h1>
        <p className="text-sm text-muted-foreground">
          {dispute.transaction.code} · {dispute.transaction.title}
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LifeBuoy className="size-5 text-primary" />
            Sengketa {formatStatus(dispute.status)}
          </CardTitle>
          <CardDescription>
            Dibuka {dispute.createdAt.toLocaleString("id-ID")} oleh{" "}
            {dispute.opener.fullName ??
              dispute.opener.username ??
              dispute.opener.email}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <div className="rounded-md border bg-background p-4">
            <p className="text-xs uppercase text-muted-foreground">Alasan</p>
            <p className="mt-2 text-sm leading-6">{dispute.reason}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href={`/admin/transactions/${dispute.transaction.id}`}>
                Buka transaksi
              </Link>
            </Button>
            {dispute.status === DisputeStatus.open ? (
              <form action={markDisputeUnderReviewAction}>
                <input type="hidden" name="disputeId" value={dispute.id} />
                <Button type="submit">Tandai under review</Button>
              </form>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
