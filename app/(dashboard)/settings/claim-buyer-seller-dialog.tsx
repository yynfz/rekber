"use client"

import { useState } from "react"
import { Store, X } from "lucide-react"
import { useFormStatus } from "react-dom"

import { claimSellerRole } from "@/app/actions/profile"
import { Button } from "@/components/ui/button"

function ConfirmButton() {
  const { pending } = useFormStatus()

  return (
    <Button type="submit" disabled={pending}>
      <Store />
      {pending ? "Mengirim..." : "Ya, ajukan"}
    </Button>
  )
}

export function ClaimBuyerSellerDialog() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(true)}
      >
        <Store />
        Ajukan sebagai penjual (seller)
      </Button>
      {isOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-foreground/20 px-4 backdrop-blur-sm"
          role="presentation"
        >
          <div
            aria-labelledby="claim-buyer-seller-title"
            aria-modal="true"
            className="w-full max-w-md rounded-md border bg-card p-5 shadow-lg"
            role="dialog"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="claim-buyer-seller-title"
                  className="text-lg font-semibold"
                >
                  Ajukan akun pembeli (buyer) & penjual (seller)?
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Akun Anda tetap bisa membeli, dan akan diajukan agar dapat
                  berperan sebagai penjual (seller). Pengajuan ini menunggu persetujuan
                  admin sebelum seller dianggap terverifikasi.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Tutup dialog"
                onClick={() => setIsOpen(false)}
              >
                <X />
              </Button>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
              >
                Batal
              </Button>
              <form action={claimSellerRole}>
                <ConfirmButton />
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
