// src/app/matches/page.tsx
'use client'

import { useMemo, useState } from 'react'
import { useApp } from '@/lib/context'
import { supabase, getRarityConfig, type CatalogItem } from '@/lib/supabase'
import BottomNav from '@/components/BottomNav'
import { Zap, ArrowLeftRight, Check, X, ChevronDown, Loader2, AlertTriangle, TrendingUp } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function MatchesPage() {
  const router = useRouter()
  const { user, matches, catalog, inventory, wishlist, refreshMatches, runMatchEngine } = useApp()
  const [acceptingId, setAcceptingId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)
  const [searchResult, setSearchResult] = useState<string | null>(null)

  const catalogMap = useMemo(() => {
    const m = new Map<string, CatalogItem>()
    catalog.forEach(c => m.set(c.id, c))
    return m
  }, [catalog])

  // Classify matches
  const activeMatches = useMemo(() =>
    matches.filter(m => !['cancelado', 'concluido'].includes(m.status)),
    [matches]
  )

  const handleAccept = async (matchId: string) => {
    if (!user) return
    setAcceptingId(matchId)
    const match = matches.find(m => m.id === matchId)
    if (!match) return

    // Determine which side to update
    const isUserA = match.user_a_id === user.id
    const newStatus = match.status === 'sugerido'
      ? (isUserA ? 'aceito_a' : 'aceito_b')
      : match.status === 'aceito_a' && !isUserA
      ? 'ativo'
      : match.status === 'aceito_b' && isUserA
      ? 'ativo'
      : match.status

    await supabase.from('matches').update({
      status: newStatus,
      accepted_at: newStatus === 'ativo' ? new Date().toISOString() : null,
    }).eq('id', matchId)

    await refreshMatches()
    setAcceptingId(null)

    // If match became active, go to chat
    if (newStatus === 'ativo') {
      router.push(`/chat/${matchId}`)
    }
  }

  const handleReject = async (matchId: string) => {
    await supabase.from('matches').update({ status: 'cancelado' }).eq('id', matchId)
    await refreshMatches()
  }

  const handleSearch = async () => {
    setSearching(true)
    setSearchResult(null)
    const count = await runMatchEngine()
    setSearchResult(count > 0 ? `${count} novo${count > 1 ? 's' : ''} match${count > 1 ? 'es' : ''} encontrado${count > 1 ? 's' : ''}!` : 'Nenhum match novo encontrado. Adicione mais itens à coleção!')
    setSearching(false)
    setTimeout(() => setSearchResult(null), 5000)
  }

  const getStatusLabel = (status: string) => {
    const labels: Record<string, { text: string; color: string }> = {
      sugerido: { text: 'Novo Match!', color: 'text-orange-400' },
      aceito_a: { text: 'Aguardando outro aceitar', color: 'text-yellow-400' },
      aceito_b: { text: 'Aguardando outro aceitar', color: 'text-yellow-400' },
      ativo: { text: 'Troca ativa — Chat liberado', color: 'text-green-400' },
      envio_pendente: { text: 'Envio pendente', color: 'text-blue-400' },
      ambos_enviados: { text: 'Ambos enviaram', color: 'text-teal-400' },
      concluido: { text: 'Concluído', color: 'text-green-500' },
    }
    return labels[status] || { text: status, color: 'text-slate-400' }
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white pb-24">
      <div className="max-w-md mx-auto px-4 pt-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center">
            <Zap size={20} className="text-orange-400" />
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold">Matches</h1>
            <p className="text-slate-400 text-sm">{activeMatches.length} troca{activeMatches.length !== 1 ? 's' : ''} encontrada{activeMatches.length !== 1 ? 's' : ''}</p>
          </div>
          <button
            onClick={handleSearch}
            disabled={searching || inventory.length === 0}
            className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition-all"
          >
            {searching ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
            Buscar
          </button>
        </div>

        {/* Search result toast */}
        {searchResult && (
          <div className={`mb-4 p-3 rounded-xl text-sm text-center ${searchResult.includes('Nenhum') ? 'bg-slate-800 text-slate-400' : 'bg-green-500/15 text-green-400 border border-green-500/20'}`}>
            {searchResult}
          </div>
        )}

        {/* Empty state */}
        {activeMatches.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="text-lg font-semibold mb-2">Nenhum match ainda</h3>
            <p className="text-slate-400 text-sm mb-6 max-w-xs mx-auto">
              {inventory.length === 0 && wishlist.length === 0
                ? 'Comece marcando itens que você tem e que deseja na sua coleção.'
                : 'Clique em "Buscar" para procurar matches agora!'}
            </p>
            {inventory.length > 0 && wishlist.length > 0 ? (
              <button
                onClick={handleSearch}
                disabled={searching}
                className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-medium py-3 px-6 rounded-xl transition-all flex items-center gap-2 mx-auto"
              >
                {searching ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
                Buscar Matches
              </button>
            ) : (
              <button
                onClick={() => router.push('/colecao')}
                className="bg-orange-500 hover:bg-orange-600 text-white font-medium py-3 px-6 rounded-xl transition-all"
              >
                Ir para Minha Coleção
              </button>
            )}

            {/* How it works */}
            <div className="mt-10 text-left bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
              <h4 className="font-medium text-sm mb-3 text-slate-300">Como funciona?</h4>
              <div className="space-y-2.5 text-xs text-slate-400">
                <p>1. Marque itens que você <strong className="text-green-400">tem para trocar</strong></p>
                <p>2. Marque itens que você <strong className="text-rose-400">quer conseguir</strong></p>
                <p>3. O algoritmo encontra <strong className="text-orange-400">matches complementares</strong></p>
                <p>4. Ambos aceitam, combinam pelo <strong className="text-teal-400">chat anônimo</strong> e enviam por correio</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {activeMatches.map(match => {
              const isUserA = match.user_a_id === user?.id
              const myItems = isUserA ? match.items_a_to_b : match.items_b_to_a
              const theirItems = isUserA ? match.items_b_to_a : match.items_a_to_b
              const statusInfo = getStatusLabel(match.status)
              const isExpanded = expandedId === match.id
              const canAccept = match.status === 'sugerido' ||
                (match.status === 'aceito_a' && !isUserA) ||
                (match.status === 'aceito_b' && isUserA)

              // Calculate rarity balance
              const myRaritySum = (myItems as any[]).reduce((sum: number, i: any) => {
                const cat = catalogMap.get(i.itemId || i.catalog_item_id)
                return sum + (cat?.rarity_score || 0)
              }, 0)
              const theirRaritySum = (theirItems as any[]).reduce((sum: number, i: any) => {
                const cat = catalogMap.get(i.itemId || i.catalog_item_id)
                return sum + (cat?.rarity_score || 0)
              }, 0)
              const delta = Math.abs(myRaritySum - theirRaritySum)
              const isUnbalanced = delta > 40

              return (
                <div key={match.id} className="bg-slate-800/50 rounded-xl border border-slate-700/50 overflow-hidden">
                  {/* Match header */}
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs font-medium ${statusInfo.color}`}>
                        {statusInfo.text}
                      </span>
                      <span className="text-xs text-slate-500">
                        Score: {match.match_score}
                      </span>
                    </div>

                    {/* Trade preview */}
                    <div className="flex items-center gap-3">
                      {/* What you send */}
                      <div className="flex-1 text-center">
                        <p className="text-[10px] text-slate-500 mb-1">Você envia</p>
                        <div className="flex flex-wrap justify-center gap-1">
                          {(myItems as any[]).slice(0, 3).map((item: any, idx: number) => {
                            const cat = catalogMap.get(item.itemId || item.catalog_item_id)
                            return (
                              <span key={idx} className="text-2xl" title={cat?.name}>
                                {cat?.emoji || '📦'}
                              </span>
                            )
                          })}
                        </div>
                      </div>

                      <ArrowLeftRight size={20} className="text-orange-400 shrink-0" />

                      {/* What you receive */}
                      <div className="flex-1 text-center">
                        <p className="text-[10px] text-slate-500 mb-1">Você recebe</p>
                        <div className="flex flex-wrap justify-center gap-1">
                          {(theirItems as any[]).slice(0, 3).map((item: any, idx: number) => {
                            const cat = catalogMap.get(item.itemId || item.catalog_item_id)
                            return (
                              <span key={idx} className="text-2xl" title={cat?.name}>
                                {cat?.emoji || '📦'}
                              </span>
                            )
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Balance indicator */}
                    {isUnbalanced && (
                      <div className="mt-2 flex items-center gap-1.5 justify-center">
                        <AlertTriangle size={12} className="text-yellow-500" />
                        <span className="text-[10px] text-yellow-500">Troca desbalanceada (delta: {delta})</span>
                      </div>
                    )}

                    {/* Savings estimate */}
                    {theirRaritySum > 0 && (
                      <div className="mt-2 bg-green-500/10 rounded-lg px-3 py-1.5 text-center">
                        <span className="text-[11px] text-green-400">
                          <TrendingUp size={11} className="inline mr-1" />
                          Economia estimada: R${Math.round(theirRaritySum / 10 * 15)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="border-t border-slate-700/50 p-3 flex gap-2">
                    {canAccept && (
                      <>
                        <button
                          onClick={() => handleAccept(match.id)}
                          disabled={acceptingId === match.id}
                          className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-1.5 transition-all"
                        >
                          {acceptingId === match.id
                            ? <Loader2 size={14} className="animate-spin" />
                            : <Check size={14} />}
                          Aceitar
                        </button>
                        <button
                          onClick={() => handleReject(match.id)}
                          className="px-4 bg-slate-700 hover:bg-slate-600 text-slate-300 py-2.5 rounded-lg text-sm transition-all"
                        >
                          <X size={14} />
                        </button>
                      </>
                    )}
                    {match.status === 'ativo' && (
                      <button
                        onClick={() => router.push(`/chat/${match.id}`)}
                        className="flex-1 bg-teal-600 hover:bg-teal-700 text-white py-2.5 rounded-lg text-sm font-medium transition-all"
                      >
                        Abrir Chat
                      </button>
                    )}
                    {(match.status === 'aceito_a' || match.status === 'aceito_b') && !canAccept && (
                      <div className="flex-1 text-center py-2.5 text-sm text-yellow-400">
                        Você já aceitou. Aguardando o outro lado...
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
      <BottomNav matchCount={activeMatches.length} />
    </div>
  )
}
