// src/app/troca/[matchId]/page.tsx — Escrow / Shipping flow (T09)
'use client'

import { useState, useEffect, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useApp } from '@/lib/context'
import { supabase, type ShipmentRow, type CatalogItem, getRarityConfig } from '@/lib/supabase'
import { ArrowLeft, Package, Truck, Check, Camera, Star, AlertTriangle, Loader2, MessageCircle, Flag } from 'lucide-react'

const STATUS_TIMELINE = [
  { key: 'ativo', label: 'Match aceito', icon: '🤝' },
  { key: 'envio_pendente', label: 'Envio pendente', icon: '📦' },
  { key: 'ambos_enviados', label: 'Ambos enviaram', icon: '✈️' },
  { key: 'concluido', label: 'Concluído', icon: '✅' },
]

export default function TrocaPage() {
  const params = useParams()
  const router = useRouter()
  const matchId = params.matchId as string
  const { user, matches, catalog, refreshMatches, refreshData } = useApp()

  const [myShipment, setMyShipment] = useState<ShipmentRow | null>(null)
  const [theirShipment, setTheirShipment] = useState<ShipmentRow | null>(null)
  const [trackingCode, setTrackingCode] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [rating, setRating] = useState(5)
  const [itemOk, setItemOk] = useState(true)
  const [loading, setLoading] = useState(true)

  const match = matches.find(m => m.id === matchId)
  const isUserA = match?.user_a_id === user?.id

  const catalogMap = useMemo(() => {
    const m = new Map<string, CatalogItem>()
    catalog.forEach(c => m.set(c.id, c))
    return m
  }, [catalog])

  // Load shipments
  useEffect(() => {
    if (!matchId || !user) return
    const loadShipments = async () => {
      const { data } = await supabase
        .from('shipments')
        .select('*')
        .eq('match_id', matchId)
      if (data) {
        setMyShipment(data.find(s => s.sender_id === user.id) || null)
        setTheirShipment(data.find(s => s.receiver_id === user.id) || null)
      }
      setLoading(false)
    }
    loadShipments()
  }, [matchId, user])

  if (!match || !user) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <p className="text-slate-400">Troca não encontrada</p>
      </div>
    )
  }

  const myItems = isUserA ? match.items_a_to_b : match.items_b_to_a
  const theirItems = isUserA ? match.items_b_to_a : match.items_a_to_b

  // Current status step
  const currentStep = STATUS_TIMELINE.findIndex(s => s.key === match.status)

  // ── Actions ──────────────────────────────────────────────────
  const handleConfirmShipment = async () => {
    if (!trackingCode.trim()) return
    setConfirming(true)

    const otherId = isUserA ? match.user_b_id : match.user_a_id

    // Create shipment record
    await supabase.from('shipments').insert({
      match_id: matchId,
      sender_id: user.id,
      receiver_id: otherId,
      tracking_code: trackingCode,
      status: 'postado',
      posted_at: new Date().toISOString(),
    })

    // Check if both have shipped
    const { data: allShipments } = await supabase
      .from('shipments')
      .select('*')
      .eq('match_id', matchId)

    const bothShipped = allShipments && allShipments.length >= 2

    // Update match status
    await supabase.from('matches').update({
      status: bothShipped ? 'ambos_enviados' : 'envio_pendente',
    }).eq('id', matchId)

    // Send system message
    await supabase.from('chat_messages').insert({
      match_id: matchId,
      sender_id: user.id,
      message_type: 'system',
      content: `📦 Envio confirmado! Código: ${trackingCode}`,
    })

    await refreshMatches()
    setConfirming(false)
    // Reload shipments
    const { data } = await supabase.from('shipments').select('*').eq('match_id', matchId)
    if (data) {
      setMyShipment(data.find(s => s.sender_id === user.id) || null)
      setTheirShipment(data.find(s => s.receiver_id === user.id) || null)
    }
  }

  const handleConfirmReceived = async () => {
    if (!theirShipment) return
    setConfirming(true)

    // Update shipment
    await supabase.from('shipments').update({
      status: 'confirmado',
      confirmed_at: new Date().toISOString(),
      rating,
      item_ok: itemOk,
    }).eq('id', theirShipment.id)

    // Check if both confirmed
    const { data: allShipments } = await supabase
      .from('shipments')
      .select('*')
      .eq('match_id', matchId)
    const allConfirmed = allShipments?.every(s => s.status === 'confirmado')

    if (allConfirmed) {
      // Complete trade
      await supabase.from('matches').update({ status: 'concluido' }).eq('id', matchId)

      // Update trust scores
      const otherId = isUserA ? match.user_b_id : match.user_a_id
      try { await supabase.rpc('increment_trust', { user_id_param: user.id, delta: 10 }) } catch {}
      try { await supabase.rpc('increment_trust', { user_id_param: otherId, delta: 10 }) } catch {}

      // System message
      await supabase.from('chat_messages').insert({
        match_id: matchId,
        sender_id: user.id,
        message_type: 'system',
        content: '🎉 Troca concluída com sucesso! Trust score atualizado.',
      })
    }

    // Penalize if item not ok
    if (!itemOk) {
      const otherId = isUserA ? match.user_b_id : match.user_a_id
      await supabase.from('trade_disputes').insert({
        match_id: matchId,
        reporter_id: user.id,
        dispute_type: 'item_diferente',
        description: `Item não condizente. Avaliação: ${rating}/5`,
      })
    }

    await refreshMatches()
    await refreshData()
    setConfirming(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-orange-400" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white pb-8">
      {/* Header */}
      <div className="bg-slate-800/95 backdrop-blur-sm border-b border-slate-700 px-4 py-3 flex items-center gap-3">
        <button onClick={() => router.push(`/chat/${matchId}`)} className="text-slate-400 hover:text-white">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <p className="font-medium text-sm">Troca #{match.trade_code?.slice(3, 11) || match.id.slice(0, 8)}</p>
          <p className="text-[10px] text-slate-500">Fluxo de envio e confirmação</p>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pt-6 space-y-5">
        {/* Timeline */}
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/30">
          <h3 className="text-sm font-medium mb-4">Status da Troca</h3>
          <div className="space-y-3">
            {STATUS_TIMELINE.map((step, idx) => {
              const isActive = idx <= currentStep
              const isCurrent = idx === currentStep
              return (
                <div key={step.key} className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
                    isActive
                      ? isCurrent ? 'bg-orange-500 animate-pulse' : 'bg-green-600'
                      : 'bg-slate-700'
                  }`}>
                    {step.icon}
                  </div>
                  <span className={`text-sm ${isActive ? 'text-white font-medium' : 'text-slate-500'}`}>
                    {step.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* What you're sending */}
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/30">
          <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
            <Package size={14} className="text-orange-400" /> Você envia
          </h3>
          <div className="flex flex-wrap gap-2">
            {(myItems as any[]).map((item: any, idx: number) => {
              const cat = catalogMap.get(item.itemId || item.catalog_item_id)
              if (!cat) return null
              const rc = getRarityConfig(cat.rarity_tier)
              return (
                <div key={idx} className="flex items-center gap-2 bg-slate-700/30 rounded-lg px-3 py-2">
                  <span className="text-lg">{cat.emoji}</span>
                  <div>
                    <p className="text-xs font-medium">{cat.name}</p>
                    <span className={`text-[10px] ${rc.color}`}>{rc.icon} {rc.labelPt}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* What you're receiving */}
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/30">
          <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
            <Truck size={14} className="text-teal-400" /> Você recebe
          </h3>
          <div className="flex flex-wrap gap-2">
            {(theirItems as any[]).map((item: any, idx: number) => {
              const cat = catalogMap.get(item.itemId || item.catalog_item_id)
              if (!cat) return null
              const rc = getRarityConfig(cat.rarity_tier)
              return (
                <div key={idx} className="flex items-center gap-2 bg-slate-700/30 rounded-lg px-3 py-2">
                  <span className="text-lg">{cat.emoji}</span>
                  <div>
                    <p className="text-xs font-medium">{cat.name}</p>
                    <span className={`text-[10px] ${rc.color}`}>{rc.icon} {rc.labelPt}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Confirm Shipment ─────────────────────── */}
        {!myShipment && ['ativo', 'envio_pendente'].includes(match.status) && (
          <div className="bg-orange-500/10 rounded-xl p-4 border border-orange-500/20">
            <h3 className="text-sm font-medium text-orange-400 mb-3 flex items-center gap-2">
              <Package size={14} /> Confirmar envio
            </h3>
            <p className="text-xs text-slate-400 mb-3">
              Poste o pacote e informe o código de rastreamento.
            </p>
            <input
              type="text"
              placeholder="Código de rastreio (ex: NL123456789BR)"
              value={trackingCode}
              onChange={e => setTrackingCode(e.target.value.toUpperCase())}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg py-2.5 px-3 text-sm text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none mb-3"
            />
            <button
              onClick={handleConfirmShipment}
              disabled={!trackingCode.trim() || confirming}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all"
            >
              {confirming ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              Confirmar Envio
            </button>
          </div>
        )}

        {/* Shipment confirmed */}
        {myShipment && (
          <div className="bg-green-500/10 rounded-xl p-4 border border-green-500/20">
            <p className="text-sm text-green-400 font-medium flex items-center gap-2">
              <Check size={14} /> Envio confirmado
            </p>
            <p className="text-xs text-slate-400 mt-1">Código: {myShipment.tracking_code}</p>
          </div>
        )}

        {/* ── Confirm Receipt ──────────────────────── */}
        {theirShipment && theirShipment.status !== 'confirmado' && (
          <div className="bg-teal-500/10 rounded-xl p-4 border border-teal-500/20">
            <h3 className="text-sm font-medium text-teal-400 mb-3 flex items-center gap-2">
              <Truck size={14} /> Confirmar recebimento
            </h3>
            <p className="text-xs text-slate-400 mb-3">
              Rastreio: {theirShipment.tracking_code || 'Pendente'}
            </p>

            {/* Rating */}
            <div className="mb-3">
              <p className="text-xs text-slate-400 mb-1">Avaliação:</p>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} onClick={() => setRating(n)}>
                    <Star size={20} className={n <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-slate-600'} />
                  </button>
                ))}
              </div>
            </div>

            {/* Item ok? */}
            <div className="flex gap-2 mb-3">
              <button
                onClick={() => setItemOk(true)}
                className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                  itemOk ? 'bg-green-600 text-white' : 'bg-slate-700 text-slate-400'
                }`}
              >
                <Check size={12} className="inline mr-1" /> Item condizente
              </button>
              <button
                onClick={() => setItemOk(false)}
                className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                  !itemOk ? 'bg-red-600 text-white' : 'bg-slate-700 text-slate-400'
                }`}
              >
                <AlertTriangle size={12} className="inline mr-1" /> Problema
              </button>
            </div>

            <button
              onClick={handleConfirmReceived}
              disabled={confirming}
              className="w-full bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all"
            >
              {confirming ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              Confirmar Recebimento
            </button>
          </div>
        )}

        {/* Trade completed */}
        {match.status === 'concluido' && (
          <div className="bg-green-500/10 rounded-xl p-5 border border-green-500/20 text-center">
            <div className="text-4xl mb-2">🎉</div>
            <h3 className="text-lg font-bold text-green-400">Troca Concluída!</h3>
            <p className="text-sm text-slate-400 mt-1">Trust score atualizado. Obrigado por trocar!</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={() => router.push(`/chat/${matchId}`)}
            className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all"
          >
            <MessageCircle size={14} /> Chat
          </button>
          {match.status !== 'concluido' && (
            <button
              onClick={() => {
                // Open dispute - simplified for MVP
                router.push(`/chat/${matchId}`)
                // In production, this would open a dispute form
              }}
              className="bg-slate-800 hover:bg-slate-700 text-red-400 py-3 px-4 rounded-xl text-sm flex items-center gap-2 transition-all"
            >
              <Flag size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
