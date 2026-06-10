import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "World Cup 2026 Country Draft",
  description: "友達同士で遊ぶ2026年ワールドカップ国ドラフトアプリ"
}

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  )
}
