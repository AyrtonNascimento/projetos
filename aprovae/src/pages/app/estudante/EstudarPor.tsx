import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { carregarDesempenho, carregarMapa, type Desempenho, type MapaEstudo } from '../../../lib/estudo/api'
import { aproveitamento, NOME_SITUACAO, pct, situacao } from '../../../lib/estudo/indicadores'
import { areaDaDisciplina, useCatalogos } from '../../../lib/questoes/catalogos'
import { traduzirErro } from '../../../lib/servidor'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'
import { BarraAproveitamento } from '../../../components/graficos/Colunas'

type Modo = 'serie' | 'conteudo' | 'competencia' | 'habilidade'
const TITULO: Record<Modo, string> = {
  serie: 'Estudar por série',
  conteudo: 'Estudar por conteúdo',
  competencia: 'Estudar por competência',
  habilidade: 'Estudar por habilidade',
}
const INTRO: Record<Modo, string> = {
  serie: 'Escolha o ano e pratique as questões de todos os conteúdos dele.',
  conteudo: 'Os conteúdos de Química organizados por ano, do 1º ao 3º.',
  competencia: 'As competências de Ciências da Natureza da Matriz de Referência do ENEM (INEP).',
  habilidade: 'As 30 habilidades de Ciências da Natureza da Matriz de Referência do ENEM (INEP), agrupadas por competência.',
}

interface Linha { id: number; titulo: string; descricao?: string; filtro: Record<string, string>; disp: number; feitas: number; total: number; acertos: number }

export default function EstudarPor() {
  const { modo } = useParams() as { modo: Modo }
  const { cat, erro: erroCat } = useCatalogos()
  const [mapa, setMapa] = useState<MapaEstudo | null>(null)
  const [des, setDes] = useState<Desempenho | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    Promise.all([carregarMapa(), carregarDesempenho()])
      .then(([m, d]) => { if (ativo) { setMapa(m); setDes(d) } })
      .catch((e) => ativo && setErro(traduzirErro(e.message)))
    return () => { ativo = false }
  }, [])

  if (!(modo in TITULO)) return <Navigate to="/app/estudar/por/conteudo" replace />
  if (erroCat || erro) return <Alerta tipo="erro">{erroCat || erro}</Alerta>
  if (!cat || !mapa || !des) return <Carregando />

  const disc = cat.disciplinas.filter((d) => d.ativa)
  const area = areaDaDisciplina(disc.length === 1 ? disc[0] : undefined)
  const cont = (lista: MapaEstudo['series'], id: number) => lista.find((x) => x.id === id) ?? { disponiveis: 0, resolvidas: 0 }

  let grupos: { titulo?: string; linhas: Linha[] }[] = []
  if (modo === 'serie') {
    grupos = [{ linhas: [1, 2, 3].map((s) => {
      const c = cont(mapa.series, s); const d = des.por_serie.find((x) => x.serie === s)
      return { id: s, titulo: `${s}º ano`, descricao: cat.conteudos.filter((x) => x.serie === s && x.ativo).map((x) => x.nome).join(' · '),
        filtro: { serie: String(s) }, disp: c.disponiveis, feitas: c.resolvidas, total: d?.total ?? 0, acertos: d?.acertos ?? 0 }
    }) }]
  } else if (modo === 'conteudo') {
    grupos = [1, 2, 3].map((s) => ({
      titulo: `${s}º ano`,
      linhas: cat.conteudos.filter((x) => x.serie === s && x.ativo).map((x) => {
        const c = cont(mapa.conteudos, x.id); const d = des.por_conteudo.find((y) => y.id === x.id)
        return { id: x.id, titulo: x.nome, filtro: { conteudo: String(x.id) }, disp: c.disponiveis, feitas: c.resolvidas, total: d?.total ?? 0, acertos: d?.acertos ?? 0 }
      }),
    }))
  } else if (modo === 'competencia') {
    grupos = [{ linhas: cat.competencias.filter((k) => k.area === area).map((k) => {
      const c = cont(mapa.competencias, k.id); const d = des.por_competencia.find((y) => y.id === k.id)
      return { id: k.id, titulo: `Competência ${k.numero}`, descricao: k.descricao, filtro: { competencia: String(k.id) },
        disp: c.disponiveis, feitas: c.resolvidas, total: d?.total ?? 0, acertos: d?.acertos ?? 0 }
    }) }]
  } else {
    grupos = cat.competencias.filter((k) => k.area === area).map((k) => ({
      titulo: `Competência ${k.numero}`,
      linhas: cat.habilidades.filter((h) => h.competencia_id === k.id).map((h) => {
        const c = cont(mapa.habilidades, h.id); const d = des.por_habilidade.find((y) => y.id === h.id)
        return { id: h.id, titulo: `H${h.numero}`, descricao: h.descricao, filtro: { habilidade: String(h.id) },
          disp: c.disponiveis, feitas: c.resolvidas, total: d?.total ?? 0, acertos: d?.acertos ?? 0 }
      }),
    }))
  }

  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">{TITULO[modo]}</h1>
      <p className="mt-1 text-texto-suave">{INTRO[modo]}</p>
      {mapa.total === 0 && (
        <div className="mt-4"><Alerta tipo="info">Ainda não há questões liberadas no banco. Os itens abaixo ganham questões conforme a equipe as aprova.</Alerta></div>
      )}

      {grupos.map((g, gi) => (
        <section key={gi} className="mt-6" aria-labelledby={g.titulo ? `g-${gi}` : undefined}>
          {g.titulo && <h2 id={`g-${gi}`} className="mb-3 text-lg font-bold">{g.titulo}</h2>}
          <ul className={`grid gap-3 ${modo === 'serie' ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
            {g.linhas.map((l) => {
              const a = aproveitamento(l.acertos, l.total)
              const s = situacao(l.acertos, l.total)
              const q = new URLSearchParams(l.filtro).toString()
              return (
                <li key={l.id} className={`cartao flex flex-col gap-3 ${l.disp ? '' : 'opacity-80'}`}>
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-bold">{l.titulo}</h3>
                      {l.total > 0 && s !== 'poucos_dados' && (
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${s === 'dominado' ? 'bg-sucesso/15 text-sucesso' : s === 'reforco' ? 'bg-erro/10 text-erro' : 'bg-superficie-2'}`}>
                          {s === 'dominado' ? '★ ' : s === 'reforco' ? '! ' : ''}{NOME_SITUACAO[s]}
                        </span>
                      )}
                    </div>
                    {l.descricao && <p className={`mt-1 text-sm text-texto-suave ${modo === 'serie' ? 'line-clamp-3' : ''}`}>{l.descricao}</p>}
                  </div>
                  {l.disp > 0 ? (
                    <>
                      <p className="text-sm">{l.feitas} de {l.disp} questão(ões) resolvida(s)</p>
                      {l.total > 0 && <BarraAproveitamento valor={a} rotulo={`${pct(a)} de acerto`} />}
                      <div className="mt-auto flex flex-wrap gap-2">
                        <Link to={`/app/estudar/praticar?${q}&n=10`} className="btn btn-primario px-4 py-2">Praticar</Link>
                        <Link to={`/app/estudar?${q}`} className="btn btn-secundario px-4 py-2">Ver questões</Link>
                      </div>
                    </>
                  ) : <p className="text-sm italic text-texto-suave">Sem questões liberadas ainda.</p>}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
