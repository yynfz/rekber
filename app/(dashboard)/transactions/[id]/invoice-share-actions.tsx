"use client"

import { useMemo, useState } from "react"
import { Copy, MessageCircle } from "lucide-react"

import { Button } from "@/components/ui/button"

type InvoiceShareActionsProps = {
  code: string
  title: string
}

export function InvoiceShareActions({ code, title }: InvoiceShareActionsProps) {
  const [copied, setCopied] = useState(false)
  const invoiceUrl = useMemo(() => {
    if (typeof window === "undefined") {
      return `/invoice/${code}`
    }

    return new URL(`/invoice/${code}`, window.location.origin).toString()
  }, [code])
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Invoice Rekber Mufakat untuk ${title}: ${invoiceUrl}`,
  )}`

  async function copyInvoiceUrl() {
    await navigator.clipboard.writeText(invoiceUrl)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" onClick={copyInvoiceUrl}>
        <Copy />
        {copied ? "Tersalin" : "Salin link"}
      </Button>
      <Button asChild>
        <a href={whatsappUrl} target="_blank" rel="noreferrer">
          <MessageCircle />
          Bagikan WhatsApp
        </a>
      </Button>
    </div>
  )
}
