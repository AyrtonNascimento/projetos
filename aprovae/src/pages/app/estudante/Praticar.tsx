import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { carregarQuestaoEstudo, idsSessao, type FiltrosEstudo, type QuestaoEstudo } from '../../../lib/estudo/api'
import { traduzirErro } from '../../../lib/servidor'
import { useCatalogos } from '../../../lib/questoes/catalogos'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'
import { ResponderQuestao } from '../../../components/estudo/ResponderQuestao'
import { CHAVES_FILTRO, descreverFiltros, paraQuery } from '../../../components/estudo/FiltrosEstudo'

/** Sessão de prática: questões sorteadas pelos filtros, uma de cada vez, com resumo no fim. */
export default function Praticar() {
  const [params] = useSearchParams()
  const { cat } = useCatalogos()
  const filtros = Object.fromEntries(CHAVES_FILTRO.map((k) => [k, params.get(k) ?? ''])) as FiltrosEstudo & Record<string, string>
  const n = Math.min(100, Math.max(1, Number(params.get('n') ?? 10) || 10))
  const [ids, setIds] = useState<string[] | null>(null)
  const [i, setI] = useState(0)
  const [q, setQ] = useState<QuestaoEstudo | null>(null)
  const [resultados, setResultados] = useState<Record<number, boolean>>({})
  const [fim, setFim] = useState(false)
  const [erro, setErro] = useState('')
  const [rodada, setRodada] = useState(0)
  const topo = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    let ativo = true
    setIds(null); setI(0); setResultados({}); setFim(false); setErro('')
    idsSessao(filtros, n).then((x) => ativo && setIds(x)).catch((e) => ativo && setErro(traduzirErro(e.message)))
    return () => { ativo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.toString(), rodada])

  useEffect(() => {
    if (!ids || !ids[i]) return
    let ativo = true
    setQ(null)
    carregarQuestaoEstudo(ids[i]).then((x) => { if (ativo) { setQ(x); topo.current?.focus() } }).catch((e) => ativo && setErro(traduzirErro(e.message)))
    return () => { ativo = false }
  }, [ids, i])

  if (erro) return <Alerta tipo="erro">{erro}</Alerta>
  if (!ids) return <Carregando />

  const desc = cat ? descreverFiltros(filtros, cat) : ''
  const acertos = Object.values(resultados).filter(Boolean).length
  const respondidas = Object.keys(resultados).length

  if (!ids.length) {
    return (
      <div className="cartao mx-auto max-w-2xl">
        <h1 className="text-xl font-bold">Nenhuma questão para praticar</h1>
        <p className="mt-2 text-texto-suave">Não há questões liberadas com esses filtros{desc ? ` (${desc})` : ''}.</p>
        <Link to={`/app/estudar${paraQuery({ ...filtros })}`} className="btn btn-primario mt-4">Mudar os filtros</Link>
      </div>
    )
  }

  if (fim) {
    const feitas = respondidas
    return (
      <div className="cartao mx-auto flex max-w-2xl flex-col gap-4">
        <h1 ref={topo} tabIndex={-1} className="text-2xl font-extrabold">Prática concluída</h1>
        {feitas ? (
          <p className="text-lg">Você acertou <strong>{acertos}</strong> de <strong>{feitas}</strong> questão(ões) ({Math.round((acertos / feitas) * 100)}%).</p>
        ) : <p>Nenhuma questão respondida nesta prática.</p>}
        {feitas > acertos && <p className="text-texto-suave">Errar faz parte: as questões erradas ficam marcadas e você pode refazê-las quando quiser.</p>}
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-primario" onClick={() => setRodada((r) => r + 1)}>Praticar de novo</button>
          {feitas > acertos && (
            <Link to={`/app/estudar/praticar${paraQuery({ ...filtros, situacao: 'erradas', n: String(n) })}`} className="btn btn-secundario">Refazer as que errei</Link>
          )}
          <Link to="/app/desempenho" className="btn btn-secundario">Meu desempenho</Link>
        </div>
      </div>
    )
  }

  const ultima = i + 1 >= ids.length
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 ref={topo} tabIndex={-1} className="text-xl font-extrabold sm:text-2xl">Questão {i + 1} de {ids.length}</h1>
          {desc && <p className="text-sm text-texto-suave">{desc}</p>}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold">{acertos} acerto(s)</span>
          <button type="button" className="btn btn-texto underline" onClick={() => setFim(true)}>Encerrar</button>
        </div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-superficie-2" role="progressbar" aria-label="Progresso da prática"
        aria-valuemin={0} aria-valuemax={ids.length} aria-valuenow={i + (i in resultados ? 1 : 0)}>
        <div className="h-full bg-primaria" style={{ width: `${((i + (i in resultados ? 1 : 0)) / ids.length) * 100}%` }} />
      </div>
      <div className="cartao mt-4">
        {!q ? <Carregando /> : (
          <ResponderQuestao
            questao={q}
            aoResponder={(c) => setResultados((r) => ({ ...r, [i]: c }))}
            depois={
              ultima
                ? <button type="button" className="btn btn-primario" onClick={() => setFim(true)}>Ver resultado</button>
                : <button type="button" className="btn btn-primario" onClick={() => setI((x) => x + 1)}>Próxima questão →</button>
            }
          />
        )}
      </div>
      {q && !(i in resultados) && !ultima && (
        <div className="mt-3 text-right">
          <button type="button" className="btn btn-texto underline" onClick={() => setI((x) => x + 1)}>Pular esta questão</button>
        </div>
      )}
    </div>
  )
}
