import { useSearchParams } from 'react-router-dom'
import type { FiltrosEstudo } from '../../lib/estudo/api'
import { areaDaDisciplina, type Catalogos } from '../../lib/questoes/catalogos'
import { NOME_DIFICULDADE, NOME_ORIGEM } from '../../lib/questoes/tipos'

export const CHAVES_FILTRO = ['disciplina', 'serie', 'conteudo', 'competencia', 'habilidade', 'dificuldade', 'origem', 'situacao', 'busca'] as const

export const NOME_SITUACAO_FILTRO: Record<string, string> = {
  nao_resolvidas: 'Ainda não resolvi',
  resolvidas: 'Já resolvi',
  erradas: 'Errei (última tentativa)',
  acertadas: 'Acertei (última tentativa)',
}

/** Filtros lidos/escritos na URL (permite voltar, compartilhar e recomendar com link). */
export function useFiltrosUrl() {
  const [params, setParams] = useSearchParams()
  const f: Record<string, string> = Object.fromEntries(CHAVES_FILTRO.map((k) => [k, params.get(k) ?? '']))
  const mudar = (k: string, v: string) => {
    const n = new URLSearchParams(params)
    if (v) n.set(k, v); else n.delete(k)
    if (k === 'disciplina') { n.delete('conteudo'); n.delete('competencia'); n.delete('habilidade') }
    if (k === 'serie') n.delete('conteudo')
    if (k === 'competencia') n.delete('habilidade')
    if (k !== 'p') n.delete('p')
    setParams(n, { replace: true })
  }
  const limpar = () => setParams({}, { replace: true })
  const ativos = CHAVES_FILTRO.some((k) => params.get(k))
  return { f, mudar, limpar, ativos, params }
}

export function paraQuery(f: Record<string, string | undefined>): string {
  const n = new URLSearchParams()
  for (const [k, v] of Object.entries(f)) if (v) n.set(k, v)
  const s = n.toString()
  return s ? `?${s}` : ''
}

/** Texto curto descrevendo os filtros (ex.: na lista em PDF). */
export function descreverFiltros(f: FiltrosEstudo, cat: Catalogos): string {
  const p: string[] = []
  if (f.disciplina) p.push(cat.disciplinas.find((d) => d.id === Number(f.disciplina))?.nome ?? '')
  if (f.serie) p.push(`${f.serie}º ano`)
  if (f.conteudo) p.push(cat.conteudos.find((c) => c.id === Number(f.conteudo))?.nome ?? '')
  if (f.competencia) p.push(`Competência ${cat.competencias.find((c) => c.id === Number(f.competencia))?.numero ?? ''}`)
  if (f.habilidade) p.push(`H${cat.habilidades.find((h) => h.id === Number(f.habilidade))?.numero ?? ''}`)
  if (f.dificuldade) p.push(NOME_DIFICULDADE[f.dificuldade as keyof typeof NOME_DIFICULDADE] ?? '')
  if (f.origem) p.push(NOME_ORIGEM[f.origem as keyof typeof NOME_ORIGEM] ?? '')
  if (f.situacao) p.push(NOME_SITUACAO_FILTRO[f.situacao] ?? '')
  if (f.busca) p.push(`“${f.busca}”`)
  return p.filter(Boolean).join(' · ')
}

export function FormFiltrosEstudo({ cat, f, mudar, limpar, ativos, semSituacao = false }: {
  cat: Catalogos
  f: Record<string, string>
  mudar: (k: string, v: string) => void
  limpar: () => void
  ativos: boolean
  semSituacao?: boolean
}) {
  const disciplinas = cat.disciplinas.filter((d) => d.ativa)
  const disc = cat.disciplinas.find((d) => d.id === Number(f.disciplina)) ?? (disciplinas.length === 1 ? disciplinas[0] : undefined)
  const area = areaDaDisciplina(disc)
  const conteudos = cat.conteudos.filter((c) => c.ativo && (!disc || c.disciplina_id === disc.id) && (!f.serie || c.serie === Number(f.serie)))
  const comps = cat.competencias.filter((c) => c.area === area)
  const habs = cat.habilidades.filter((h) => h.area === area && (!f.competencia || h.competencia_id === Number(f.competencia)))

  return (
    <form className="cartao grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => e.preventDefault()} aria-label="Filtros">
      <div className="campo sm:col-span-2 lg:col-span-4">
        <label htmlFor="f-busca" className="rotulo">Buscar palavra no texto da questão</label>
        <input id="f-busca" type="search" className="entrada" value={f.busca} onChange={(e) => mudar('busca', e.target.value)} />
      </div>
      {disciplinas.length > 1 && (
        <Seletor id="disciplina" rotulo="Disciplina" valor={f.disciplina} mudar={mudar} opcoes={disciplinas.map((d) => [String(d.id), d.nome])} />
      )}
      <Seletor id="serie" rotulo="Série" valor={f.serie} mudar={mudar} opcoes={[['1', '1º ano'], ['2', '2º ano'], ['3', '3º ano']]} />
      <Seletor id="conteudo" rotulo="Conteúdo" valor={f.conteudo} mudar={mudar} opcoes={conteudos.map((c) => [String(c.id), f.serie ? c.nome : `${c.nome} (${c.serie}º)`])} />
      <Seletor id="competencia" rotulo="Competência (ENEM)" valor={f.competencia} mudar={mudar} opcoes={comps.map((c) => [String(c.id), `Competência ${c.numero}`])} />
      <Seletor id="habilidade" rotulo="Habilidade (ENEM)" valor={f.habilidade} mudar={mudar} opcoes={habs.map((h) => [String(h.id), `H${h.numero}`])} />
      <Seletor id="dificuldade" rotulo="Dificuldade" valor={f.dificuldade} mudar={mudar} opcoes={Object.entries(NOME_DIFICULDADE)} />
      <Seletor id="origem" rotulo="Origem" valor={f.origem} mudar={mudar} opcoes={Object.entries(NOME_ORIGEM)} />
      {!semSituacao && <Seletor id="situacao" rotulo="Minhas respostas" valor={f.situacao} mudar={mudar} opcoes={Object.entries(NOME_SITUACAO_FILTRO)} />}
      {ativos && (
        <button type="button" className="btn btn-texto self-end underline sm:col-span-2 lg:col-span-4 lg:justify-self-start" onClick={limpar}>Limpar filtros</button>
      )}
    </form>
  )
}

function Seletor({ id, rotulo, valor, mudar, opcoes }: { id: string; rotulo: string; valor: string; mudar: (k: string, v: string) => void; opcoes: [string, string][] }) {
  return (
    <div className="campo">
      <label htmlFor={`f-${id}`} className="rotulo">{rotulo}</label>
      <select id={`f-${id}`} className="entrada" value={valor} onChange={(e) => mudar(id, e.target.value)}>
        <option value="">Todas</option>
        {opcoes.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
      </select>
    </div>
  )
}
