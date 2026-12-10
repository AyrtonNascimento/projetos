import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase, traduzirErro } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { buscarMunicipios, UFS, type Municipio } from '../../lib/localidades'
import { NOME_PERFIL } from '../../lib/tipos'
import { Alerta } from '../../components/Alerta'

export default function MeuPerfil() {
  const { profile, session, recarregarPerfil } = useAuth()
  const [nome, setNome] = useState(profile?.nome_completo ?? '')
  const [instituicao, setInstituicao] = useState(profile?.instituicao ?? '')
  const [uf, setUf] = useState(profile?.uf ?? '')
  const [municipios, setMunicipios] = useState<Municipio[]>([])
  const [municipio, setMunicipio] = useState(profile?.municipio ?? '')
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!uf) return
    let ativo = true
    buscarMunicipios(uf).then((l) => ativo && setMunicipios(l)).catch(() => ativo && setMunicipios([]))
    return () => { ativo = false }
  }, [uf])

  if (!profile) return null

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setMsg(null)
    if (nome.trim().split(/\s+/).length < 2) return setMsg({ tipo: 'erro', texto: 'Informe nome e sobrenome.' })
    if (!uf || municipio.trim().length < 2) return setMsg({ tipo: 'erro', texto: 'Informe estado e município.' })
    const mun = municipios.find((m) => m.nome === municipio)
    setSalvando(true)
    const { error } = await supabase.from('profiles').update({
      nome_completo: nome.trim().replace(/\s+/g, ' '),
      instituicao: instituicao.trim() || null,
      uf,
      municipio: municipio.trim(),
      municipio_ibge: mun?.id ?? null,
    }).eq('id', profile!.id)
    setSalvando(false)
    if (error) return setMsg({ tipo: 'erro', texto: traduzirErro(error.message) })
    await recarregarPerfil()
    setMsg({ tipo: 'sucesso', texto: 'Dados atualizados.' })
  }

  async function baixarDados() {
    // Tudo o que a plataforma guarda sobre a pessoa (LGPD, art. 18)
    const [respostas, metas, listas] = await Promise.all([
      supabase.from('respostas').select('questao_id,alternativa,correta,tempo_segundos,criado_em').eq('estudante_id', profile!.id).order('criado_em'),
      supabase.from('metas_estudo').select('questoes_semana,minutos_semana,atualizado_em').eq('estudante_id', profile!.id),
      supabase.from('listas').select('titulo,filtros,questoes,criado_em').eq('autor_id', profile!.id),
    ])
    const dados = {
      conta: { email: session?.user.email, criada_em: session?.user.created_at }, perfil: profile,
      respostas: respostas.data ?? [], metas_estudo: metas.data ?? [], listas: listas.data ?? [],
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'meus-dados-aprovae.json' })
    a.click()
    URL.revokeObjectURL(url)
  }

  const dataNasc = new Date(profile.data_nascimento + 'T12:00:00').toLocaleDateString('pt-BR')

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Meu Perfil</h1>

      <dl className="cartao mt-6 grid gap-4 sm:grid-cols-3">
        <div className="min-w-0"><dt className="text-sm text-texto-suave">E-mail</dt><dd className="break-words font-semibold">{profile.email}</dd></div>
        <div><dt className="text-sm text-texto-suave">Perfil</dt><dd className="font-semibold">{NOME_PERFIL[profile.perfil]}</dd></div>
        <div><dt className="text-sm text-texto-suave">Nascimento</dt><dd className="font-semibold">{dataNasc}</dd></div>
      </dl>

      <form onSubmit={salvar} className="cartao mt-4 flex flex-col gap-4" noValidate>
        <h2 className="text-lg font-bold">Dados pessoais</h2>
        {msg && <Alerta tipo={msg.tipo}>{msg.texto}</Alerta>}
        <div className="campo">
          <label htmlFor="p-nome" className="rotulo">Nome completo</label>
          <input id="p-nome" className="entrada" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" />
        </div>
        <div className="campo">
          <label htmlFor="p-inst" className="rotulo">Instituição de ensino</label>
          <input id="p-inst" className="entrada" value={instituicao} onChange={(e) => setInstituicao(e.target.value)} maxLength={200} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="campo">
            <label htmlFor="p-uf" className="rotulo">Estado</label>
            <select id="p-uf" className="entrada" value={uf} onChange={(e) => { setUf(e.target.value); setMunicipio('') }}>
              <option value="">Selecione</option>
              {UFS.map((u) => <option key={u.sigla} value={u.sigla}>{u.nome}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="p-mun" className="rotulo">Município</label>
            {municipios.length ? (
              <select id="p-mun" className="entrada" value={municipio} onChange={(e) => setMunicipio(e.target.value)}>
                <option value="">Selecione</option>
                {municipios.map((m) => <option key={m.id} value={m.nome}>{m.nome}</option>)}
              </select>
            ) : (
              <input id="p-mun" className="entrada" value={municipio} onChange={(e) => setMunicipio(e.target.value)} />
            )}
          </div>
        </div>
        <button type="submit" className="btn btn-primario self-start" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar alterações'}</button>
      </form>

      <section className="cartao mt-4 flex flex-col gap-3">
        <h2 className="text-lg font-bold">Segurança e privacidade</h2>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link to="/app/trocar-senha" className="btn btn-secundario">Trocar senha</Link>
          <button type="button" className="btn btn-secundario" onClick={() => void baixarDados()}>Baixar meus dados</button>
        </div>
        <p className="text-sm text-texto-suave">
          Termos aceitos em {new Date(profile.termos_aceitos_em).toLocaleDateString('pt-BR')} (versão {profile.termos_versao}).
          Para corrigir a data de nascimento ou excluir a conta, fale com o encarregado de dados indicado na <Link to="/privacidade" className="underline">Política de Privacidade</Link>.
        </p>
      </section>
    </div>
  )
}
