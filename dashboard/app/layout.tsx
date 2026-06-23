import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Bot Build Dashboard',
  description: 'Claude Channels 비서 봇 구축 대시보드',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  )
}
