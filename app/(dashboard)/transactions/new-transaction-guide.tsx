"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Info, Plus, Store, X } from "lucide-react"

import { Button } from "@/components/ui/button"

type NewTransactionGuideProps = {
  role: string
}

export function NewTransactionGuide({ role }: NewTransactionGuideProps) {
  const [isOpen, setIsOpen] = useState(false)
  const canCreateSellerInvoice =
    role === "buyer_seller" || role === "admin" || role === "super_admin"

  return (
    <>
      <Button type="button" onClick={() => setIsOpen(true)}>
        <Plus />
        Baru
      </Button>
      {isOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/20 px-4 backdrop-blur-sm">
          <div
            aria-labelledby="transaction-guide-title"
            aria-modal="true"
            className="w-full max-w-lg rounded-md border bg-card p-5 shadow-lg"
            role="dialog"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="mb-2 inline-flex items-center gap-2 rounded-md border bg-background px-2 py-1 text-xs text-muted-foreground">
                  <Info className="size-3 text-primary" />
                  Panduan Singkat
                </p>
                <h2
                  id="transaction-guide-title"
                  className="text-lg font-semibold"
                >
                  Pilih cara membuat transaksi
                </h2>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Tutup panduan"
                onClick={() => setIsOpen(false)}
              >
                <X />
              </Button>
            </div>

            <div className="mt-5 grid gap-3">
              <div className="rounded-md border bg-background p-4">
                <h3 className="font-medium">Sebagai pembeli</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Pembeli dapat membuat transaksi dan menginformasikan seller
                  untuk menerima atau melanjutkan proses sesuai kesepakatan.
                </p>
                <Button asChild className="mt-4">
                  <Link href="/transactions/new?mode=buyer">
                    Lanjut sebagai pembeli
                    <ArrowRight />
                  </Link>
                </Button>
              </div>

              {canCreateSellerInvoice ? (
                <div className="rounded-md border bg-background p-4">
                  <h3 className="font-medium">Sebagai seller</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Seller dapat membuat invoice tanpa memilih pembeli terlebih
                    dahulu, lalu membagikan link pembayaran ke WhatsApp atau
                    menyalinnya.
                  </p>
                  <Button asChild variant="outline" className="mt-4">
                    <Link href="/transactions/new?mode=seller">
                      Buat invoice
                      <Store />
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="rounded-md border bg-secondary/40 p-4">
                  <h3 className="font-medium">Ingin membuat invoice seller?</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Ajukan buyer & seller di Pengaturan agar Anda bisa membuat
                    invoice dan membagikan link kepada pembeli.
                  </p>
                  <Button asChild variant="outline" className="mt-4">
                    <Link href="/settings">
                      Buka Pengaturan
                      <ArrowRight />
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
