import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase, traduzirErro } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { problemasSenha } from '../../lib/validacao'
import { Alerta } from '../../components/Alerta'
import { CampoSenha } from '../../components/CampoSenha'
import { Carregando } from '../../components/Rotas'
import { CaixaAuth } from './CaixaAuth'

/** Destino do link de recuperação enviado por e-mail. */
export default function RedefinirSenha() {
  const { carregando, session } = useAuth()
  const navigate = useNavigate()
  const [senha, setSenha] = useState('')
  const [conf, setConf] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (carregando) return <Carregando />
  if (!session) {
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
    const { error } = await supabase.auth.updateUser({ password: senha })
    if (error) { setEnviando(false); return setErro(traduzirErro(error.message)) }
    await supabase.rpc('concluir_troca_senha')
    void supabase.rpc('registrar_evento', { p_acao: 'senha_redefinida' })
    navigate('/app', { replace: true })
  }

  return (
    <CaixaAuth titulo="Criar nova senha">
      <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
        {erro && <Alerta tipo="erro">{erro}</Alerta>}
        <CampoSenha rotulo="Nova senha" valor={senha} onChange={setSenha} autoComplete="new-password" mostrarRegras />
        <CampoSenha rotulo="Repita a nova senha" valor={conf} onChange={setConf} autoComplete="new-password" />
        <button type="submit" className="btn btn-primario" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar nova senha'}</button>
      </form>
    </CaixaAuth>
  )
}
