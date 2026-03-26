// src/app/profile/page.tsx
'use client'

import { useApp } from '@/lib/context'
import { useRouter } from 'next/navigation'
import BottomNav from '@/components/BottomNav'
import { LogOut, Shield, Star, Package, Heart, Repeat, ChevronRight, Loader2 } from 'lucide-react'
import { getRarityConfig } from '@/lib/supabase'
import { useMemo, useState } from 'react'

export default function ProfilePage() {
  const router = useRouter()
  const { user, profile, inventory, wishlist, matches, catalog, signOut, isLoading } = useApp()
  const [signingOut, setSigningOut] = useState(false)

  // Collection stats by rarity
  const rarityStats = useMemo(() => {
    const haveIds = new Set(inventory.map(i => i.catalog_item_id))
    const groups: Record<string, { total: number; have: number }> = {}
    catalog.forEach(item => {
      if (!groups[item.rarity_tier]) groups[item.rarity_tier] = { total: 0, have: 0 }
      groups[item.rarity_tier].total++
      if (haveIds.has(item.id)) groups[item.rarity_tier].have++
    })
    return groups
  }, [catalog, inventory])

  const handleSignOut = async () => {
    setSigningOut(true)
    await signOut()
    router.replace('/onboarding')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-orange-400" />
      </div>
    )
  }

  if (!profile) {
    router.replace('/onboarding')
    return null
  }

  const trustBadge = profile.trust_score >= 70
    ? { label: 'Trocador Confiável', color: 'text-green-400', bg: 'bg-green-500/10' }
    : profile.trust_score >= 40
    ? { label: 'Em Construção', color: 'text-yellow-400', bg: 'bg-yellow-500/10' }
    : { label: 'Novo', color: 'text-slate-400', bg: 'bg-slate-500/10' }

  const completionPct = catalog.length > 0 ? Math.round((inventory.length / catalog.length) * 100) : 0
  const isElite = completionPct >= 80

  return (
    <div className="min-h-screen bg-slate-900 text-white pb-24">
      <div className="max-w-md mx-auto px-4 pt-6 space-y-5">
        {/* Identity card */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-800/50 rounded-2xl p-5 border border-slate-700/50">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-2xl font-bold text-white">
              {profile.handle.replace('@', '').slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold">{profile.handle}</h2>
              <p className="text-slate-400 text-sm">
                {profile.city && profile.state ? `${profile.city}, ${profile.state}` : 'Local não informado'}
              </p>
              <div className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-xs ${trustBadge.bg} ${trustBadge.color}`}>
                <Star size={10} /> {trustBadge.label}
              </div>
            </div>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: <Package size={18} />, value: inventory.length, label: 'Tenho', color: 'text-green-400' },
            { icon: <Heart size={18} />, value: wishlist.length, label: 'Quero', color: 'text-rose-400' },
            { icon: <Repeat size={18} />, value: profile.trades_completed, label: 'Trocas', color: 'text-orange-400' },
          ].map((s, i) => (
            <div key={i} className="bg-slate-800/50 rounded-xl p-3 text-center border border-slate-700/30">
              <div className={`mx-auto mb-1 ${s.color}`}>{s.icon}</div>
              <div className="text-xl font-bold">{s.value}</div>
              <div className="text-xs text-slate-500">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Trust score */}
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium flex items-center gap-1.5">
              <Shield size={14} className="text-teal-400" /> Trust Score
            </span>
            <span className="text-lg font-bold text-teal-400">{profile.trust_score}</span>
          </div>
          <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full transition-all"
              style={{ width: `${Math.min(100, profile.trust_score)}%` }}
            />
          </div>
          <p className="text-[10px] text-slate-500 mt-1.5">+10 por troca concluída / -15 por troca não cumprida</p>
        </div>

        {/* Collection progress by rarity */}
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/30">
          <h3 className="text-sm font-medium mb-3">Progresso por Raridade</h3>
          <div className="space-y-2.5">
            {['legendary', 'iconic', 'ultra_rare', 'luxury', 'rare', 'common'].map(tier => {
              const rc = getRarityConfig(tier)
              const stats = rarityStats[tier] || { total: 0, have: 0 }
              const pct = stats.total > 0 ? Math.round((stats.have / stats.total) * 100) : 0
              return (
                <div key={tier}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className={rc.color}>{rc.icon} {rc.labelPt}</span>
                    <span className="text-slate-500">{stats.have}/{stats.total}</span>
                  </div>
                  <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${rc.bg.replace('bg-', 'bg-')}`}
                      style={{ width: `${pct}%`, backgroundColor: tier === 'legendary' ? '#eab308' : tier === 'iconic' ? '#dc2626' : tier === 'ultra_rare' ? '#2563eb' : tier === 'luxury' ? '#9333ea' : tier === 'rare' ? '#6b7280' : '#16a34a' }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
          {isElite && (
            <div className="mt-3 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2 text-center">
              <span className="text-amber-400 text-xs font-medium">🏆 Colecionador Elite — {completionPct}% completo!</span>
            </div>
          )}
        </div>

        {/* Privacy info */}
        <div className="bg-blue-500/5 rounded-xl p-4 border border-blue-500/10">
          <h3 className="text-sm font-medium text-blue-400 mb-2">🔒 Sua privacidade</h3>
          <ul className="text-xs text-slate-400 space-y-1">
            <li>Endereço criptografado AES-256</li>
            <li>Apenas @handle visível publicamente</li>
            <li>Chat moderado contra vazamento de dados</li>
            <li>Etiqueta postal com URL temporária (24h)</li>
          </ul>
        </div>

        {/* Sign out */}
        <button
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 py-3 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all"
        >
          {signingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
          Sair da Conta
        </button>

        <p className="text-center text-slate-600 text-xs pb-4">MiniSwap MVP v2.0 — Fill the Fridge Edition</p>
      </div>
      <BottomNav matchCount={matches.filter(m => !['cancelado', 'concluido'].includes(m.status)).length} />
    </div>
  )
}
