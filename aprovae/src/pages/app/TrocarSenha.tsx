import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, traduzirErro } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { problemasSenha } from '../../lib/validacao'
import { Alerta } from '../../components/Alerta'
import { CampoSenha } from '../../components/CampoSenha'

export default function TrocarSenha() {
  const { profile, recarregarPerfil } = useAuth()
  const navigate = useNavigate()
  const [senha, setSenha] = useState('')
  const [conf, setConf] = useState('')
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const obrigatorio = !!profile?.deve_trocar_senha

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(''); setOk(false)
    if (problemasSenha(senha).length) return setErro('A senha não atende aos requisitos.')
    if (senha !== conf) return setErro('As senhas não conferem.')
    setEnviando(true)
    const { error } = await supabase.auth.updateUser({ password: senha })
    if (error) { setEnviando(false); return setErro(traduzirErro(error.message)) }
    const { error: e2 } = await supabase.rpc('concluir_troca_senha')
    setEnviando(false)
    if (e2) return setErro(traduzirErro(e2.message))
    await recarregarPerfil()
    setSenha(''); setConf('')
    if (obrigatorio) navigate('/app', { replace: true })
    else setOk(true)
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-extrabold sm:text-3xl">{obrigatorio ? 'Crie uma nova senha' : 'Trocar senha'}</h1>
      {obrigatorio && <p className="mt-2 text-texto-suave">Por segurança, troque a senha inicial antes de continuar.</p>}
      <form onSubmit={enviar} className="cartao mt-6 flex flex-col gap-4" noValidate>
        {erro && <Alerta tipo="erro">{erro}</Alerta>}
        {ok && <Alerta tipo="sucesso">Senha alterada com sucesso.</Alerta>}
        <CampoSenha rotulo="Nova senha" valor={senha} onChange={setSenha} autoComplete="new-password" mostrarRegras />
        <CampoSenha rotulo="Repita a nova senha" valor={conf} onChange={setConf} autoComplete="new-password" />
        <button type="submit" className="btn btn-primario" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar nova senha'}</button>
      </form>
    </div>
  )
}
