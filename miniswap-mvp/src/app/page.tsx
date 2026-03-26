// src/app/page.tsx
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/context'
import { Loader2 } from 'lucide-react'

export default function RootPage() {
  const router = useRouter()
  const { user, profile, isLoading } = useApp()

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/onboarding')
    } else if (!profile) {
      router.replace('/onboarding')
    } else {
      router.replace('/colecao')
    }
  }, [isLoading, user, profile, router])

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="text-5xl">🧊</div>
        <h1 className="text-2xl font-bold text-white">
          <span className="text-orange-400">Mini</span>Swap
        </h1>
        <Loader2 size={24} className="animate-spin mx-auto text-orange-400" />
      </div>
    </div>
  )
}
