import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, traduzirErro } from '../../lib/servidor'
import { useAuth } from '../../lib/auth'
import { problemasSenha } from '../../lib/validacao'
import type { Profile } from '../../lib/tipos'
import { Alerta } from '../../components/Alerta'
import { CampoSenha } from '../../components/CampoSenha'

export default function TrocarSenha() {
  const { profile, definirPerfil } = useAuth()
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
    try {
      const r = await api<{ perfil: Profile }>('trocar_senha', { senha })
      definirPerfil(r.perfil)
    } catch (err) {
      return setErro(traduzirErro((err as Error).message))
    } finally {
      setEnviando(false)
    }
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
