// src/components/ItemCard.tsx
'use client'

import { Item, RARITY_CONFIG } from '@/lib/catalog'
import { Plus, Check, Star, Heart } from 'lucide-react'
import clsx from 'clsx'

interface ItemCardProps {
  item: Item
  mode: 'catalog' | 'inventory' | 'wishlist' | 'match'
  isInInventory?: boolean
  isInWishlist?: boolean
  quantity?: number
  priority?: 1 | 2 | 3
  onAddInventory?: () => void
  onAddWishlist?: () => void
  onRemove?: () => void
  onTap?: () => void
  compact?: boolean
}

const RARITY_BG_CLASS: Record<string, string> = {
  legendary:   'legendary-bg',
  iconic:      'iconic-bg',
  luxury:      'luxury-bg',
  'ultra-rare':'ultra-rare-bg',
  rare:        'rare-bg',
  common:      'common-bg',
}

const PRIORITY_LABELS = ['', 'Quero', 'Quero muito!', 'PRECISO! ⚡']
const PRIORITY_COLORS = ['', 'text-gray-500', 'text-orange-500', 'text-red-600']

export default function ItemCard({
  item, mode,
  isInInventory, isInWishlist, quantity, priority,
  onAddInventory, onAddWishlist, onRemove, onTap,
  compact = false,
}: ItemCardProps) {
  const rCfg = RARITY_CONFIG[item.rarity]
  const bgClass = RARITY_BG_CLASS[item.rarity]

  if (compact) {
    return (
      <div
        className={clsx('item-card card p-3 flex items-center gap-3 cursor-pointer', bgClass)}
        onClick={onTap}
      >
        <div className="text-3xl w-10 text-center flex-shrink-0">{item.emoji}</div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-gray-800 truncate">{item.name}</div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className={clsx('badge-rarity text-xs', rCfg.bg, rCfg.color, rCfg.border, 'border')}>
              {rCfg.icon} {rCfg.labelPt}
            </span>
          </div>
        </div>
        {quantity && quantity > 1 && (
          <span className="text-xs bg-orange-100 text-orange-700 font-bold px-2 py-0.5 rounded-full flex-shrink-0">
            ×{quantity}
          </span>
        )}
        {priority && (
          <span className={clsx('text-xs font-semibold flex-shrink-0', PRIORITY_COLORS[priority])}>
            {PRIORITY_LABELS[priority]}
          </span>
        )}
      </div>
    )
  }

  return (
    <div
      className={clsx('item-card card overflow-hidden cursor-pointer', bgClass, mode === 'match' && 'match-pulse')}
      onClick={onTap}
    >
      {/* Rarity badge */}
      <div className="flex justify-between items-start px-4 pt-3 pb-1">
        <span className={clsx('badge-rarity', rCfg.bg, rCfg.color, rCfg.border, 'border')}>
          {rCfg.icon} {rCfg.labelPt}
        </span>
        {quantity && quantity > 1 && (
          <span className="text-xs bg-orange-100 text-orange-700 font-bold px-2 py-0.5 rounded-full">
            ×{quantity}
          </span>
        )}
      </div>

      {/* Emoji */}
      <div className="text-center py-4 text-5xl">{item.emoji}</div>

      {/* Info */}
      <div className="px-4 pb-3">
        <div className="font-bold text-gray-800 text-sm leading-tight">{item.name}</div>
        <div className="text-xs text-gray-500 mt-0.5 font-medium">{item.brand}</div>
        {priority && (
          <div className={clsx('text-xs font-semibold mt-1', PRIORITY_COLORS[priority])}>
            {PRIORITY_LABELS[priority]}
          </div>
        )}
      </div>

      {/* Actions */}
      {mode === 'catalog' && (
        <div className="flex gap-2 px-3 pb-3">
          <button
            onClick={e => { e.stopPropagation(); onAddInventory?.() }}
            className={clsx(
              'flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all',
              isInInventory
                ? 'bg-green-100 text-green-700'
                : 'bg-orange-500 text-white hover:bg-orange-600'
            )}
          >
            {isInInventory ? <><Check size={12} /> Tenho</> : <><Plus size={12} /> Tenho</>}
          </button>
          <button
            onClick={e => { e.stopPropagation(); onAddWishlist?.() }}
            className={clsx(
              'flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all',
              isInWishlist
                ? 'bg-pink-100 text-pink-700'
                : 'bg-white border border-orange-200 text-orange-600 hover:bg-orange-50'
            )}
          >
            {isInWishlist ? <><Heart size={12} fill="currentColor" /> Quero</> : <><Star size={12} /> Quero</>}
          </button>
        </div>
      )}

      {(mode === 'inventory' || mode === 'wishlist') && onRemove && (
        <div className="px-3 pb-3">
          <button
            onClick={e => { e.stopPropagation(); onRemove() }}
            className="w-full py-2 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-50 transition-all"
          >
            Remover
          </button>
        </div>
      )}
    </div>
  )
}
