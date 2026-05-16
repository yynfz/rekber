"use client"

import { useMemo, useState } from "react"
import { Plus } from "lucide-react"
import { useFormStatus } from "react-dom"

import { createTransactionFormAction } from "@/app/actions/transactions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  FEE_PAYERS,
  MIN_TRANSACTION_AMOUNT,
  parseRupiahAmount,
  quoteFeeFromTiers,
  type FeePayerValue,
} from "@/lib/fee-core"

type TransactionFormProps = {
  error?: string
}

const feePayerLabels: Record<FeePayerValue, string> = {
  buyer: "Pembeli",
  seller: "Penjual",
  split: "Split",
}

const feePayerHelp: Record<FeePayerValue, string> = {
  buyer: "Pembeli membayar nominal transaksi ditambah seluruh biaya rekber.",
  seller: "Pembeli membayar nominal transaksi, biaya dipotong dari payout seller.",
  split: "Pembeli dan seller berbagi biaya rekber.",
}

function formatRupiah(value: bigint) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value)
}

function SubmitButton() {
  const { pending } = useFormStatus()

  return (
    <Button type="submit" className="w-full sm:w-fit" disabled={pending}>
      <Plus />
      {pending ? "Menyimpan..." : "Simpan transaksi"}
    </Button>
  )
}

export function TransactionForm({ error }: TransactionFormProps) {
  const [amountInput, setAmountInput] = useState("")
  const [feePayer, setFeePayer] = useState<FeePayerValue>("buyer")

  const preview = useMemo(() => {
    const amount = parseRupiahAmount(amountInput)

    if (!amount) {
      return {
        quote: null,
        error: null,
      }
    }

    try {
      return {
        quote: quoteFeeFromTiers(amount, feePayer),
        error: null,
      }
    } catch (previewError) {
      return {
        quote: null,
        error:
          previewError instanceof Error
            ? previewError.message
            : "Fee belum dapat dihitung.",
      }
    }
  }, [amountInput, feePayer])

  return (
    <form action={createTransactionFormAction} className="grid gap-5">
      {error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="grid gap-2">
        <Label htmlFor="title">Item Barang/Jasa</Label>
        <Input
          id="title"
          name="title"
          placeholder="iPhone 15 Pro 256GB"
          minLength={3}
          maxLength={160}
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="description">Deskripsi</Label>
        <Textarea
          id="description"
          name="description"
          placeholder="Kondisi barang, kelengkapan, dan kesepakatan pengiriman."
          maxLength={2000}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="amount">Nominal transaksi</Label>
          <Input
            id="amount"
            name="amount"
            inputMode="numeric"
            placeholder="250000"
            value={amountInput}
            onChange={(event) => setAmountInput(event.target.value)}
            required
          />
          <p className="text-xs text-muted-foreground">
            Minimum {formatRupiah(MIN_TRANSACTION_AMOUNT)}
          </p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="feePayer">Pembayar biaya</Label>
          <select
            id="feePayer"
            name="feePayer"
            value={feePayer}
            onChange={(event) => setFeePayer(event.target.value as FeePayerValue)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {FEE_PAYERS.map((value) => (
              <option key={value} value={value}>
                {feePayerLabels[value]}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            {feePayerHelp[feePayer]}
          </p>
        </div>
      </div>

      <div className="grid gap-3 rounded-md border bg-secondary/40 p-4">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm text-muted-foreground">Biaya rekber</span>
          <span className="text-sm font-medium">
            {preview.quote ? formatRupiah(preview.quote.feeAmount) : "-"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm text-muted-foreground">
            Dibayar pembeli
          </span>
          <span className="text-sm font-medium">
            {preview.quote ? formatRupiah(preview.quote.totalAmount) : "-"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm text-muted-foreground">
            Diterima seller
          </span>
          <span className="text-sm font-medium">
            {preview.quote
              ? formatRupiah(preview.quote.sellerReceivableAmount)
              : "-"}
          </span>
        </div>
        {preview.error ? (
          <p className="text-xs text-destructive">{preview.error}</p>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="sellerIdentifier">Penjual (seller)</Label>
          <Input
            id="sellerIdentifier"
            name="sellerIdentifier"
            placeholder="Email atau username penjual (seller)"
          />
          <p className="text-xs text-muted-foreground">
            Contoh: toko_botol123@gmail.com atau nama_toko. Kosongkan untuk membuat
            draft transaksi.
          </p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="deadlineAt">Deadline</Label>
          <Input id="deadlineAt" name="deadlineAt" type="datetime-local" />
        </div>
      </div>
      <SubmitButton />
    </form>
  )
}
