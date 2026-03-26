// src/app/colecao/page.tsx — Tela "Minha Coleção" (T05) — A tela mais importante do app
'use client'

import { useState, useMemo } from 'react'
import { useApp } from '@/lib/context'
import { getRarityConfig, type CatalogItem } from '@/lib/supabase'
import BottomNav from '@/components/BottomNav'
import { Search, Filter, Check, Heart, Minus, ChevronDown, ChevronUp } from 'lucide-react'

type Tab = 'todos' | 'tenho' | 'quero' | 'faltam'
type ItemStatus = 'have' | 'want' | 'none'

const RARITY_ORDER = ['legendary', 'iconic', 'ultra_rare', 'luxury', 'rare', 'common']

const RARITY_FILTERS = [
  { key: 'all', label: 'Todos', color: 'bg-slate-600' },
  { key: 'legendary', label: '⭐ Lendário', color: 'bg-yellow-600' },
  { key: 'iconic', label: '♦️ Icônico', color: 'bg-red-600' },
  { key: 'ultra_rare', label: '🔵 Ultra Raro', color: 'bg-blue-600' },
  { key: 'luxury', label: '◇ Luxo', color: 'bg-purple-600' },
  { key: 'rare', label: '○ Raro', color: 'bg-gray-500' },
  { key: 'common', label: '🟩 Comum', color: 'bg-green-600' },
]

export default function ColecaoPage() {
  const { catalog, inventory, wishlist, addToInventory, removeFromInventory, addToWishlist, removeFromWishlist, matches } = useApp()

  const [tab, setTab] = useState<Tab>('todos')
  const [search, setSearch] = useState('')
  const [rarityFilter, setRarityFilter] = useState('all')
  const [showFilters, setShowFilters] = useState(false)
  const [expandedItem, setExpandedItem] = useState<string | null>(null)

  // Build status maps
  const inventoryMap = useMemo(() => {
    const m = new Map<string, number>()
    inventory.forEach(i => m.set(i.catalog_item_id, i.quantity))
    return m
  }, [inventory])

  const wishlistSet = useMemo(() => {
    return new Set(wishlist.map(w => w.catalog_item_id))
  }, [wishlist])

  const getStatus = (id: string): ItemStatus => {
    if (inventoryMap.has(id)) return 'have'
    if (wishlistSet.has(id)) return 'want'
    return 'none'
  }

  // Filter items
  const filteredItems = useMemo(() => {
    let items = [...catalog]

    // Tab filter
    if (tab === 'tenho') items = items.filter(i => inventoryMap.has(i.id))
    if (tab === 'quero') items = items.filter(i => wishlistSet.has(i.id))
    if (tab === 'faltam') items = items.filter(i => !inventoryMap.has(i.id))

    // Rarity filter
    if (rarityFilter !== 'all') {
      items = items.filter(i => i.rarity_tier === rarityFilter)
    }

    // Search
    if (search.trim()) {
      const q = search.toLowerCase()
      items = items.filter(i =>
        i.name.toLowerCase().includes(q) ||
        (i.brand || '').toLowerCase().includes(q)
      )
    }

    // Sort by rarity order
    items.sort((a, b) => {
      const ai = RARITY_ORDER.indexOf(a.rarity_tier)
      const bi = RARITY_ORDER.indexOf(b.rarity_tier)
      return ai - bi
    })

    return items
  }, [catalog, tab, rarityFilter, search, inventoryMap, wishlistSet])

  // Stats
  const haveCount = inventory.length
  const wantCount = wishlist.length
  const totalItems = catalog.length
  const progressPct = totalItems > 0 ? Math.round((haveCount / totalItems) * 100) : 0

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: 'todos', label: 'Todos', count: totalItems },
    { key: 'tenho', label: 'Tenho', count: haveCount },
    { key: 'quero', label: 'Quero', count: wantCount },
    { key: 'faltam', label: 'Faltam', count: totalItems - haveCount },
  ]

  const handleToggle = async (item: CatalogItem, action: 'have' | 'want' | 'remove') => {
    if (action === 'have') {
      await addToInventory(item.id)
    } else if (action === 'want') {
      await addToWishlist(item.id)
    } else {
      await removeFromInventory(item.id)
      await removeFromWishlist(item.id)
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white pb-24">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-slate-900/95 backdrop-blur-sm border-b border-slate-800">
        <div className="max-w-md mx-auto px-4 pt-4 pb-3">
          {/* Progress bar */}
          <div className="mb-3">
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="font-semibold">Minha Coleção</span>
              <span className="text-orange-400 font-bold">{haveCount}/{totalItems} ({progressPct}%)</span>
            </div>
            <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-orange-500 to-amber-400 rounded-full transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 bg-slate-800/50 rounded-xl p-1">
            {tabs.map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                  tab === t.key
                    ? 'bg-orange-500 text-white shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.label} <span className="opacity-70">({t.count})</span>
              </button>
            ))}
          </div>

          {/* Search + Filter toggle */}
          <div className="flex gap-2 mt-3">
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Buscar item ou marca..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-3 rounded-lg border transition-all ${
                showFilters || rarityFilter !== 'all'
                  ? 'bg-orange-500/20 border-orange-500 text-orange-400'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              <Filter size={16} />
            </button>
          </div>

          {/* Rarity filter chips */}
          {showFilters && (
            <div className="flex gap-1.5 mt-2 overflow-x-auto pb-1 scrollbar-hide">
              {RARITY_FILTERS.map(rf => (
                <button
                  key={rf.key}
                  onClick={() => setRarityFilter(rf.key === rarityFilter ? 'all' : rf.key)}
                  className={`whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                    rarityFilter === rf.key
                      ? `${rf.color} text-white`
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {rf.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-md mx-auto px-4 pt-4">
        {filteredItems.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <div className="text-4xl mb-3">🔍</div>
            <p>Nenhum item encontrado</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {filteredItems.map(item => {
              const status = getStatus(item.id)
              const rc = getRarityConfig(item.rarity_tier)
              const isExpanded = expandedItem === item.id

              return (
                <div
                  key={item.id}
                  className={`relative rounded-xl border transition-all ${
                    status === 'have'
                      ? 'bg-green-900/20 border-green-700/50'
                      : status === 'want'
                      ? 'bg-rose-900/20 border-rose-700/50'
                      : 'bg-slate-800/50 border-slate-700/30'
                  }`}
                >
                  {/* Status badge */}
                  {status !== 'none' && (
                    <div className={`absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full flex items-center justify-center text-xs z-10 ${
                      status === 'have' ? 'bg-green-500' : 'bg-rose-500'
                    }`}>
                      {status === 'have' ? <Check size={12} /> : <Heart size={12} />}
                    </div>
                  )}

                  {/* Card content */}
                  <button
                    onClick={() => setExpandedItem(isExpanded ? null : item.id)}
                    className="w-full p-2.5 text-left"
                  >
                    {/* Rarity chip */}
                    <div className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium mb-1.5 ${rc.bg} ${rc.color}`}>
                      {rc.icon} {rc.labelPt}
                    </div>

                    {/* Emoji */}
                    <div className="text-3xl text-center my-1.5">{item.emoji}</div>

                    {/* Name */}
                    <p className="text-xs font-medium text-white leading-tight line-clamp-2 text-center">
                      {item.name}
                    </p>
                    {item.brand && item.brand !== 'Mini Brands' && item.brand !== 'Genérica' && (
                      <p className="text-[10px] text-slate-500 text-center mt-0.5 truncate">{item.brand}</p>
                    )}
                  </button>

                  {/* Expanded actions */}
                  {isExpanded && (
                    <div className="px-2 pb-2 space-y-1.5 animate-fade-in">
                      <div className="h-px bg-slate-700/50" />
                      {status !== 'have' && (
                        <button
                          onClick={() => handleToggle(item, 'have')}
                          className="w-full py-1.5 rounded-lg bg-green-600/20 hover:bg-green-600/30 text-green-400 text-xs font-medium flex items-center justify-center gap-1"
                        >
                          <Check size={12} /> Tenho
                        </button>
                      )}
                      {status !== 'want' && (
                        <button
                          onClick={() => handleToggle(item, 'want')}
                          className="w-full py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 text-xs font-medium flex items-center justify-center gap-1"
                        >
                          <Heart size={12} /> Quero
                        </button>
                      )}
                      {status !== 'none' && (
                        <button
                          onClick={() => handleToggle(item, 'remove')}
                          className="w-full py-1.5 rounded-lg bg-slate-700/30 hover:bg-slate-700/50 text-slate-400 text-xs font-medium flex items-center justify-center gap-1"
                        >
                          <Minus size={12} /> Remover
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <BottomNav matchCount={matches.length} />
    </div>
  )
}
