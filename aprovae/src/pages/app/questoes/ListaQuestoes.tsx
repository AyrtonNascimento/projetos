import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, traduzirErro } from '../../../lib/servidor'
import { useAuth } from '../../../lib/auth'
import { areaDaDisciplina, useCatalogos } from '../../../lib/questoes/catalogos'
import { NOME_DIFICULDADE, NOME_ORIGEM, NOME_STATUS, type Dificuldade, type Origem, type Status } from '../../../lib/questoes/tipos'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'

const POR_PAGINA = 20

interface Linha {
  id: string; enunciado: string; contexto: string; serie: number | null; dificuldade: Dificuldade | null; origem: Origem
  status: Status; visibilidade: string; fonte: string | null; gabarito: string | null; disciplina_id: number; numero_origem: number | null
  questao_habilidades: { habilidade_id: number; validada: boolean }[]
  questao_conteudos: { conteudo_id: number; principal: boolean }[]
}

const FILTROS = ['disciplina', 'serie', 'conteudo', 'competencia', 'habilidade', 'dificuldade', 'origem', 'status', 'importacao', 'busca'] as const

export default function ListaQuestoes() {
  const { profile } = useAuth()
  const { cat, erro: erroCat } = useCatalogos()
  const [params, setParams] = useSearchParams()
  const f = Object.fromEntries(FILTROS.map((k) => [k, params.get(k) ?? ''])) as Record<(typeof FILTROS)[number], string>
  const pagina = Number(params.get('p') ?? 0)
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [total, setTotal] = useState(0)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const mudar = (k: string, v: string) => {
    const n = new URLSearchParams(params)
    if (v) n.set(k, v); else n.delete(k)
    if (k === 'disciplina') { n.delete('conteudo'); n.delete('competencia'); n.delete('habilidade') }
    if (k === 'competencia') n.delete('habilidade')
    if (k !== 'p') n.delete('p')
    setParams(n, { replace: true })
  }

  const habilidadesFiltro = useMemo(() => {
    if (!cat) return [] as number[]
    if (f.habilidade) return [Number(f.habilidade)]
    if (f.competencia) return cat.habilidades.filter((h) => h.competencia_id === Number(f.competencia)).map((h) => h.id)
    return []
  }, [cat, f.habilidade, f.competencia])

  const carregar = useCallback(async () => {
    if (!cat) return
    setCarregando(true); setErro('')
    try {
      const r = await api<{ total: number; itens: Linha[] }>('questoes_listar', {
        disciplina: f.disciplina, serie: f.serie, dificuldade: f.dificuldade, origem: f.origem, status: f.status,
        importacao: f.importacao, conteudo: f.conteudo, habilidades: habilidadesFiltro, busca: f.busca.trim(),
        pagina, por_pagina: POR_PAGINA,
      })
      setLinhas(r.itens)
      setTotal(r.total)
    } catch (e) {
      setErro(traduzirErro((e as Error).message))
    } finally {
      setCarregando(false)
    }
  }, [cat, f.disciplina, f.serie, f.dificuldade, f.origem, f.status, f.importacao, f.conteudo, f.busca, habilidadesFiltro, pagina])

  useEffect(() => { const t = setTimeout(() => void carregar(), 250); return () => clearTimeout(t) }, [carregar])

  if (erroCat) return <Alerta tipo="erro">{erroCat}</Alerta>
  if (!cat) return <Carregando />

  const disc = cat.disciplinas.find((d) => d.id === Number(f.disciplina))
  const area = areaDaDisciplina(disc)
  const conteudosFiltro = cat.conteudos.filter((c) => (!f.disciplina || c.disciplina_id === Number(f.disciplina)) && (!f.serie || c.serie === Number(f.serie)))
  const comps = cat.competencias.filter((c) => c.area === area)
  const habs = cat.habilidades.filter((h) => h.area === area && (!f.competencia || h.competencia_id === Number(f.competencia)))
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))
  const nomeConteudo = (id: number) => cat.conteudos.find((c) => c.id === id)?.nome
  const nomeHab = (id: number) => { const h = cat.habilidades.find((x) => x.id === id); return h ? `H${h.numero}` : '' }

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-extrabold sm:text-3xl">Banco de questões</h1>
        <Link to="/app/questoes/nova" className="btn btn-primario">Nova questão</Link>
      </div>
      {profile?.perfil !== 'admin' && <p className="mt-1 text-texto-suave">Você vê suas questões e as questões aprovadas e públicas da plataforma.</p>}

      <form className="cartao mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => e.preventDefault()} aria-label="Filtros">
        <div className="campo sm:col-span-2 lg:col-span-4">
          <label htmlFor="f-busca" className="rotulo">Buscar no texto ou na fonte</label>
          <input id="f-busca" type="search" className="entrada" value={f.busca} onChange={(e) => mudar('busca', e.target.value)} />
        </div>
        <Filtro id="disciplina" rotulo="Disciplina" valor={f.disciplina} mudar={mudar} opcoes={cat.disciplinas.map((d) => [String(d.id), d.nome])} />
        <Filtro id="serie" rotulo="Série" valor={f.serie} mudar={mudar} opcoes={[['1', '1º ano'], ['2', '2º ano'], ['3', '3º ano']]} />
        <Filtro id="conteudo" rotulo="Conteúdo" valor={f.conteudo} mudar={mudar} opcoes={conteudosFiltro.map((c) => [String(c.id), `${c.nome} (${c.serie}º)`])} />
        <Filtro id="dificuldade" rotulo="Dificuldade" valor={f.dificuldade} mudar={mudar} opcoes={Object.entries(NOME_DIFICULDADE)} />
        <Filtro id="competencia" rotulo="Competência" valor={f.competencia} mudar={mudar} opcoes={comps.map((c) => [String(c.id), `C${c.numero}`])} />
        <Filtro id="habilidade" rotulo="Habilidade" valor={f.habilidade} mudar={mudar} opcoes={habs.map((h) => [String(h.id), `H${h.numero}`])} />
        <Filtro id="origem" rotulo="Origem" valor={f.origem} mudar={mudar} opcoes={Object.entries(NOME_ORIGEM)} />
        <Filtro id="status" rotulo="Situação" valor={f.status} mudar={mudar} opcoes={Object.entries(NOME_STATUS)} />
        {params.toString() && (
          <button type="button" className="btn btn-texto self-end underline sm:col-span-2 lg:col-span-4 lg:justify-self-start" onClick={() => setParams({}, { replace: true })}>Limpar filtros</button>
        )}
      </form>

      {erro && <div className="mt-4"><Alerta tipo="erro">{erro}</Alerta></div>}
      <p className="mt-4 text-sm text-texto-suave" aria-live="polite">{carregando ? 'Carregando…' : `${total} questão(ões) encontrada(s).`}</p>

      <ul className="mt-3 flex flex-col gap-3">
        {linhas.map((l) => {
          const princ = l.questao_conteudos.find((c) => c.principal) ?? l.questao_conteudos[0]
          const texto = (l.enunciado || l.contexto).replace(/[*$#>|`]|!\[[^\]]*\]\([^)]*\)/g, '').slice(0, 220)
          return (
            <li key={l.id} className="cartao flex flex-col gap-3">
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className={`rounded-full px-2.5 py-1 ${l.status === 'aprovada' ? 'bg-sucesso/15 text-sucesso' : 'bg-destaque/30'}`}>{NOME_STATUS[l.status]}</span>
                <span className="rounded-full bg-superficie-2 px-2.5 py-1">{NOME_ORIGEM[l.origem]}</span>
                {l.serie && <span className="rounded-full bg-superficie-2 px-2.5 py-1">{l.serie}º ano</span>}
                {l.dificuldade && <span className="rounded-full bg-superficie-2 px-2.5 py-1">{NOME_DIFICULDADE[l.dificuldade]}</span>}
                {princ && <span className="rounded-full bg-turquesa/25 px-2.5 py-1">{nomeConteudo(princ.conteudo_id)}</span>}
                {l.questao_habilidades.map((h) => (
                  <span key={h.habilidade_id} className={`rounded-full px-2.5 py-1 ${h.validada ? 'bg-azul/20' : 'border border-dashed border-borda'}`} title={h.validada ? 'Validada' : 'Sugerida, sem validação'}>
                    {nomeHab(h.habilidade_id)}{h.validada ? '' : '?'}
                  </span>
                ))}
                {!l.gabarito && <span className="rounded-full bg-erro/15 px-2.5 py-1 text-erro">sem gabarito</span>}
              </div>
              {l.fonte && <p className="text-sm text-texto-suave">{l.fonte}</p>}
              <p>{texto || <em className="text-texto-suave">(sem texto)</em>}{texto.length >= 220 ? '…' : ''}</p>
              <div className="flex flex-wrap gap-2">
                <Link to={`/app/questoes/${l.id}`} className="btn btn-secundario">Visualizar</Link>
                <Link to={`/app/questoes/${l.id}/editar`} className="btn btn-secundario">Editar</Link>
              </div>
            </li>
          )
        })}
      </ul>

      {paginas > 1 && (
        <nav aria-label="Paginação" className="mt-6 flex items-center justify-center gap-3">
          <button type="button" className="btn btn-secundario" disabled={pagina === 0} onClick={() => mudar('p', String(pagina - 1))}>Anterior</button>
          <span className="text-sm">Página {pagina + 1} de {paginas}</span>
          <button type="button" className="btn btn-secundario" disabled={pagina + 1 >= paginas} onClick={() => mudar('p', String(pagina + 1))}>Próxima</button>
        </nav>
      )}
    </>
  )
}

function Filtro({ id, rotulo, valor, mudar, opcoes }: { id: string; rotulo: string; valor: string; mudar: (k: string, v: string) => void; opcoes: [string, string][] }) {
  return (
    <div className="campo">
      <label htmlFor={`f-${id}`} className="rotulo">{rotulo}</label>
      <select id={`f-${id}`} className="entrada" value={valor} onChange={(e) => mudar(id, e.target.value)}>
        <option value="">Todos</option>
        {opcoes.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
      </select>
    </div>
  )
}
