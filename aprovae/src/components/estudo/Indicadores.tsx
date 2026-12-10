import { Link } from 'react-router-dom'
import type { Desempenho } from '../../lib/estudo/api'
import { aproveitamento, formatarTempo, pct, rotuloData, type Recomendacao } from '../../lib/estudo/indicadores'
import { Colunas, type PontoColuna } from '../graficos/Colunas'
import { paraQuery } from './FiltrosEstudo'

export function Numero({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe?: string }) {
  return (
    <div className="cartao p-4">
      <p className="text-sm font-semibold text-texto-suave">{rotulo}</p>
      <p className="mt-1 font-titulo text-3xl font-extrabold tabular-nums">{valor}</p>
      {detalhe && <p className="mt-1 text-xs text-texto-suave">{detalhe}</p>}
    </div>
  )
}

export function NumerosGerais({ des }: { des: Desempenho }) {
  const a = aproveitamento(des.acertos, des.total)
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Numero rotulo="Questões respondidas" valor={String(des.total)} detalhe={`${des.questoes_distintas} questão(ões) diferente(s)`} />
      <Numero rotulo="Aproveitamento" valor={pct(a)} detalhe={`${des.acertos} acerto(s) · ${des.total - des.acertos} erro(s)`} />
      <Numero rotulo="Tempo nas questões" valor={formatarTempo(des.tempo_segundos)} detalhe="Só conta com a página aberta" />
      <Numero rotulo="Sequência" valor={`${des.sequencia_dias} dia(s)`} detalhe="Dias seguidos com questões" />
    </div>
  )
}

export function pontosQuantidade(periodos: Desempenho['semanas'], mes = false): PontoColuna[] {
  return periodos.map((p) => ({
    rotulo: rotuloData(p.inicio, mes),
    rotuloLongo: mes ? rotuloData(p.inicio, true) : `Semana de ${rotuloData(p.inicio)}`,
    valor: p.total,
    detalhe: p.total ? `${p.acertos} acerto(s) · ${formatarTempo(p.tempo_segundos)}` : undefined,
  }))
}

export function pontosAproveitamento(periodos: Desempenho['semanas'], mes = false): PontoColuna[] {
  return periodos.map((p) => ({
    rotulo: rotuloData(p.inicio, mes),
    rotuloLongo: mes ? rotuloData(p.inicio, true) : `Semana de ${rotuloData(p.inicio)}`,
    valor: p.total ? (p.acertos / p.total) * 100 : null,
    detalhe: p.total ? `${p.acertos} de ${p.total}` : undefined,
  }))
}

export function GraficoSemanal({ des }: { des: Desempenho }) {
  return (
    <Colunas
      titulo="Questões respondidas por semana"
      descricao="Últimas 12 semanas"
      dados={pontosQuantidade(des.semanas)}
      formatar={(v) => String(Math.round(v))}
      unidadeTabela="Questões"
    />
  )
}

export function ListaRecomendacoes({ recs }: { recs: Recomendacao[] }) {
  if (!recs.length) return <p className="text-texto-suave">Responda algumas questões para receber recomendações.</p>
  return (
    <ul className="flex flex-col gap-3">
      {recs.map((r, i) => (
        <li key={i} className="rounded-xl border border-borda p-3">
          <p className="font-bold">{r.titulo}</p>
          <p className="mt-1 text-sm text-texto-suave">{r.texto}</p>
          <Link to={`/app/estudar/praticar${paraQuery({ ...r.filtros, n: '10' })}`} className="mt-2 inline-block font-semibold text-primaria underline">Praticar agora</Link>
        </li>
      ))}
    </ul>
  )
}
