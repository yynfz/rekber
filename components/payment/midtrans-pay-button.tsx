"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { CreditCard, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"

type SnapResult = Record<string, unknown>

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        options: {
          onSuccess?: (result: SnapResult) => void
          onPending?: (result: SnapResult) => void
          onError?: (result: SnapResult) => void
          onClose?: () => void
        },
      ) => void
    }
  }
}

type SnapResponse = {
  snapToken: string
  redirectUrl?: string | null
  snapJsUrl: string
}

function loadSnapScript(src: string, clientKey: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-midtrans-snap="true"]`,
    )

    if (existing) {
      if (window.snap) {
        resolve()
        return
      }

      existing.addEventListener("load", () => resolve(), { once: true })
      existing.addEventListener("error", () => reject(new Error("Snap.js gagal dimuat.")), {
        once: true,
      })
      return
    }

    const script = document.createElement("script")
    script.src = src
    script.async = true
    script.dataset.midtransSnap = "true"
    script.dataset.clientKey = clientKey
    script.addEventListener("load", () => resolve(), { once: true })
    script.addEventListener("error", () => reject(new Error("Snap.js gagal dimuat.")), {
      once: true,
    })
    document.body.appendChild(script)
  })
}

export function MidtransPayButton({
  transactionId,
  label = "Pay with Midtrans",
}: {
  transactionId: string
  label?: string
}) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [isPopupOpen, setIsPopupOpen] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null)
  const paymentInProgressRef = useRef(false)
  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY

  async function handlePay() {
    if (paymentInProgressRef.current) {
      setMessage("Popup Midtrans masih terbuka. Selesaikan atau tutup popup terlebih dahulu.")
      return
    }

    paymentInProgressRef.current = true
    setIsLoading(true)
    setIsPopupOpen(false)
    setMessage(null)

    function finishPopup(messageText: string) {
      paymentInProgressRef.current = false
      setIsLoading(false)
      setIsPopupOpen(false)
      setMessage(messageText)
      router.refresh()
    }

    try {
      if (!clientKey) {
        throw new Error("Midtrans client key belum dikonfigurasi.")
      }

      const response = await fetch("/api/payments/midtrans/snap", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ transactionId }),
      })
      const data = (await response.json()) as Partial<SnapResponse> & {
        error?: string
      }

      if (!response.ok || !data.snapToken || !data.snapJsUrl) {
        throw new Error(data.error ?? "Gagal membuat pembayaran Midtrans.")
      }

      setRedirectUrl(data.redirectUrl ?? null)
      await loadSnapScript(data.snapJsUrl, clientKey)

      if (!window.snap) {
        throw new Error("Midtrans Snap belum siap.")
      }

      setIsLoading(false)
      setIsPopupOpen(true)
      window.snap.pay(data.snapToken, {
        onSuccess: () => {
          finishPopup("Pembayaran selesai. Menunggu konfirmasi webhook Midtrans.")
        },
        onPending: () => {
          finishPopup("Pembayaran masih pending. Selesaikan instruksi dari Midtrans.")
        },
        onError: () => {
          finishPopup("Pembayaran gagal diproses oleh Midtrans.")
        },
        onClose: () => {
          finishPopup("Popup pembayaran ditutup.")
        },
      })
    } catch (error) {
      const messageText =
        error instanceof Error
          ? error.message
          : "Gagal membuka pembayaran Midtrans."

      if (messageText.includes("PopupInView")) {
        setIsLoading(false)
        setIsPopupOpen(true)
        setMessage("Popup Midtrans masih terbuka. Selesaikan atau tutup popup terlebih dahulu.")
        return
      }

      paymentInProgressRef.current = false
      setIsLoading(false)
      setIsPopupOpen(false)
      setMessage(
        error instanceof Error
          ? error.message
          : "Gagal membuka pembayaran Midtrans.",
      )
    }
  }

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        onClick={handlePay}
        disabled={isLoading || isPopupOpen}
      >
        {isLoading ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <CreditCard aria-hidden="true" />
        )}
        {isLoading
          ? "Membuka Midtrans..."
          : isPopupOpen
            ? "Popup Midtrans terbuka"
            : label}
      </Button>
      {message ? (
        <p className="text-sm text-muted-foreground">{message}</p>
      ) : null}
      {redirectUrl ? (
        <a
          href={redirectUrl}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Buka halaman pembayaran Midtrans
        </a>
      ) : null}
    </div>
  )
}
