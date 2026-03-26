# CLAUDE.md — MiniSwap MVP

Este arquivo guia o Claude Code ao trabalhar neste projeto.

## O que é este projeto

App mobile-first de troca anônima de Mini Brands Fill the Fridge. Usuários cadastram itens que têm (para trocar) e itens que querem. O algoritmo faz match automático. Trocas acontecem exclusivamente por correio — nunca encontros pessoais. Identidade e endereço são sempre anônimos.

## Arquitetura atual (MVP)

- **Next.js 14 App Router** + **Supabase** (Auth, PostgreSQL, Realtime, RLS)
- **Supabase client** — `src/lib/supabase.ts` (singleton, types, rarity config)
- **Context** — `src/lib/context.tsx` (auth + data loading + CRUD actions)
- **Catálogo** — 74 itens no Supabase `catalog_items` table (seeded via migration)
- **Auth** — email/password with auto-confirm trigger (no email verification for MVP)
- **Chat** — Supabase Realtime (postgres_changes on `chat_messages`)
- **Escrow** — `shipments` table with tracking codes, status timeline
- **Trust** — `increment_trust` RPC function, displayed in profile

## Tabelas Supabase

- `catalog_items` — 74 itens com rarity_tier, emoji, brand, rarity_score
- `profiles` — handle, avatar_seed, cep, state, city, trust_score
- `user_inventory` — user_id + catalog_item_id + quantity
- `user_wishlist` — user_id + catalog_item_id + priority
- `matches` — user_a_id, user_b_id, items_a_to_b, items_b_to_a, status, trade_code
- `shipments` — match_id, sender_id, receiver_id, tracking_code, status, rating
- `chat_messages` — match_id, sender_id, content, message_type, is_flagged
- `trade_disputes` — match_id, reporter_id, dispute_type

All tables have RLS policies. Realtime enabled for chat_messages and matches.

## Telas (rotas)

- `/` — redirect to /onboarding or /colecao
- `/onboarding` — 4-step: welcome → auth → handle → location (CEP via ViaCEP)
- `/colecao` — unified collection grid (T05) — tabs, search, rarity filter, Tenho/Quero actions
- `/matches` — match list with accept/reject, trade preview
- `/chat` — chat list (active trades)
- `/chat/[matchId]` — anonymous realtime chat (T08) with moderation (CPF, email, phone, URL blocked)
- `/troca/[matchId]` — escrow/shipping flow (T09) with tracking, receipt confirmation, rating
- `/profile` — handle, avatar, stats, trust score, rarity progress

## Convenções

- Mobile-first (max-width: 480px), sem responsividade para desktop no MVP
- Tailwind para estilos; evitar CSS inline quando possível
- Português brasileiro em toda UI voltada ao usuário
- Inglês para código, tipos, comentários técnicos
- Sem bibliotecas de UI externas — apenas lucide-react para ícones

## Catálogo de itens

74 itens no Supabase. Raridades:
- `legendary` — 2 itens (rarity_score: 100)
- `iconic` — 4 itens (rarity_score: 85)
- `ultra_rare` — 11 itens (rarity_score: 90)
- `luxury` — 8 itens (rarity_score: 70-75)
- `rare` — 10 itens (rarity_score: 60)
- `common` — 21 itens + 18 magnets (rarity_score: 10)

IDs: UUIDs (Supabase-generated)

## Como rodar

```bash
cd miniswap-mvp && npm install && npm run dev
```

Requires `.env.local` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Não fazer no MVP

- Nunca revelar endereço completo na UI
- Não implementar pagamentos ainda
- Não expandir para outras coleções ainda (só Fill the Fridge)
- Não adicionar login social (email simples basta)

## Próximas features

1. **Match engine automation** — cron/edge function to create matches from inventory+wishlist overlap
2. **Chain Match** — trocas trilaterais (A→B→C→A)
3. **Push notifications** — new match, new message, shipment status
4. **Photo upload** — replace emojis with real item photos
5. **PWA** — installable app for beta testers
