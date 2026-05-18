"use client"

import { useState } from "react"
import { Eye, X } from "lucide-react"

import { Button } from "@/components/ui/button"

type PaymentProofDialogProps = {
  title: string
  proofUrl: string
  proofPath: string | null
}

function isPdf(path: string | null, url: string) {
  const value = (path ?? url).split("?")[0]?.toLowerCase() ?? ""

  return value.endsWith(".pdf")
}

export function PaymentProofDialog({
  title,
  proofUrl,
  proofPath,
}: PaymentProofDialogProps) {
  const [isOpen, setIsOpen] = useState(false)
  const renderPdf = isPdf(proofPath, proofUrl)

  return (
    <>
      <Button type="button" size="sm" onClick={() => setIsOpen(true)}>
        <Eye />
        Lihat bukti
      </Button>
      {isOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-foreground/20 px-4 py-6 backdrop-blur-sm"
          role="presentation"
        >
          <div
            aria-labelledby="payment-proof-title"
            aria-modal="true"
            className="grid max-h-full w-full max-w-4xl gap-4 overflow-hidden rounded-md border bg-card p-5 shadow-lg"
            role="dialog"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="payment-proof-title" className="text-lg font-semibold">
                  Bukti pembayaran
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{title}</p>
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
            <div className="min-h-0 overflow-auto rounded-md border bg-background">
              {renderPdf ? (
                <iframe
                  title="Bukti pembayaran"
                  src={proofUrl}
                  className="h-[75vh] w-full"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={proofUrl}
                  alt="Bukti pembayaran"
                  className="mx-auto max-h-[75vh] w-auto max-w-full object-contain"
                />
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
