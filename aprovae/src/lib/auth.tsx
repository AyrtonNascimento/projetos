import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, supabaseConfigurado } from './supabase'
import type { Profile } from './tipos'

interface AuthCtx {
  carregando: boolean
  session: Session | null
  profile: Profile | null
  /** veio de um link de recuperação de senha */
  emRecuperacao: boolean
  recarregarPerfil: () => Promise<void>
  sair: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(supabaseConfigurado)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [emRecuperacao, setEmRecuperacao] = useState(false)

  const carregarPerfil = useCallback(async (uid: string | undefined) => {
    if (!uid) { setProfile(null); return }
    const { data, error } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
    if (error) console.error('Erro ao carregar perfil', error)
    setProfile((data as Profile) ?? null)
  }, [])

  useEffect(() => {
    if (!supabaseConfigurado) return
    let ativo = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!ativo) return
      setSession(data.session)
      await carregarPerfil(data.session?.user.id)
      if (ativo) setCarregando(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((evento, s) => {
      setSession(s)
      if (evento === 'PASSWORD_RECOVERY') setEmRecuperacao(true)
      if (evento === 'SIGNED_OUT') setEmRecuperacao(false)
      // fora do callback para evitar deadlock do cliente supabase
      setTimeout(() => { void carregarPerfil(s?.user.id) }, 0)
    })
    return () => { ativo = false; sub.subscription.unsubscribe() }
  }, [carregarPerfil])

  const recarregarPerfil = useCallback(() => carregarPerfil(session?.user.id), [carregarPerfil, session])

  const sair = useCallback(async () => {
    try { await supabase.rpc('registrar_evento', { p_acao: 'logout' }) } catch { /* sem bloqueio */ }
    await supabase.auth.signOut()
    setProfile(null)
  }, [])

  return (
    <Ctx.Provider value={{ carregando, session, profile, emRecuperacao, recarregarPerfil, sair }}>
      {children}
    </Ctx.Provider>
  )
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth fora do AuthProvider')
  return c
}
