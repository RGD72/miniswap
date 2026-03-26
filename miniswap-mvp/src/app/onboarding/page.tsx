// src/app/onboarding/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/context'
import { ArrowRight, Mail, Lock, User, MapPin, Loader2, Sparkles, Shield, Truck, Repeat } from 'lucide-react'

type Step = 'welcome' | 'auth' | 'handle' | 'location' | 'done'

export default function OnboardingPage() {
  const router = useRouter()
  const { user, profile, signUp, signIn, createProfile } = useApp()
  const [step, setStep] = useState<Step>(user ? (profile ? 'done' : 'handle') : 'welcome')

  // Auth fields
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(true)
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  // Profile fields
  const [handle, setHandle] = useState('')
  const [handleError, setHandleError] = useState('')
  const [cep, setCep] = useState('')
  const [state, setState] = useState('')
  const [city, setCity] = useState('')
  const [locationLoading, setLocationLoading] = useState(false)
  const [profileLoading, setProfileLoading] = useState(false)

  // If already fully set up, redirect
  useEffect(() => {
    if (user && profile) {
      router.replace('/colecao')
    }
  }, [user, profile, router])

  // If user exists but no profile, skip to handle
  useEffect(() => {
    if (user && !profile && step === 'welcome') {
      setStep('handle')
    }
  }, [user, profile, step])

  const handleAuth = async () => {
    setAuthError('')
    setAuthLoading(true)
    const fn = isSignUp ? signUp : signIn
    const { error } = await fn(email, password)
    setAuthLoading(false)
    if (error) {
      setAuthError(error)
    } else {
      setStep('handle')
    }
  }

  const handleCepLookup = async (value: string) => {
    const clean = value.replace(/\D/g, '')
    setCep(clean)
    if (clean.length === 8) {
      setLocationLoading(true)
      try {
        const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`)
        const data = await res.json()
        if (!data.erro) {
          setState(data.uf || '')
          setCity(data.localidade || '')
        }
      } catch { /* ignore */ }
      setLocationLoading(false)
    }
  }

  const handleCreateProfile = async () => {
    if (!handle.startsWith('@')) {
      setHandleError('Handle deve começar com @')
      return
    }
    if (handle.length < 4) {
      setHandleError('Mínimo 4 caracteres')
      return
    }
    setProfileLoading(true)
    const { error } = await createProfile(handle, cep, state, city)
    setProfileLoading(false)
    if (error) {
      setHandleError(error.includes('duplicate') ? 'Handle já existe. Escolha outro.' : error)
    } else {
      setStep('done')
      setTimeout(() => router.replace('/colecao'), 1500)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white">
      <div className="max-w-md mx-auto px-5 py-8">

        {/* ── WELCOME ────────────────────────────── */}
        {step === 'welcome' && (
          <div className="space-y-8 animate-fade-in">
            <div className="text-center pt-12">
              <div className="text-6xl mb-4">🧊</div>
              <h1 className="text-3xl font-bold tracking-tight">
                <span className="text-orange-400">Mini</span>Swap
              </h1>
              <p className="text-slate-400 mt-2 text-lg">Fill the Fridge Edition</p>
            </div>

            <div className="bg-slate-800/50 rounded-2xl p-5 border border-slate-700">
              <p className="text-center text-slate-300 leading-relaxed">
                Troque suas <strong className="text-white">duplicatas</strong> por itens que faltam na sua coleção.
                <span className="block mt-2 text-orange-400 font-medium">
                  R$20 de frete &gt; R$150 em blind boxes
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: <Repeat size={20} />, text: 'Match automático' },
                { icon: <Shield size={20} />, text: '100% anônimo' },
                { icon: <Truck size={20} />, text: 'Envio por correio' },
                { icon: <Sparkles size={20} />, text: '63+ itens' },
              ].map((f, i) => (
                <div key={i} className="bg-slate-800/30 rounded-xl p-3 flex items-center gap-2 border border-slate-700/50">
                  <span className="text-orange-400">{f.icon}</span>
                  <span className="text-sm text-slate-300">{f.text}</span>
                </div>
              ))}
            </div>

            <button
              onClick={() => setStep('auth')}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2 transition-all"
            >
              Começar <ArrowRight size={18} />
            </button>
          </div>
        )}

        {/* ── AUTH ────────────────────────────────── */}
        {step === 'auth' && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center pt-8">
              <div className="text-4xl mb-3">🔐</div>
              <h2 className="text-2xl font-bold">{isSignUp ? 'Criar Conta' : 'Entrar'}</h2>
              <p className="text-slate-400 mt-1">
                {isSignUp ? 'Crie sua conta para começar a trocar' : 'Bem-vindo de volta!'}
              </p>
            </div>

            <div className="space-y-4">
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3.5 pl-11 pr-4 text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  placeholder="Senha (mín. 6 caracteres)"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3.5 pl-11 pr-4 text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            {authError && (
              <p className="text-red-400 text-sm text-center">{authError}</p>
            )}

            <button
              onClick={handleAuth}
              disabled={authLoading || !email || password.length < 6}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2 transition-all"
            >
              {authLoading ? <Loader2 size={18} className="animate-spin" /> : null}
              {isSignUp ? 'Criar Conta' : 'Entrar'}
            </button>

            <button
              onClick={() => { setIsSignUp(!isSignUp); setAuthError('') }}
              className="w-full text-slate-400 text-sm py-2 hover:text-white transition-colors"
            >
              {isSignUp ? 'Já tem conta? Entrar' : 'Não tem conta? Criar'}
            </button>
          </div>
        )}

        {/* ── HANDLE ─────────────────────────────── */}
        {step === 'handle' && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center pt-8">
              <div className="text-4xl mb-3">🎭</div>
              <h2 className="text-2xl font-bold">Escolha seu @handle</h2>
              <p className="text-slate-400 mt-1">Esse é o único nome que outros usuários vão ver</p>
            </div>

            <div className="relative">
              <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="@seu_nome_anonimo"
                value={handle}
                onChange={e => {
                  let v = e.target.value.toLowerCase().replace(/[^a-z0-9_@]/g, '')
                  if (!v.startsWith('@')) v = '@' + v
                  setHandle(v)
                  setHandleError('')
                }}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3.5 pl-11 pr-4 text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
              />
            </div>

            {handleError && <p className="text-red-400 text-sm text-center">{handleError}</p>}

            <button onClick={() => { if (handle.length >= 4) setStep('location') }}
              disabled={handle.length < 4}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2 transition-all"
            >
              Próximo <ArrowRight size={18} />
            </button>
          </div>
        )}

        {/* ── LOCATION ───────────────────────────── */}
        {step === 'location' && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center pt-8">
              <div className="text-4xl mb-3">📍</div>
              <h2 className="text-2xl font-bold">Seu endereço</h2>
              <p className="text-slate-400 mt-1">Usado apenas para gerar a etiqueta de envio. Nunca é revelado.</p>
            </div>

            <div className="space-y-4">
              <div className="relative">
                <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="CEP (ex: 01310100)"
                  value={cep}
                  onChange={e => handleCepLookup(e.target.value)}
                  maxLength={8}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3.5 pl-11 pr-4 text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
                />
                {locationLoading && <Loader2 size={16} className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-orange-400" />}
              </div>

              {city && state && (
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 text-center">
                  <span className="text-lg">{city}, {state}</span>
                </div>
              )}
            </div>

            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3">
              <p className="text-blue-300 text-xs text-center">
                🔒 Seu endereço é criptografado e nunca será visível para outros usuários.
              </p>
            </div>

            <button
              onClick={handleCreateProfile}
              disabled={profileLoading || !state}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2 transition-all"
            >
              {profileLoading ? <Loader2 size={18} className="animate-spin" /> : null}
              Criar Perfil
            </button>
          </div>
        )}

        {/* ── DONE ───────────────────────────────── */}
        {step === 'done' && (
          <div className="space-y-6 animate-fade-in text-center pt-20">
            <div className="text-6xl animate-bounce-in">🎉</div>
            <h2 className="text-2xl font-bold">Tudo pronto!</h2>
            <p className="text-slate-400">Preparando sua coleção...</p>
            <Loader2 size={24} className="animate-spin mx-auto text-orange-400" />
          </div>
        )}
      </div>
    </div>
  )
}
