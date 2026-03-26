// src/app/chat/page.tsx — Chat list
'use client'

import { useMemo } from 'react'
import { useApp } from '@/lib/context'
import BottomNav from '@/components/BottomNav'
import { MessageCircle, ArrowRight } from 'lucide-react'
import Link from 'next/link'

export default function ChatListPage() {
  const { matches, user, catalog } = useApp()

  const catalogMap = useMemo(() => {
    const m = new Map<string, any>()
    catalog.forEach(c => m.set(c.id, c))
    return m
  }, [catalog])

  // Only show active matches (chat enabled)
  const chatMatches = useMemo(() =>
    matches.filter(m => ['ativo', 'envio_pendente', 'ambos_enviados'].includes(m.status)),
    [matches]
  )

  const activeCount = matches.filter(m => !['cancelado', 'concluido'].includes(m.status)).length

  return (
    <div className="min-h-screen bg-slate-900 text-white pb-24">
      <div className="max-w-md mx-auto px-4 pt-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center">
            <MessageCircle size={20} className="text-teal-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Chat</h1>
            <p className="text-slate-400 text-sm">{chatMatches.length} conversa{chatMatches.length !== 1 ? 's' : ''} ativa{chatMatches.length !== 1 ? 's' : ''}</p>
          </div>
        </div>

        {chatMatches.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">💬</div>
            <h3 className="text-lg font-semibold mb-2">Nenhuma conversa</h3>
            <p className="text-slate-400 text-sm max-w-xs mx-auto">
              O chat é liberado quando ambos os lados aceitam um match. Verifique seus matches pendentes.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {chatMatches.map(match => {
              const isUserA = match.user_a_id === user?.id
              const theirItems = isUserA ? match.items_b_to_a : match.items_a_to_b

              const statusLabels: Record<string, string> = {
                ativo: '🟢 Troca ativa',
                envio_pendente: '📦 Envio pendente',
                ambos_enviados: '✈️ Em trânsito',
              }

              return (
                <Link
                  key={match.id}
                  href={`/chat/${match.id}`}
                  className="block bg-slate-800/50 rounded-xl p-4 border border-slate-700/30 hover:border-teal-500/30 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-1">
                        {(theirItems as any[]).slice(0, 2).map((item: any, idx: number) => {
                          const cat = catalogMap.get(item.itemId || item.catalog_item_id)
                          return (
                            <span key={idx} className="text-xl bg-slate-700 rounded-full w-8 h-8 flex items-center justify-center">
                              {cat?.emoji || '📦'}
                            </span>
                          )
                        })}
                      </div>
                      <div>
                        <p className="text-sm font-medium">Troca #{match.trade_code?.slice(3, 11) || match.id.slice(0, 8)}</p>
                        <p className="text-xs text-slate-500">{statusLabels[match.status] || match.status}</p>
                      </div>
                    </div>
                    <ArrowRight size={16} className="text-slate-500" />
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
      <BottomNav matchCount={activeCount} />
    </div>
  )
}
