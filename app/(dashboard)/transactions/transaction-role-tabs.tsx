"use client"

import { useState } from "react"
import Link from "next/link"
import { ReceiptText } from "lucide-react"

import { Button } from "@/components/ui/button"

type TransactionListItem = {
  id: string
  code: string
  title: string
  feeAmount: bigint
  totalAmount: bigint
  status: string
}

type TransactionRoleTabsProps = {
  buyerTransactions: TransactionListItem[]
  sellerTransactions: TransactionListItem[]
}

function formatRupiah(value: bigint) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value)
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ")
}

function TransactionList({
  transactions,
  emptyLabel,
  roleLabel,
}: {
  transactions: TransactionListItem[]
  emptyLabel: string
  roleLabel: string
}) {
  if (transactions.length === 0) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
        <ReceiptText className="size-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{emptyLabel}</p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-md border">
      {transactions.map((transaction) => (
        <Link
          key={transaction.id}
          href={`/transactions/${transaction.id}`}
          className="grid gap-3 border-b p-4 transition-colors last:border-b-0 hover:bg-secondary/50 md:grid-cols-[1fr_auto]"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate font-medium">{transaction.title}</h3>
              <span className="rounded-md bg-secondary px-2 py-0.5 text-xs capitalize text-secondary-foreground">
                {formatStatus(transaction.status)}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {transaction.code} · {roleLabel}
            </p>
          </div>
          <div className="grid gap-1 text-sm md:text-right">
            <span className="font-medium">
              {formatRupiah(transaction.totalAmount)}
            </span>
            <span className="text-xs text-muted-foreground">
              Fee {formatRupiah(transaction.feeAmount)}
            </span>
          </div>
        </Link>
      ))}
    </div>
  )
}

export function TransactionRoleTabs({
  buyerTransactions,
  sellerTransactions,
}: TransactionRoleTabsProps) {
  const [activeRole, setActiveRole] = useState<"buyer" | "seller">("buyer")
  const isBuyer = activeRole === "buyer"

  return (
    <div className="grid gap-4">
      <div className="flex w-fit rounded-md border bg-background p-1">
        <Button
          type="button"
          variant={isBuyer ? "secondary" : "ghost"}
          size="sm"
          onClick={() => setActiveRole("buyer")}
        >
          Sebagai pembeli ({buyerTransactions.length})
        </Button>
        <Button
          type="button"
          variant={!isBuyer ? "secondary" : "ghost"}
          size="sm"
          onClick={() => setActiveRole("seller")}
        >
          Sebagai seller ({sellerTransactions.length})
        </Button>
      </div>
      {isBuyer ? (
        <TransactionList
          transactions={buyerTransactions}
          roleLabel="Pembeli (buyer)"
          emptyLabel="Belum ada transaksi sebagai pembeli."
        />
      ) : (
        <TransactionList
          transactions={sellerTransactions}
          roleLabel="Penjual (seller)"
          emptyLabel="Belum ada transaksi sebagai seller."
        />
      )}
    </div>
  )
}
