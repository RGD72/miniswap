// src/app/chat/[matchId]/page.tsx — Chat anônimo com Supabase Realtime
'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useApp } from '@/lib/context'
import { supabase, type ChatMessage } from '@/lib/supabase'
import { ArrowLeft, Send, AlertTriangle, Package, Loader2 } from 'lucide-react'

// Moderation: block personal data patterns
const BLOCKED_PATTERNS = [
  /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/,       // CPF
  /\b\d{5}-?\d{3}\b/,                          // CEP
  /\b[\w.-]+@[\w.-]+\.\w{2,}\b/,               // Email
  /\b\d{2}\s?\d{4,5}-?\d{4}\b/,                // Phone
  /(?:https?:\/\/|www\.)\S+/i,                  // URLs
  /\b(?:rua|avenida|av\.|alameda|travessa)\b/i, // Street addresses
]

function containsPersonalData(text: string): string | null {
  if (BLOCKED_PATTERNS[0].test(text)) return 'CPF detectado'
  if (BLOCKED_PATTERNS[1].test(text)) return 'CEP detectado'
  if (BLOCKED_PATTERNS[2].test(text)) return 'Email detectado'
  if (BLOCKED_PATTERNS[3].test(text)) return 'Telefone detectado'
  if (BLOCKED_PATTERNS[4].test(text)) return 'Link detectado'
  if (BLOCKED_PATTERNS[5].test(text)) return 'Endereço detectado'
  return null
}

export default function ChatPage() {
  const params = useParams()
  const router = useRouter()
  const matchId = params.matchId as string
  const { user, matches } = useApp()

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [moderationWarning, setModerationWarning] = useState('')
  const [otherHandle, setOtherHandle] = useState('...')
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const match = matches.find(m => m.id === matchId)

  // Load other user's handle
  useEffect(() => {
    if (!match || !user) return
    const otherId = match.user_a_id === user.id ? match.user_b_id : match.user_a_id
    supabase.from('profiles').select('handle').eq('id', otherId).single()
      .then(({ data }) => {
        if (data) setOtherHandle(data.handle)
      })
  }, [match, user])

  // Load initial messages
  useEffect(() => {
    if (!matchId) return
    supabase
      .from('chat_messages')
      .select('*')
      .eq('match_id', matchId)
      .eq('is_flagged', false)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data) setMessages(data)
      })
  }, [matchId])

  // Subscribe to realtime
  useEffect(() => {
    if (!matchId) return

    const channel = supabase
      .channel(`chat:${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `match_id=eq.${matchId}`,
        },
        (payload) => {
          const msg = payload.new as ChatMessage
          if (!msg.is_flagged) {
            setMessages(prev => {
              if (prev.find(m => m.id === msg.id)) return prev
              return [...prev, msg]
            })
          }
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [matchId])

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  const handleSend = useCallback(async () => {
    if (!newMessage.trim() || !user || sending) return

    // Moderation check
    const violation = containsPersonalData(newMessage)
    if (violation) {
      setModerationWarning(`🚫 Mensagem bloqueada: ${violation}. Por segurança, dados pessoais não são permitidos no chat.`)
      // Still save the message but flagged
      await supabase.from('chat_messages').insert({
        match_id: matchId,
        sender_id: user.id,
        content: newMessage,
        is_flagged: true,
        flag_reason: violation,
      })
      setNewMessage('')
      setTimeout(() => setModerationWarning(''), 5000)
      return
    }

    setSending(true)
    setModerationWarning('')
    const { error } = await supabase.from('chat_messages').insert({
      match_id: matchId,
      sender_id: user.id,
      content: newMessage.trim(),
      message_type: 'text',
    })
    if (!error) setNewMessage('')
    setSending(false)
    inputRef.current?.focus()
  }, [newMessage, user, matchId, sending])

  if (!match) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <div className="text-center">
          <p className="text-slate-400">Match não encontrado</p>
          <button onClick={() => router.back()} className="text-orange-400 mt-2">Voltar</button>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen bg-slate-900 text-white flex flex-col">
      {/* Header */}
      <div className="bg-slate-800/95 backdrop-blur-sm border-b border-slate-700 px-4 py-3 flex items-center gap-3 shrink-0">
        <button onClick={() => router.push('/chat')} className="text-slate-400 hover:text-white">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <p className="font-medium text-sm">{otherHandle}</p>
          <p className="text-[10px] text-slate-500">
            Troca #{match.trade_code?.slice(3, 11) || match.id.slice(0, 8)} — {match.status}
          </p>
        </div>
        <button
          onClick={() => router.push(`/troca/${matchId}`)}
          className="bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-all"
        >
          <Package size={12} /> Envio
        </button>
      </div>

      {/* System message */}
      <div className="px-4 py-2 bg-blue-500/5 border-b border-slate-800">
        <p className="text-[11px] text-blue-300 text-center">
          🔒 Chat anônimo — apenas @handles visíveis. Dados pessoais são bloqueados automaticamente.
        </p>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center py-8 text-slate-500 text-sm">
            <p>Nenhuma mensagem ainda.</p>
            <p className="text-xs mt-1">Combinem os detalhes do envio!</p>
          </div>
        )}

        {messages.map(msg => {
          const isMe = msg.sender_id === user?.id
          const isSystem = msg.message_type === 'system'

          if (isSystem) {
            return (
              <div key={msg.id} className="text-center">
                <span className="inline-block bg-slate-800 text-slate-400 text-xs px-3 py-1 rounded-full">
                  {msg.content}
                </span>
              </div>
            )
          }

          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                isMe
                  ? 'bg-orange-500 text-white rounded-br-sm'
                  : 'bg-slate-800 text-slate-200 rounded-bl-sm'
              }`}>
                <p className="text-sm leading-relaxed break-words">{msg.content}</p>
                <p className={`text-[9px] mt-1 ${isMe ? 'text-orange-200' : 'text-slate-500'}`}>
                  {new Date(msg.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Moderation warning */}
      {moderationWarning && (
        <div className="px-4 py-2 bg-red-500/10 border-t border-red-500/20">
          <p className="text-xs text-red-400 flex items-center gap-1.5">
            <AlertTriangle size={12} /> {moderationWarning}
          </p>
        </div>
      )}

      {/* Input */}
      <div className="bg-slate-800/95 backdrop-blur-sm border-t border-slate-700 px-4 py-3 pb-safe shrink-0">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            placeholder="Digite sua mensagem..."
            value={newMessage}
            onChange={e => setNewMessage(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
            className="flex-1 bg-slate-700 border border-slate-600 rounded-xl py-2.5 px-4 text-sm text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
          />
          <button
            onClick={handleSend}
            disabled={!newMessage.trim() || sending}
            className="bg-orange-500 hover:bg-orange-600 disabled:opacity-30 text-white p-2.5 rounded-xl transition-all"
          >
            {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
      </div>
    </div>
  )
}
