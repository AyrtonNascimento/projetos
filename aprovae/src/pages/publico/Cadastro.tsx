import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { supabase, traduzirErro } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { emailValido, idadeEm, problemasSenha } from '../../lib/validacao'
import { buscarMunicipios, UFS, type Municipio } from '../../lib/localidades'
import { VERSAO_TERMOS } from '../../lib/tipos'
import { Alerta } from '../../components/Alerta'
import { CampoSenha } from '../../components/CampoSenha'
import { CaixaAuth } from './CaixaAuth'

type Erros = Partial<Record<string, string>>

export default function Cadastro() {
  const { session } = useAuth()
  const navigate = useNavigate()

  const [perfil, setPerfil] = useState<'estudante' | 'professor'>('estudante')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [conf, setConf] = useState('')
  const [nasc, setNasc] = useState('')
  const [instituicao, setInstituicao] = useState('')
  const [uf, setUf] = useState('')
  const [municipios, setMunicipios] = useState<Municipio[]>([])
  const [municipioId, setMunicipioId] = useState('')
  const [municipioTexto, setMunicipioTexto] = useState('')
  const [ibgeFalhou, setIbgeFalhou] = useState(false)
  const [respNome, setRespNome] = useState('')
  const [respEmail, setRespEmail] = useState('')
  const [respConsente, setRespConsente] = useState(false)
  const [termos, setTermos] = useState(false)

  const [erros, setErros] = useState<Erros>({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [confirmarEmail, setConfirmarEmail] = useState(false)

  const idade = idadeEm(nasc)
  const crianca = idade !== null && idade < 12

  useEffect(() => {
    setMunicipios([]); setMunicipioId(''); setIbgeFalhou(false)
    if (!uf) return
    let ativo = true
    buscarMunicipios(uf).then((l) => ativo && setMunicipios(l)).catch(() => ativo && setIbgeFalhou(true))
    return () => { ativo = false }
  }, [uf])

  if (session && !confirmarEmail) return <Navigate to="/app" replace />

  function validar(): Erros {
    const e: Erros = {}
    if (nome.trim().split(/\s+/).length < 2) e.nome = 'Informe nome e sobrenome.'
    if (!emailValido(email)) e.email = 'Informe um e-mail válido.'
    if (problemasSenha(senha).length) e.senha = 'A senha não atende aos requisitos.'
    if (senha !== conf) e.conf = 'As senhas não conferem.'
    if (idade === null) e.nasc = 'Informe uma data de nascimento válida.'
    else if (idade < 8) e.nasc = 'Confira a data de nascimento.'
    else if (perfil === 'professor' && idade < 18) e.nasc = 'O perfil de professor exige maioridade.'
    if (perfil === 'professor' && instituicao.trim().length < 2) e.inst = 'Informe onde você leciona.'
    if (!uf) e.uf = 'Selecione o estado.'
    if (ibgeFalhou ? municipioTexto.trim().length < 2 : !municipioId) e.municipio = 'Informe o município.'
    if (crianca) {
      if (respNome.trim().split(/\s+/).length < 2) e.respNome = 'Informe o nome completo do responsável.'
      if (!emailValido(respEmail)) e.respEmail = 'Informe o e-mail do responsável.'
      else if (respEmail.trim().toLowerCase() === email.trim().toLowerCase()) e.respEmail = 'Use um e-mail diferente do e-mail do estudante.'
      if (!respConsente) e.respConsente = 'É necessário o consentimento do responsável.'
    }
    if (!termos) e.termos = 'É preciso aceitar os termos e a política de privacidade.'
    return e
  }

  async function enviar(ev: FormEvent) {
    ev.preventDefault()
    setErroGeral('')
    const e = validar()
    setErros(e)
    if (Object.keys(e).length) {
      setErroGeral('Há campos para corrigir. Veja as mensagens abaixo de cada campo.')
      const primeiro = document.querySelector<HTMLElement>('[aria-invalid="true"]')
      primeiro?.focus()
      return
    }
    const mun = municipios.find((m) => String(m.id) === municipioId)
    setEnviando(true)
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: {
        emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}app`,
        data: {
          nome_completo: nome.trim().replace(/\s+/g, ' '),
          perfil,
          data_nascimento: nasc,
          instituicao: instituicao.trim(),
          uf,
          municipio: mun?.nome ?? municipioTexto.trim(),
          municipio_ibge: mun?.id ?? null,
          responsavel_nome: crianca ? respNome.trim() : '',
          responsavel_email: crianca ? respEmail.trim() : '',
          termos_versao: VERSAO_TERMOS,
        },
      },
    })
    setEnviando(false)
    if (error) return setErroGeral(traduzirErro(error.message))
    // Supabase devolve usuário sem identidades quando o e-mail já existe (proteção contra enumeração)
    if (data.user && data.user.identities?.length === 0) {
      return setErroGeral('Já existe uma conta com este e-mail. Tente entrar ou recuperar a senha.')
    }
    if (data.session) navigate('/app', { replace: true })
    else setConfirmarEmail(true)
  }

  if (confirmarEmail) {
    return (
      <CaixaAuth titulo="Confirme seu e-mail">
        <div className="flex flex-col gap-4">
          <Alerta tipo="sucesso">
            Enviamos um link de confirmação para <strong>{email.trim()}</strong>. Abra o e-mail e clique no link para ativar sua conta.
          </Alerta>
          <p className="text-sm text-texto-suave">Não chegou? Confira a caixa de spam e aguarde alguns minutos.</p>
          <Link to="/entrar" className="btn btn-secundario">Ir para entrar</Link>
        </div>
      </CaixaAuth>
    )
  }

  return (
    <CaixaAuth
      titulo="Criar conta"
      largura="max-w-2xl"
      sub={<>Já tem conta? <Link to="/entrar" className="font-semibold text-primaria underline">Entrar</Link>. Campos com * são obrigatórios.</>}
    >
      <form onSubmit={enviar} className="flex flex-col gap-6" noValidate>
        {erroGeral && <Alerta tipo="erro">{erroGeral}</Alerta>}

        <fieldset className="flex flex-col gap-2">
          <legend className="rotulo mb-2">Você é… *</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {([['estudante', 'Estudante', 'Quero estudar e me preparar'], ['professor', 'Professor(a)', 'Quero acompanhar turmas']] as const).map(([v, r, d]) => (
              <label key={v} className={`flex cursor-pointer gap-3 rounded-xl border-2 p-4 ${perfil === v ? 'border-primaria bg-superficie-2' : 'border-borda'}`}>
                <input type="radio" name="perfil" value={v} checked={perfil === v} onChange={() => setPerfil(v)} className="mt-1 h-5 w-5 accent-[var(--primaria)]" />
                <span><span className="block font-semibold">{r}</span><span className="text-sm text-texto-suave">{d}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="nome" rotulo="Nome completo *" erro={erros.nome} className="sm:col-span-2">
            <input id="nome" className="entrada" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" aria-invalid={!!erros.nome} aria-describedby={erros.nome ? 'nome-erro' : undefined} />
          </Campo>
          <Campo id="email" rotulo="E-mail *" erro={erros.email} className="sm:col-span-2">
            <input id="email" type="email" className="entrada" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" aria-invalid={!!erros.email} aria-describedby={erros.email ? 'email-erro' : undefined} />
          </Campo>
          <CampoSenha rotulo="Senha *" valor={senha} onChange={setSenha} autoComplete="new-password" mostrarRegras erro={erros.senha} />
          <CampoSenha rotulo="Repita a senha *" valor={conf} onChange={setConf} autoComplete="new-password" erro={erros.conf} />
          <Campo id="nasc" rotulo="Data de nascimento *" erro={erros.nasc}>
            <input id="nasc" type="date" className="entrada" value={nasc} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setNasc(e.target.value)} autoComplete="bday" aria-invalid={!!erros.nasc} aria-describedby={erros.nasc ? 'nasc-erro' : undefined} />
          </Campo>
          <Campo id="inst" rotulo={`Instituição de ensino${perfil === 'professor' ? ' *' : ' (opcional)'}`} ajuda="Escola, cursinho ou universidade." erro={erros.inst}>
            <input id="inst" className="entrada" value={instituicao} onChange={(e) => setInstituicao(e.target.value)} autoComplete="organization" maxLength={200} aria-invalid={!!erros.inst} aria-describedby={erros.inst ? 'inst-erro' : undefined} />
          </Campo>
          <Campo id="uf" rotulo="Estado *" erro={erros.uf}>
            <select id="uf" className="entrada" value={uf} onChange={(e) => setUf(e.target.value)} aria-invalid={!!erros.uf} aria-describedby={erros.uf ? 'uf-erro' : undefined}>
              <option value="">Selecione</option>
              {UFS.map((u) => <option key={u.sigla} value={u.sigla}>{u.nome}</option>)}
            </select>
          </Campo>
          <Campo id="mun" rotulo="Município *" erro={erros.municipio}>
            {ibgeFalhou ? (
              <input id="mun" className="entrada" value={municipioTexto} onChange={(e) => setMunicipioTexto(e.target.value)} autoComplete="address-level2" aria-invalid={!!erros.municipio} aria-describedby={erros.municipio ? 'mun-erro' : undefined} />
            ) : (
              <select id="mun" className="entrada" value={municipioId} onChange={(e) => setMunicipioId(e.target.value)} disabled={!uf || !municipios.length} aria-invalid={!!erros.municipio} aria-describedby={erros.municipio ? 'mun-erro' : undefined}>
                <option value="">{!uf ? 'Escolha o estado primeiro' : municipios.length ? 'Selecione' : 'Carregando…'}</option>
                {municipios.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
              </select>
            )}
          </Campo>
        </div>

        {crianca && (
          <fieldset className="flex flex-col gap-4 rounded-2xl border-2 border-destaque p-4">
            <legend className="px-2 font-bold">Responsável legal (menores de 12 anos)</legend>
            <p className="text-sm text-texto-suave">
              Pela LGPD (art. 14), o cadastro de crianças precisa do consentimento de um dos pais ou responsável legal.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo id="rnome" rotulo="Nome do responsável *" erro={erros.respNome}>
                <input id="rnome" className="entrada" value={respNome} onChange={(e) => setRespNome(e.target.value)} aria-invalid={!!erros.respNome} aria-describedby={erros.respNome ? 'rnome-erro' : undefined} />
              </Campo>
              <Campo id="remail" rotulo="E-mail do responsável *" erro={erros.respEmail}>
                <input id="remail" type="email" className="entrada" value={respEmail} onChange={(e) => setRespEmail(e.target.value)} inputMode="email" aria-invalid={!!erros.respEmail} aria-describedby={erros.respEmail ? 'remail-erro' : undefined} />
              </Campo>
            </div>
            <Marcar id="rcons" checked={respConsente} onChange={setRespConsente} erro={erros.respConsente}>
              Sou o responsável legal e autorizo o tratamento dos dados desta criança para uso da APROVAÊ.
            </Marcar>
          </fieldset>
        )}

        <Marcar id="termos" checked={termos} onChange={setTermos} erro={erros.termos}>
          Li e aceito os <Link to="/termos" target="_blank" className="font-semibold text-primaria underline">Termos de Uso</Link> e a{' '}
          <Link to="/privacidade" target="_blank" className="font-semibold text-primaria underline">Política de Privacidade</Link>. *
        </Marcar>

        <button type="submit" className="btn btn-primario text-lg" disabled={enviando}>{enviando ? 'Criando conta…' : 'Criar conta'}</button>
      </form>
    </CaixaAuth>
  )
}

function Campo({ id, rotulo, erro, ajuda, className = '', children }: { id: string; rotulo: string; erro?: string; ajuda?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`campo ${className}`}>
      <label htmlFor={id} className="rotulo">{rotulo}</label>
      {children}
      {ajuda && !erro && <p className="ajuda">{ajuda}</p>}
      {erro && <p id={`${id}-erro`} className="erro-campo">{erro}</p>}
    </div>
  )
}

function Marcar({ id, checked, onChange, erro, children }: { id: string; checked: boolean; onChange: (v: boolean) => void; erro?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-3">
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--primaria)]" aria-invalid={!!erro} aria-describedby={erro ? `${id}-erro` : undefined} />
        <label htmlFor={id} className="text-sm">{children}</label>
      </div>
      {erro && <p id={`${id}-erro`} className="erro-campo pl-8">{erro}</p>}
    </div>
  )
}
