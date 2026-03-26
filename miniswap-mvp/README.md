# 🧊 MiniSwap MVP

App de troca anônima de **Mini Brands Fill the Fridge** via correio, com matchmaking automático.

## Stack

- **Next.js 14** (App Router)
- **React 18** + **TypeScript**
- **Tailwind CSS**
- **localStorage** como banco de dados (MVP — sem backend)

---

## Rodando com Claude Code

```bash
# 1. Instalar dependências
npm install

# 2. Rodar em desenvolvimento
npm run dev

# 3. Abrir no browser
open http://localhost:3000
```

---

## Estrutura do projeto

```
src/
├── app/
│   ├── layout.tsx          # Root layout + Provider
│   ├── globals.css         # Tailwind + estilos globais
│   ├── page.tsx            # Redirect (onboarding ou matches)
│   ├── onboarding/         # Criação de conta (3 steps)
│   ├── catalog/            # Catálogo Fill the Fridge
│   ├── inventory/          # Itens que o usuário TEM
│   ├── wishlist/           # Itens que o usuário QUER
│   ├── matches/            # Motor de match + aceitar trocas
│   └── profile/            # Perfil + estatísticas
├── components/
│   ├── ItemCard.tsx        # Card de item (reutilizável)
│   └── BottomNav.tsx       # Navegação inferior
└── lib/
    ├── catalog.ts          # 60+ itens catalogados com raridade
    ├── store.ts            # Estado localStorage + algoritmo de match
    └── context.tsx         # Context API provider
```

---

## Catálogo Fill the Fridge

60+ itens organizados por raridade:

| Raridade    | Símbolo | Qtd | Exemplos |
|-------------|---------|-----|---------|
| Legendary   | ⭐      | 2   | Gelatin Cups, Caramel Flan |
| Iconic      | ♦️      | 4   | Ramuné, Hershey's, Olipop, Baskin-Robbins |
| Luxury      | ◇       | 8   | IHOP, Sushi Tray, Fresh Eggs, Ice Cube Bag |
| Ultra Rare  | 🔵      | 11  | Ramuné (3 sabores), Panda Express (3), Olipop (2) |
| Rare        | ○       | 10  | Hormel, Eggo, Black Label Bacon, Auntie Anne's |
| Common      | 🟩      | 19  | Kikkoman, Hershey's, Pizza Hut, Fresh Milk, etc. |
| Magnets     | 🧲      | 19  | Toast, Pizza, Coffee, Donut, Camera, etc. |

---

## Algoritmo de Match

```
score = 30 (base)
     + rarityScore[wantItem.rarity]   // 5–100 por raridade
     + priority × 15                  // 15–45 por prioridade
     + (sameState ? 10 : 0)           // bônus regional
     + trustScore / 20                // bônus reputação
```

Tipos de match:
- **Match Perfeito** (score 80+): notificação imediata
- **Match Parcial** (50–79): consolidado diário
- **Match de Raridade** (40+): sugestão semanal
- **Chain Match** (futuro premium): trocas trilaterais

---

## Privacidade & Anonimato

- **Handle anônimo** — nunca nome real
- **Endereço** — cadastrado uma vez, criptografado, nunca revelado a outros
- **Etiqueta postal** — gerada pelo sistema automaticamente
- **Chat** — moderado por IA, bloqueia dados pessoais
- **LGPD** — dados mínimos, exclusão total disponível

---

## Próximos passos (pós-MVP)

### Fase 2 — Backend real
- [ ] Supabase (PostgreSQL + Auth + Realtime)
- [ ] Tabelas: `users`, `inventory`, `wishlist`, `matches`, `trades`
- [ ] RLS (Row Level Security) para privacidade
- [ ] API de match rodando server-side

### Fase 3 — Funcionalidades
- [ ] Chat anônimo real (Supabase Realtime)
- [ ] Integração Melhor Envio (etiquetas reais)
- [ ] Rastreamento automático Correios
- [ ] Sistema de reputação pós-troca
- [ ] Push notifications (FCM)

### Fase 4 — Monetização
- [ ] Assinatura Premium (Stripe / Pagar.me)
- [ ] Taxa de Troca Garantida (seguro)
- [ ] MiniCoins (moeda virtual)
- [ ] Expansão para outras coleções (Labubu, Pokémon)

---

## Dados de teste (DEMO_USERS)

O MVP vem com 6 usuários simulados no `store.ts` para demonstrar o motor de match:

| Handle | Estado | Tem | Quer |
|--------|--------|-----|------|
| @colecionadora_sp | SP | Fresh Eggs, Ice Cube, Mike's Hot Honey... | Broccoli, Fruit Tray... |
| @mini_vicia_rj | RJ | Olipop Tropical, Olipop Grape... | Fresh Eggs, Mike's Hot Honey... |
| @frigo_collector | MG | Ramuné, Hormel Mac & Cheese... | Ice Cube, Ramuné Strawberry... |
| @minibrands_bsb | DF | Ice Cube, Ramuné Strawberry... | Hershey's, Baskin-Robbins... |
| @fridge_hunter | RS | Hershey's Syrup, Hormel Turkey... | Fresh Eggs, Olipop Tropical... |
| @swap_queen_pr | PR | Black Label Bacon (2x), Eggplant... | Ramuné, Sushi Tray... |

Para ver matches: adicione **Fresh Eggs** ou **Ice Cube** ao inventário e **Broccoli Florets** ou **Olipop** na wishlist.

---

## Variáveis de ambiente (futuro)

```env
# .env.local
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
MELHOR_ENVIO_TOKEN=
STRIPE_PUBLISHABLE_KEY=
```

---

## Early Adopter Feedback

Coletar feedback dos primeiros usuários sobre:
1. O algoritmo de match sugere pares relevantes?
2. O fluxo de onboarding é claro?
3. O conceito de troca anônima gera confiança?
4. Quais itens têm mais demanda de troca?
5. Disposição a pagar por funcionalidades premium?
