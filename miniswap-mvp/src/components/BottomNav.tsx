// src/components/BottomNav.tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, Zap, MessageCircle, User } from 'lucide-react'

interface Props {
  matchCount?: number
}

export default function BottomNav({ matchCount = 0 }: Props) {
  const pathname = usePathname()

  const links = [
    { href: '/colecao', icon: BookOpen, label: 'Coleção' },
    { href: '/matches', icon: Zap, label: 'Matches', badge: matchCount },
    { href: '/chat', icon: MessageCircle, label: 'Chat' },
    { href: '/profile', icon: User, label: 'Perfil' },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-slate-900/95 backdrop-blur-sm border-t border-slate-800">
      <div className="max-w-md mx-auto flex items-center justify-around py-2 pb-safe">
        {links.map(link => {
          const isActive = pathname === link.href || pathname?.startsWith(link.href + '/')
          const Icon = link.icon
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-lg transition-all relative ${
                isActive
                  ? link.href === '/matches'
                    ? 'text-orange-400'
                    : 'text-teal-400'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <Icon size={22} />
              <span className="text-[10px] font-medium">{link.label}</span>
              {link.badge !== undefined && link.badge > 0 && (
                <span className="absolute -top-0.5 right-1 bg-orange-500 text-white text-[9px] font-bold min-w-[16px] h-4 flex items-center justify-center rounded-full px-1">
                  {link.badge}
                </span>
              )}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
