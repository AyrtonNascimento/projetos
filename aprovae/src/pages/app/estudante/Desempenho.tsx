import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDadosEstudo } from '../../../lib/estudo/useDadosEstudo'
import { aproveitamento, LIMIAR_DOMINIO, LIMIAR_REFORCO, MIN_DOMINIO, MIN_REFORCO, NOME_SITUACAO, pct, situacao } from '../../../lib/estudo/indicadores'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'
import { BarraAproveitamento, Colunas } from '../../../components/graficos/Colunas'
import { ListaRecomendacoes, NumerosGerais, pontosAproveitamento, pontosQuantidade } from '../../../components/estudo/Indicadores'

export default function Desempenho() {
  const { dados, erro } = useDadosEstudo()
  const [porMes, setPorMes] = useState(false)

  if (erro) return <Alerta tipo="erro">{erro}</Alerta>
  if (!dados) return <Carregando />
  const { des, cat, recs } = dados

  if (des.total === 0) {
    return (
      <>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Meu desempenho</h1>
        <div className="cartao mt-6 border-dashed">
          <p>Você ainda não respondeu questões. Seus indicadores (acertos, evolução, conteúdos dominados e recomendações) aparecem aqui a partir da primeira resposta.</p>
          <Link to="/app/estudar" className="btn btn-primario mt-4">Ir ao banco de questões</Link>
        </div>
      </>
    )
  }

  const periodos = porMes ? des.meses : des.semanas
  const conteudos = des.por_conteudo.map((c) => ({ ...c, s: situacao(c.acertos, c.total), a: aproveitamento(c.acertos, c.total)! }))
  const dominados = conteudos.filter((c) => c.s === 'dominado').sort((a, b) => b.a - a.a)
  const reforco = conteudos.filter((c) => c.s === 'reforco').sort((a, b) => a.a - b.a)
  const comps = des.por_competencia.map((k) => ({ ...k, a: aproveitamento(k.acertos, k.total)!, desc: cat.competencias.find((c) => c.id === k.id)?.descricao ?? '' }))
    .sort((a, b) => b.a - a.a || b.total - a.total)
  const habs = des.por_habilidade.map((h) => ({ ...h, s: situacao(h.acertos, h.total), a: aproveitamento(h.acertos, h.total)!, desc: cat.habilidades.find((x) => x.id === h.id)?.descricao ?? '' }))
  const habsDificeis = habs.filter((h) => h.s === 'reforco').sort((a, b) => a.a - b.a)

  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Meu desempenho</h1>
      <p className="mt-1 text-texto-suave">Tudo aqui é calculado a partir das suas respostas no banco de questões.</p>

      <div className="mt-6"><NumerosGerais des={des} /></div>

      <section className="cartao mt-6" aria-labelledby="evol">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="evol" className="text-lg font-bold">Evolução</h2>
          <div role="group" aria-label="Período" className="inline-flex rounded-xl border border-borda p-1">
            {[['Semanas', false], ['Meses', true]].map(([r, v]) => (
              <button key={String(r)} type="button" aria-pressed={porMes === v}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${porMes === v ? 'bg-primaria text-primaria-texto' : ''}`}
                onClick={() => setPorMes(v as boolean)}>{r}</button>
            ))}
          </div>
        </div>
        <div className="mt-4 grid gap-8 lg:grid-cols-2">
          <Colunas
            titulo={porMes ? 'Questões respondidas por mês' : 'Questões respondidas por semana'}
            descricao={porMes ? 'Últimos 12 meses' : 'Últimas 12 semanas'}
            dados={pontosQuantidade(periodos, porMes)}
            formatar={(v) => String(Math.round(v))}
            unidadeTabela="Questões"
          />
          <Colunas
            titulo={porMes ? 'Aproveitamento por mês' : 'Aproveitamento por semana'}
            descricao="Percentual de acertos; períodos sem respostas ficam vazios"
            dados={pontosAproveitamento(periodos, porMes)}
            formatar={(v) => `${Math.round(v)}%`}
            maximo={100}
            unidadeTabela="Acertos"
          />
        </div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="cartao">
          <h2 className="text-lg font-bold">★ Conteúdos dominados</h2>
          <p className="text-sm text-texto-suave">Pelo menos {MIN_DOMINIO} respostas e {pct(LIMIAR_DOMINIO)} ou mais de acerto.</p>
          {dominados.length ? (
            <ul className="mt-3 flex flex-col gap-3">
              {dominados.map((c) => (
                <li key={c.id}><p className="font-semibold">{c.nome} <span className="text-sm font-normal text-texto-suave">({c.serie}º ano)</span></p>
                  <BarraAproveitamento valor={c.a} rotulo={`${pct(c.a)} · ${c.acertos}/${c.total}`} /></li>
              ))}
            </ul>
          ) : <p className="mt-3 text-texto-suave">Nenhum ainda. Continue praticando!</p>}
        </div>
        <div className="cartao">
          <h2 className="text-lg font-bold">! Precisam de reforço</h2>
          <p className="text-sm text-texto-suave">Pelo menos {MIN_REFORCO} respostas e menos de {pct(LIMIAR_REFORCO)} de acerto.</p>
          {reforco.length ? (
            <ul className="mt-3 flex flex-col gap-3">
              {reforco.map((c) => (
                <li key={c.id}>
                  <p className="font-semibold">{c.nome} <span className="text-sm font-normal text-texto-suave">({c.serie}º ano)</span></p>
                  <BarraAproveitamento valor={c.a} rotulo={`${pct(c.a)} · ${c.acertos}/${c.total}`} />
                  <Link to={`/app/estudar/praticar?conteudo=${c.id}&n=10`} className="text-sm font-semibold text-primaria underline">Praticar este conteúdo</Link>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-texto-suave">Nenhum conteúdo abaixo do esperado.</p>}
        </div>
      </section>

      <section className="cartao mt-6" aria-labelledby="recs">
        <h2 id="recs" className="mb-3 text-lg font-bold">Recomendações para você</h2>
        <ListaRecomendacoes recs={recs} />
      </section>

      <section className="cartao mt-6" aria-labelledby="comp">
        <h2 id="comp" className="text-lg font-bold">Competências (ENEM)</h2>
        <p className="text-sm text-texto-suave">Da melhor para a que mais precisa de atenção. Uma questão pode avaliar mais de uma competência.</p>
        {comps.length ? (
          <ul className="mt-3 flex flex-col gap-4">
            {comps.map((k) => (
              <li key={k.id}>
                <p className="font-semibold">Competência {k.numero}</p>
                <p className="line-clamp-2 text-sm text-texto-suave">{k.desc}</p>
                <BarraAproveitamento valor={k.a} rotulo={`${pct(k.a)} · ${k.acertos}/${k.total}`} />
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-texto-suave">As questões respondidas ainda não têm competência validada.</p>}
      </section>

      <section className="cartao mt-6" aria-labelledby="habs">
        <h2 id="habs" className="text-lg font-bold">Habilidades com dificuldade</h2>
        <p className="text-sm text-texto-suave">Pelo menos {MIN_REFORCO} respostas e menos de {pct(LIMIAR_REFORCO)} de acerto.</p>
        {habsDificeis.length ? (
          <ul className="mt-3 flex flex-col gap-4">
            {habsDificeis.map((h) => (
              <li key={h.id}>
                <p className="font-semibold">H{h.numero}</p>
                <p className="text-sm text-texto-suave">{h.desc}</p>
                <BarraAproveitamento valor={h.a} rotulo={`${pct(h.a)} · ${h.acertos}/${h.total}`} />
                <Link to={`/app/estudar/praticar?habilidade=${h.id}&n=10`} className="text-sm font-semibold text-primaria underline">Praticar esta habilidade</Link>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-texto-suave">Nenhuma habilidade abaixo do esperado.</p>}
        {habs.length > 0 && (
          <details className="mt-4">
            <summary className="cursor-pointer font-semibold text-primaria">Todas as habilidades respondidas ({habs.length})</summary>
            <table className="mt-2 w-full border-collapse text-left text-sm">
              <thead><tr className="border-b border-borda"><th className="py-1 pr-2">Habilidade</th><th className="py-1 pr-2">Acertos</th><th className="py-1">Situação</th></tr></thead>
              <tbody>
                {habs.sort((a, b) => a.numero - b.numero).map((h) => (
                  <tr key={h.id} className="border-b border-borda/60">
                    <td className="py-1 pr-2" title={h.desc}>H{h.numero}</td>
                    <td className="py-1 pr-2 tabular-nums">{h.acertos}/{h.total} ({pct(h.a)})</td>
                    <td className="py-1">{NOME_SITUACAO[h.s]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        )}
      </section>

      <section className="cartao mt-6" aria-labelledby="todos">
        <h2 id="todos" className="text-lg font-bold">Todos os conteúdos respondidos</h2>
        <table className="mt-3 w-full border-collapse text-left text-sm">
          <thead><tr className="border-b border-borda"><th className="py-1 pr-2">Conteúdo</th><th className="py-1 pr-2">Acertos</th><th className="py-1">Situação</th></tr></thead>
          <tbody>
            {conteudos.map((c) => (
              <tr key={c.id} className="border-b border-borda/60">
                <td className="py-1.5 pr-2">{c.nome} <span className="text-texto-suave">({c.serie}º)</span></td>
                <td className="py-1.5 pr-2 tabular-nums">{c.acertos}/{c.total} ({pct(c.a)})</td>
                <td className="py-1.5">{NOME_SITUACAO[c.s]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}
