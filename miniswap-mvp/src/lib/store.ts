// src/lib/store.ts
// Simple localStorage-based store for MVP (no backend needed for early adopter testing)

import { Item, CATALOG, getItemById } from './catalog'

export interface UserProfile {
  handle: string       // anonymous @handle
  joinedAt: string
  postalCode: string   // only first 5 digits stored, for regional matching
  state: string        // BR state abbreviation
}

export interface InventoryEntry {
  itemId: string
  quantity: number
  condition: 'new' | 'good' | 'used'
  addedAt: string
}

export interface WishlistEntry {
  itemId: string
  priority: 1 | 2 | 3  // 1=want, 2=really want, 3=need to complete
  addedAt: string
}

export interface Match {
  id: string
  otherHandle: string
  offerItemId: string    // what YOU have
  wantItemId: string     // what THEY have (you want)
  status: 'pending' | 'accepted' | 'declined' | 'shipped' | 'completed'
  createdAt: string
}

export interface AppState {
  profile: UserProfile | null
  inventory: InventoryEntry[]
  wishlist: WishlistEntry[]
  matches: Match[]
  completedTrades: number
}

const STORAGE_KEY = 'miniswap_mvp_state'

const DEFAULT_STATE: AppState = {
  profile: null,
  inventory: [],
  wishlist: [],
  matches: [],
  completedTrades: 0,
}

export function loadState(): AppState {
  if (typeof window === 'undefined') return DEFAULT_STATE
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_STATE
    return { ...DEFAULT_STATE, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_STATE
  }
}

export function saveState(state: AppState): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function clearState(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(STORAGE_KEY)
}

// ── MATCH ENGINE ────────────────────────────────────────────────────────────

export interface MatchSuggestion {
  score: number
  offerItem: Item        // what you have that they want
  wantItem: Item         // what they have that you want
  otherHandle: string
  rarityBonus: number
  priorityBonus: number
}

const RARITY_SCORE: Record<string, number> = {
  legendary:   100,
  iconic:      60,
  luxury:      40,
  'ultra-rare':25,
  rare:        12,
  common:       5,
}

// Simulated other users for MVP demo (would be real DB in production)
export const DEMO_USERS: Array<{
  handle: string
  inventory: string[]   // item IDs they have
  wishlist: string[]    // item IDs they want
  state: string
  trustScore: number
}> = [
  {
    handle: '@colecionadora_sp',
    inventory: ['ftf-lux-005', 'ftf-lux-008', 'ftf-ur-006', 'ftf-r-006', 'ftf-c-001'],
    wishlist:  ['ftf-c-014', 'ftf-c-013', 'ftf-ur-004', 'ftf-c-007', 'ftf-r-001'],
    state: 'SP',
    trustScore: 95,
  },
  {
    handle: '@mini_vicia_rj',
    inventory: ['ftf-ur-004', 'ftf-ur-005', 'ftf-c-014', 'ftf-c-019', 'ftf-r-009'],
    wishlist:  ['ftf-lux-005', 'ftf-ur-006', 'ftf-c-001', 'ftf-r-007', 'ftf-ico-001'],
    state: 'RJ',
    trustScore: 87,
  },
  {
    handle: '@frigo_collector',
    inventory: ['ftf-ico-001', 'ftf-ico-003', 'ftf-r-001', 'ftf-r-002', 'ftf-c-004'],
    wishlist:  ['ftf-lux-008', 'ftf-ur-003', 'ftf-ur-006', 'ftf-c-019', 'ftf-r-010'],
    state: 'MG',
    trustScore: 92,
  },
  {
    handle: '@minibrands_bsb',
    inventory: ['ftf-lux-008', 'ftf-ur-003', 'ftf-c-019', 'ftf-r-010', 'ftf-c-013'],
    wishlist:  ['ftf-ico-002', 'ftf-ico-004', 'ftf-lux-001', 'ftf-ur-001', 'ftf-r-006'],
    state: 'DF',
    trustScore: 78,
  },
  {
    handle: '@fridge_hunter',
    inventory: ['ftf-ico-002', 'ftf-ico-004', 'ftf-r-003', 'ftf-r-004', 'ftf-c-010'],
    wishlist:  ['ftf-lux-005', 'ftf-lux-008', 'ftf-ur-004', 'ftf-c-001', 'ftf-r-009'],
    state: 'RS',
    trustScore: 83,
  },
  {
    handle: '@swap_queen_pr',
    inventory: ['ftf-r-005', 'ftf-r-007', 'ftf-r-008', 'ftf-c-016', 'ftf-c-017'],
    wishlist:  ['ftf-ico-001', 'ftf-ico-003', 'ftf-lux-004', 'ftf-ur-005', 'ftf-r-001'],
    state: 'PR',
    trustScore: 90,
  },
]

export function calculateMatches(
  myInventory: InventoryEntry[],
  myWishlist: WishlistEntry[],
  myState: string
): MatchSuggestion[] {
  const myInventoryIds = myInventory.map(e => e.itemId)
  const myWishlistIds  = myWishlist.map(e => e.itemId)

  const suggestions: MatchSuggestion[] = []

  for (const user of DEMO_USERS) {
    // Items I have that they want
    const iCanOffer = myInventoryIds.filter(id => user.wishlist.includes(id))
    // Items they have that I want
    const theyHaveIWant = user.inventory.filter(id => myWishlistIds.includes(id))

    if (iCanOffer.length === 0 || theyHaveIWant.length === 0) continue

    // Build all pairs and score them
    for (const offerItemId of iCanOffer) {
      for (const wantItemId of theyHaveIWant) {
        const offerItem = getItemById(offerItemId)
        const wantItem  = getItemById(wantItemId)
        if (!offerItem || !wantItem) continue

        const rarityBonus   = RARITY_SCORE[wantItem.rarity] ?? 0
        const priorityEntry = myWishlist.find(w => w.itemId === wantItemId)
        const priorityBonus = (priorityEntry?.priority ?? 1) * 15
        const regionBonus   = user.state === myState ? 10 : 0
        const trustBonus    = Math.floor(user.trustScore / 20)

        const score = 30 + rarityBonus + priorityBonus + regionBonus + trustBonus

        suggestions.push({
          score,
          offerItem,
          wantItem,
          otherHandle: user.handle,
          rarityBonus,
          priorityBonus,
        })
      }
    }
  }

  // Sort by score desc, deduplicate by otherHandle (keep best match per user)
  const seen = new Set<string>()
  return suggestions
    .sort((a, b) => b.score - a.score)
    .filter(s => {
      if (seen.has(s.otherHandle)) return false
      seen.add(s.otherHandle)
      return true
    })
    .slice(0, 10)
}
