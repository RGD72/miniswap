// src/lib/context.tsx
'use client'

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase, type Profile, type CatalogItem, type UserInventoryRow, type UserWishlistRow, type MatchRow } from './supabase'
import type { User } from '@supabase/supabase-js'

interface AppContextValue {
  // Auth
  user: User | null
  profile: Profile | null
  isLoading: boolean

  // Catalog
  catalog: CatalogItem[]

  // Inventory & Wishlist
  inventory: UserInventoryRow[]
  wishlist: UserWishlistRow[]

  // Matches
  matches: MatchRow[]

  // Actions
  signUp: (email: string, password: string) => Promise<{ error: string | null }>
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  createProfile: (handle: string, cep: string, state: string, city: string) => Promise<{ error: string | null }>
  addToInventory: (catalogItemId: string, quantity?: number) => Promise<void>
  removeFromInventory: (catalogItemId: string) => Promise<void>
  addToWishlist: (catalogItemId: string, priority?: string) => Promise<void>
  removeFromWishlist: (catalogItemId: string) => Promise<void>
  updateWishlistPriority: (catalogItemId: string, priority: string) => Promise<void>
  refreshMatches: () => Promise<void>
  refreshData: () => Promise<void>
  runMatchEngine: () => Promise<number>
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [inventory, setInventory] = useState<UserInventoryRow[]>([])
  const [wishlist, setWishlist] = useState<UserWishlistRow[]>([])
  const [matches, setMatches] = useState<MatchRow[]>([])

  // Load catalog (public, once)
  const loadCatalog = useCallback(async () => {
    const { data } = await supabase
      .from('catalog_items')
      .select('*')
      .eq('is_active', true)
      .order('rarity_score', { ascending: false })
    if (data) setCatalog(data)
  }, [])

  // Load user data
  const loadUserData = useCallback(async (userId: string) => {
    const [profileRes, invRes, wishRes, matchRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('user_inventory').select('*, catalog_items(*)').eq('user_id', userId),
      supabase.from('user_wishlist').select('*, catalog_items(*)').eq('user_id', userId).eq('is_active', true),
      supabase.from('matches')
        .select('*')
        .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
        .not('status', 'eq', 'cancelado')
        .order('created_at', { ascending: false }),
    ])

    if (profileRes.data) setProfile(profileRes.data)
    if (invRes.data) setInventory(invRes.data)
    if (wishRes.data) setWishlist(wishRes.data)
    if (matchRes.data) setMatches(matchRes.data)
  }, [])

  // Init: check session + load catalog
  useEffect(() => {
    const init = async () => {
      const [{ data: { session } }] = await Promise.all([
        supabase.auth.getSession(),
        loadCatalog(),
      ])

      if (session?.user) {
        setUser(session.user)
        await loadUserData(session.user.id)
      }
      setIsLoading(false)
    }
    init()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        await loadUserData(session.user.id)
      } else {
        setProfile(null)
        setInventory([])
        setWishlist([])
        setMatches([])
      }
    })

    return () => subscription.unsubscribe()
  }, [loadCatalog, loadUserData])

  // ── Auth actions ──────────────────────────────────────────────────
  const signUp = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) return { error: error.message }
    // Auto sign-in after signup (MVP: email confirmation disabled in Supabase dashboard)
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    return { error: signInError?.message ?? null }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error?.message ?? null }
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
    setInventory([])
    setWishlist([])
    setMatches([])
  }, [])

  const createProfile = useCallback(async (handle: string, cep: string, state: string, city: string) => {
    if (!user) return { error: 'Não autenticado' }
    const avatarSeed = handle.replace('@', '') + Date.now().toString(36)
    const { error } = await supabase.from('profiles').insert({
      id: user.id,
      handle,
      avatar_seed: avatarSeed,
      cep,
      state,
      city,
    })
    if (!error) {
      await loadUserData(user.id)
    }
    return { error: error?.message ?? null }
  }, [user, loadUserData])

  // ── Inventory actions ─────────────────────────────────────────────
  const addToInventory = useCallback(async (catalogItemId: string, quantity = 1) => {
    if (!user) return
    // Remove from wishlist if present
    await supabase.from('user_wishlist')
      .delete()
      .eq('user_id', user.id)
      .eq('catalog_item_id', catalogItemId)

    const existing = inventory.find(i => i.catalog_item_id === catalogItemId)
    if (existing) {
      await supabase.from('user_inventory')
        .update({ quantity: existing.quantity + quantity })
        .eq('user_id', user.id)
        .eq('catalog_item_id', catalogItemId)
    } else {
      await supabase.from('user_inventory').insert({
        user_id: user.id,
        catalog_item_id: catalogItemId,
        quantity,
      })
    }
    await loadUserData(user.id)
  }, [user, inventory, loadUserData])

  const removeFromInventory = useCallback(async (catalogItemId: string) => {
    if (!user) return
    await supabase.from('user_inventory')
      .delete()
      .eq('user_id', user.id)
      .eq('catalog_item_id', catalogItemId)
    await loadUserData(user.id)
  }, [user, loadUserData])

  // ── Wishlist actions ──────────────────────────────────────────────
  const addToWishlist = useCallback(async (catalogItemId: string, priority = 'media') => {
    if (!user) return
    // Remove from inventory if present
    await supabase.from('user_inventory')
      .delete()
      .eq('user_id', user.id)
      .eq('catalog_item_id', catalogItemId)

    const existing = wishlist.find(w => w.catalog_item_id === catalogItemId)
    if (!existing) {
      await supabase.from('user_wishlist').insert({
        user_id: user.id,
        catalog_item_id: catalogItemId,
        priority,
      })
    }
    await loadUserData(user.id)
  }, [user, wishlist, loadUserData])

  const removeFromWishlist = useCallback(async (catalogItemId: string) => {
    if (!user) return
    await supabase.from('user_wishlist')
      .delete()
      .eq('user_id', user.id)
      .eq('catalog_item_id', catalogItemId)
    await loadUserData(user.id)
  }, [user, loadUserData])

  const updateWishlistPriority = useCallback(async (catalogItemId: string, priority: string) => {
    if (!user) return
    await supabase.from('user_wishlist')
      .update({ priority })
      .eq('user_id', user.id)
      .eq('catalog_item_id', catalogItemId)
    await loadUserData(user.id)
  }, [user, loadUserData])

  // ── Match actions ─────────────────────────────────────────────────
  const refreshMatches = useCallback(async () => {
    if (!user) return
    const { data } = await supabase.from('matches')
      .select('*')
      .or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`)
      .not('status', 'eq', 'cancelado')
      .order('created_at', { ascending: false })
    if (data) setMatches(data)
  }, [user])

  const refreshData = useCallback(async () => {
    if (!user) return
    await loadUserData(user.id)
  }, [user, loadUserData])

  const runMatchEngine = useCallback(async (): Promise<number> => {
    if (!user) return 0
    const { data, error } = await supabase.rpc('run_match_engine', { requesting_user_id: user.id })
    if (error) { console.error('Match engine error:', error); return 0 }
    await loadUserData(user.id)
    return data ?? 0
  }, [user, loadUserData])

  return (
    <AppContext.Provider value={{
      user, profile, isLoading, catalog,
      inventory, wishlist, matches,
      signUp, signIn, signOut, createProfile,
      addToInventory, removeFromInventory,
      addToWishlist, removeFromWishlist, updateWishlistPriority,
      refreshMatches, refreshData, runMatchEngine,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be inside AppProvider')
  return ctx
}
