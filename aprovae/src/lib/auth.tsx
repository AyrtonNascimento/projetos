import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, aoPerderSessao } from './servidor'
import type { Profile } from './tipos'

interface AuthCtx {
  carregando: boolean
  /** perfil de quem está conectado (null = ninguém) */
  profile: Profile | null
  /** usado depois de entrar, cadastrar ou trocar a senha (a API já devolve o perfil) */
  definirPerfil: (p: Profile | null) => void
  recarregarPerfil: () => Promise<void>
  sair: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(true)
  const [profile, setProfile] = useState<Profile | null>(null)

  const recarregarPerfil = useCallback(async () => {
    try {
      const r = await api<{ perfil: Profile | null }>('sessao')
      setProfile(r.perfil)
    } catch (e) {
      console.error('Erro ao carregar a sessão', e)
    }
  }, [])

  useEffect(() => {
    let ativo = true
    void recarregarPerfil().finally(() => { if (ativo) setCarregando(false) })
    const parar = aoPerderSessao(() => setProfile(null))
    return () => { ativo = false; parar() }
  }, [recarregarPerfil])

  const sair = useCallback(async () => {
    try { await api('sair') } catch { /* sai mesmo sem conexão */ }
    setProfile(null)
  }, [])

  return (
    <Ctx.Provider value={{ carregando, profile, definirPerfil: setProfile, recarregarPerfil, sair }}>
      {children}
    </Ctx.Provider>
  )
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth fora do AuthProvider')
  return c
}
