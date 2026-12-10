import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api, traduzirErro } from '../../lib/servidor'
import type { Profile } from '../../lib/tipos'
import { useAuth } from '../../lib/auth'
import { emailValido } from '../../lib/validacao'
import { Alerta } from '../../components/Alerta'
import { CampoSenha } from '../../components/CampoSenha'
import { CaixaAuth } from './CaixaAuth'

export default function Entrar() {
  const { profile, definirPerfil } = useAuth()
  const navigate = useNavigate()
  const local = useLocation()
  const de = (local.state as { de?: string } | null)?.de ?? '/app'
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (profile) return <Navigate to={de} replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    if (!emailValido(email)) return setErro('Informe um e-mail válido.')
    setEnviando(true)
    try {
      const r = await api<{ perfil: Profile }>('entrar', { email: email.trim(), senha })
      definirPerfil(r.perfil)
      navigate(de, { replace: true })
    } catch (err) {
      setEnviando(false)
      setErro(traduzirErro((err as Error).message))
    }
  }

  return (
    <CaixaAuth titulo="Entrar" sub={<>Ainda não tem conta? <Link to="/cadastro" className="font-semibold text-primaria underline">Crie grátis</Link>.</>}>
      <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
        {erro && <Alerta tipo="erro">{erro}</Alerta>}
        <div className="campo">
          <label htmlFor="email" className="rotulo">E-mail</label>
          <input id="email" type="email" className="entrada" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" required />
        </div>
        <CampoSenha rotulo="Senha" valor={senha} onChange={setSenha} autoComplete="current-password" />
        <Link to="/esqueci-senha" className="self-start text-sm font-semibold text-primaria underline">Esqueci minha senha</Link>
        <button type="submit" className="btn btn-primario mt-2" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </CaixaAuth>
  )
}
