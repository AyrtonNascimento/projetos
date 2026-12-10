import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase, traduzirErro } from '../../lib/supabase'
import { emailValido } from '../../lib/validacao'
import { Alerta } from '../../components/Alerta'
import { CaixaAuth } from './CaixaAuth'

export default function EsqueciSenha() {
  const [email, setEmail] = useState('')
  const [erro, setErro] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    if (!emailValido(email)) return setErro('Informe um e-mail válido.')
    setEnviando(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}redefinir-senha`,
    })
    setEnviando(false)
    if (error) return setErro(traduzirErro(error.message))
    setEnviado(true)
  }

  return (
    <CaixaAuth titulo="Recuperar senha" sub="Enviaremos um link para você criar uma nova senha.">
      {enviado ? (
        <div className="flex flex-col gap-4">
          <Alerta tipo="sucesso">Se houver uma conta com este e-mail, o link de recuperação chegará em alguns minutos. Confira também a caixa de spam.</Alerta>
          <Link to="/entrar" className="btn btn-secundario">Voltar para entrar</Link>
        </div>
      ) : (
        <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
          {erro && <Alerta tipo="erro">{erro}</Alerta>}
          <div className="campo">
            <label htmlFor="email" className="rotulo">E-mail da conta</label>
            <input id="email" type="email" className="entrada" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" required />
          </div>
          <button type="submit" className="btn btn-primario" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar link'}</button>
          <Link to="/entrar" className="self-start text-sm font-semibold text-primaria underline">Voltar para entrar</Link>
        </form>
      )}
    </CaixaAuth>
  )
}
