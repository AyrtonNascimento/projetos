import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import type { Perfil } from '../lib/tipos'

export function Carregando() {
  return (
    <div className="flex min-h-[50dvh] items-center justify-center" role="status">
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-borda border-t-primaria" aria-hidden="true" />
      <span className="sr-only">Carregando…</span>
    </div>
  )
}

/** Exige sessão + perfil ativo. Força a troca de senha quando pedida. */
export function RotaAutenticada() {
  const { carregando, session, profile } = useAuth()
  const local = useLocation()
  if (carregando) return <Carregando />
  if (!session) return <Navigate to="/entrar" replace state={{ de: local.pathname }} />
  if (!profile) return <Carregando />
  if (!profile.ativo) return <Navigate to="/conta-desativada" replace />
  if (profile.deve_trocar_senha && local.pathname !== '/app/trocar-senha') return <Navigate to="/app/trocar-senha" replace />
  return <Outlet />
}

export function RotaPerfil({ perfis }: { perfis: Perfil[] }) {
  const { profile } = useAuth()
  if (!profile) return <Carregando />
  if (!perfis.includes(profile.perfil)) return <Navigate to="/app" replace />
  return <Outlet />
}

/** /app → painel adequado ao perfil */
export function RedirecionarPainel() {
  const { profile } = useAuth()
  if (!profile) return <Carregando />
  const destino = profile.perfil === 'admin' ? '/app/admin' : profile.perfil === 'professor' ? '/app/professor' : '/app/estudante'
  return <Navigate to={destino} replace />
}
