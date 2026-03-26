// src/lib/supabase.ts
// Supabase client for browser usage
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// ── Types from DB ──────────────────────────────────────────────────
export interface CatalogItem {
  id: string
  name: string
  brand: string | null
  category: string | null
  collection: string
  rarity_tier: string
  rarity_score: number
  emoji: string | null
  color: string | null
  description: string | null
  image_url: string | null
  is_active: boolean
}

export interface Profile {
  id: string
  handle: string
  avatar_seed: string | null
  cep: string | null
  state: string | null
  city: string | null
  trust_score: number
  trades_completed: number
  created_at: string
}

export interface UserInventoryRow {
  id: string
  user_id: string
  catalog_item_id: string
  quantity: number
  condition: string
  is_available: boolean
  catalog_items?: CatalogItem
}

export interface UserWishlistRow {
  id: string
  user_id: string
  catalog_item_id: string
  priority: string
  is_active: boolean
  catalog_items?: CatalogItem
}

export interface MatchRow {
  id: string
  trade_code: string
  user_a_id: string
  user_b_id: string
  match_type: string
  match_score: number
  status: string
  items_a_to_b: any
  items_b_to_a: any
  rarity_delta: number
  created_at: string
  expires_at: string
  accepted_at: string | null
}

export interface ChatMessage {
  id: string
  match_id: string
  sender_id: string
  message_type: string
  content: string
  is_flagged: boolean
  created_at: string
}

export interface ShipmentRow {
  id: string
  match_id: string
  sender_id: string
  receiver_id: string
  tracking_code: string | null
  carrier: string
  status: string
  photo_proof_url: string | null
  posted_at: string | null
  delivered_at: string | null
  confirmed_at: string | null
  rating: number | null
  item_ok: boolean | null
}

// ── Rarity config (display) ───────────────────────────────────────
export const RARITY_CONFIG: Record<string, {
  label: string
  labelPt: string
  color: string
  bg: string
  border: string
  icon: string
  score: number
  order: number
}> = {
  legendary:  { label: 'Legendary',  labelPt: 'Lendário',     color: 'text-yellow-700', bg: 'bg-yellow-50',  border: 'border-yellow-400', icon: '⭐', score: 100, order: 1 },
  iconic:     { label: 'Iconic',     labelPt: 'Icônico',      color: 'text-red-600',    bg: 'bg-red-50',     border: 'border-red-400',    icon: '♦️', score: 85,  order: 2 },
  luxury:     { label: 'Luxury',     labelPt: 'Luxo',         color: 'text-purple-700', bg: 'bg-purple-50',  border: 'border-purple-400', icon: '◇', score: 75,  order: 3 },
  ultra_rare: { label: 'Ultra Rare', labelPt: 'Ultra Raro',   color: 'text-blue-700',   bg: 'bg-blue-50',    border: 'border-blue-400',   icon: '🔵', score: 90,  order: 4 },
  rare:       { label: 'Rare',       labelPt: 'Raro',         color: 'text-gray-600',   bg: 'bg-gray-100',   border: 'border-gray-400',   icon: '○', score: 60,  order: 5 },
  common:     { label: 'Common',     labelPt: 'Comum',        color: 'text-green-700',  bg: 'bg-green-50',   border: 'border-green-400',  icon: '🟩', score: 10,  order: 6 },
}

export function getRarityConfig(tier: string) {
  return RARITY_CONFIG[tier] || RARITY_CONFIG.common
}
