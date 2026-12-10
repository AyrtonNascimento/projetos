import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, traduzirErro } from '../../lib/servidor'
import { useAuth } from '../../lib/auth'
import { problemasSenha } from '../../lib/validacao'
import type { Profile } from '../../lib/tipos'
import { Alerta } from '../../components/Alerta'
import { CampoSenha } from '../../components/CampoSenha'
import { CaixaAuth } from './CaixaAuth'

/** Destino do link de recuperação enviado por e-mail (…/redefinir-senha?token=…). */
export default function RedefinirSenha() {
  const { definirPerfil } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [senha, setSenha] = useState('')
  const [conf, setConf] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (!/^[0-9a-f]{64}$/.test(token)) {
    return (
      <CaixaAuth titulo="Link inválido ou expirado">
        <div className="flex flex-col gap-4">
          <p className="text-texto-suave">Peça um novo link de recuperação de senha.</p>
          <Link to="/esqueci-senha" className="btn btn-primario">Pedir novo link</Link>
        </div>
      </CaixaAuth>
    )
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    if (problemasSenha(senha).length) return setErro('A senha não atende aos requisitos.')
    if (senha !== conf) return setErro('As senhas não conferem.')
    setEnviando(true)
    try {
      const r = await api<{ perfil: Profile }>('redefinir_senha', { token, senha })
      definirPerfil(r.perfil)
      navigate('/app', { replace: true })
    } catch (err) {
      setEnviando(false)
      setErro(traduzirErro((err as Error).message))
    }
  }

  return (
    <CaixaAuth titulo="Criar nova senha">
      <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
        {erro && <Alerta tipo="erro">{erro}</Alerta>}
        {erro.includes('expirado') && <Link to="/esqueci-senha" className="btn btn-secundario">Pedir novo link</Link>}
        <CampoSenha rotulo="Nova senha" valor={senha} onChange={setSenha} autoComplete="new-password" mostrarRegras />
        <CampoSenha rotulo="Repita a nova senha" valor={conf} onChange={setConf} autoComplete="new-password" />
        <button type="submit" className="btn btn-primario" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar nova senha'}</button>
      </form>
    </CaixaAuth>
  )
}
