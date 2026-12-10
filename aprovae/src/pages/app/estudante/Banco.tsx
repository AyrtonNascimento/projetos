import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { buscarBanco, type ItemBanco } from '../../../lib/estudo/api'
import { useCatalogos } from '../../../lib/questoes/catalogos'
import { traduzirErro } from '../../../lib/servidor'
import { NOME_DIFICULDADE, NOME_ORIGEM } from '../../../lib/questoes/tipos'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'
import { TextoQuestao } from '../../../components/questoes/TextoQuestao'
import { FormFiltrosEstudo, paraQuery, useFiltrosUrl } from '../../../components/estudo/FiltrosEstudo'

const POR_PAGINA = 15

/** Prévia do enunciado sem imagens (as imagens aparecem ao abrir a questão). */
export const previa = (t: string) => t.replace(/!\[[^\]]*\]\([^)]*\)/g, '[imagem]')

export default function Banco() {
  const { cat, erro: erroCat } = useCatalogos()
  const { f, mudar, limpar, ativos, params } = useFiltrosUrl()
  const pagina = Number(params.get('p') ?? 0)
  const [itens, setItens] = useState<ItemBanco[]>([])
  const [total, setTotal] = useState<number | null>(null)
  const [erro, setErro] = useState('')
  const [qtd, setQtd] = useState('10')
  const chave = JSON.stringify(f) + pagina

  useEffect(() => {
    let ativo = true
    const t = setTimeout(() => {
      buscarBanco(f, POR_PAGINA, pagina * POR_PAGINA)
        .then((r) => { if (ativo) { setItens(r.itens); setTotal(r.total); setErro('') } })
        .catch((e) => ativo && setErro(traduzirErro(e.message)))
    }, 250)
    return () => { ativo = false; clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])

  if (erroCat) return <Alerta tipo="erro">{erroCat}</Alerta>
  if (!cat) return <Carregando />
  const paginas = total ? Math.ceil(total / POR_PAGINA) : 1

  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Banco de questões</h1>
      <p className="mt-1 text-texto-suave">Combine os filtros, responda e veja a resolução comentada de cada questão.</p>

      <div className="mt-6"><FormFiltrosEstudo cat={cat} f={f} mudar={mudar} limpar={limpar} ativos={ativos} /></div>

      {erro && <div className="mt-4"><Alerta tipo="erro">{erro}</Alerta></div>}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-texto-suave" aria-live="polite">{total === null ? 'Carregando…' : `${total} questão(ões) encontrada(s).`}</p>
        {!!total && (
          <div className="flex flex-wrap items-end gap-2">
            <div className="campo">
              <label htmlFor="qtd" className="rotulo">Questões na prática</label>
              <select id="qtd" className="entrada" value={qtd} onChange={(e) => setQtd(e.target.value)}>
                {['5', '10', '20', '30', '50'].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <Link to={`/app/estudar/praticar${paraQuery({ ...Object.fromEntries(params), p: undefined, n: qtd })}`} className="btn btn-primario">
              Praticar em sequência
            </Link>
          </div>
        )}
      </div>

      {total === 0 && (
        <div className="cartao mt-4 border-dashed">
          {ativos ? (
            <p>Nenhuma questão com esses filtros. <button type="button" className="font-semibold text-primaria underline" onClick={limpar}>Limpar filtros</button></p>
          ) : (
            <p>Ainda não há questões liberadas no banco. A equipe está cadastrando e revisando as questões; elas aparecem aqui assim que forem aprovadas.</p>
          )}
        </div>
      )}

      <ul className="mt-4 flex flex-col gap-3">
        {itens.map((q) => (
          <li key={q.id} className="cartao flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              {q.ultima ? (
                <span className={`rounded-full px-2.5 py-1 ${q.ultima.correta ? 'bg-sucesso/15 text-sucesso' : 'bg-erro/10 text-erro'}`}>
                  {q.ultima.correta ? '✓ Acertou' : '✗ Errou'}
                </span>
              ) : <span className="rounded-full border border-borda px-2.5 py-1">Nova</span>}
              <span className="rounded-full bg-superficie-2 px-2.5 py-1">{NOME_ORIGEM[q.origem]}{q.ano_aplicacao ? ` ${q.ano_aplicacao}` : ''}</span>
              {q.serie && <span className="rounded-full bg-superficie-2 px-2.5 py-1">{q.serie}º ano</span>}
              {q.dificuldade && <span className="rounded-full bg-superficie-2 px-2.5 py-1">{NOME_DIFICULDADE[q.dificuldade]}</span>}
              {q.conteudo && <span className="rounded-full bg-turquesa/25 px-2.5 py-1">{q.conteudo}</span>}
              {q.habilidades.map((h) => <span key={h} className="rounded-full bg-azul/20 px-2.5 py-1">H{h}</span>)}
            </div>
            <div className="line-clamp-3"><TextoQuestao texto={previa(q.enunciado)} /></div>
            <div>
              <Link to={`/app/estudar/questao/${q.id}`} className="btn btn-secundario">{q.ultima ? 'Abrir de novo' : 'Responder'}</Link>
            </div>
          </li>
        ))}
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
