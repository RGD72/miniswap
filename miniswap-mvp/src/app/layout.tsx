// src/app/layout.tsx
import type { Metadata, Viewport } from 'next'
import './globals.css'
import { AppProvider } from '@/lib/context'

export const metadata: Metadata = {
  title: 'MiniSwap — Troca de Mini Brands',
  description: 'Troque duplicatas por itens que faltam na sua coleção Fill the Fridge. 100% anônimo, via correio.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#0f172a',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-slate-900 text-white antialiased">
        <AppProvider>
          {children}
        </AppProvider>
      </body>
    </html>
  )
}
