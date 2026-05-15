import type { Metadata } from "next"

import "./globals.css"

export const metadata: Metadata = {
  title: "Rekber Mufakat",
  description: "Rekber dan escrow transaksi online untuk Indonesia.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}
