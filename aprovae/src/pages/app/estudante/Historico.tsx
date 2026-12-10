import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apagarHistorico, carregarHistorico, type ItemHistorico } from '../../../lib/estudo/api'
import { formatarTempo } from '../../../lib/estudo/indicadores'
import { useAuth } from '../../../lib/auth'
import { traduzirErro } from '../../../lib/supabase'
import { Alerta } from '../../../components/Alerta'
import { TextoQuestao } from '../../../components/questoes/TextoQuestao'
import { previa } from './Banco'

const POR_PAGINA = 20
type Filtro = 'todas' | 'acertos' | 'erros'

export default function Historico() {
  const { profile } = useAuth()
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [pagina, setPagina] = useState(0)
  const [itens, setItens] = useState<ItemHistorico[] | null>(null)
  const [total, setTotal] = useState(0)
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true
    setItens(null)
    carregarHistorico(filtro, POR_PAGINA, pagina * POR_PAGINA)
      .then((r) => { if (ativo) { setItens(r.itens); setTotal(r.total) } })
      .catch((e) => ativo && setMsg({ tipo: 'erro', texto: traduzirErro(e.message) }))
    return () => { ativo = false }
  }, [filtro, pagina, versao])

  async function apagarTudo() {
    if (!profile || !confirm('Apagar todo o seu histórico de respostas? Seus indicadores voltam a zero. Esta ação não pode ser desfeita.')) return
    try {
      await apagarHistorico(profile.id)
      setMsg({ tipo: 'sucesso', texto: 'Histórico apagado.' })
      setPagina(0); setVersao((v) => v + 1)
    } catch (e) { setMsg({ tipo: 'erro', texto: traduzirErro((e as Error).message) }) }
  }

  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))
  const data = (s: string) => new Date(s).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Histórico de respostas</h1>
      <p className="mt-1 text-texto-suave">Cada resposta que você deu, da mais recente para a mais antiga.</p>

      <div role="group" aria-label="Mostrar" className="mt-6 inline-flex rounded-xl border border-borda p-1">
        {([['todas', 'Todas'], ['acertos', 'Acertos'], ['erros', 'Erros']] as [Filtro, string][]).map(([v, r]) => (
          <button key={v} type="button" aria-pressed={filtro === v}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${filtro === v ? 'bg-primaria text-primaria-texto' : ''}`}
            onClick={() => { setFiltro(v); setPagina(0) }}>{r}</button>
        ))}
      </div>

      {msg && <div className="mt-4"><Alerta tipo={msg.tipo}>{msg.texto}</Alerta></div>}
      <p className="mt-4 text-sm text-texto-suave" aria-live="polite">{itens === null ? 'Carregando…' : `${total} resposta(s).`}</p>

      {itens?.length === 0 && (
        <div className="cartao mt-3 border-dashed">
          <p>{filtro === 'todas' ? 'Você ainda não respondeu questões.' : 'Nenhuma resposta neste filtro.'}</p>
          {filtro === 'todas' && <Link to="/app/estudar" className="btn btn-primario mt-4">Ir ao banco de questões</Link>}
        </div>
      )}

      <ul className="mt-3 flex flex-col gap-3">
        {itens?.map((r) => (
          <li key={r.id} className="cartao flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className={`rounded-full px-2.5 py-1 ${r.correta ? 'bg-sucesso/15 text-sucesso' : 'bg-erro/10 text-erro'}`}>
                {r.correta ? '✓ Acertou' : '✗ Errou'} · marcou {r.alternativa}
              </span>
              {r.conteudo && <span className="rounded-full bg-turquesa/25 px-2.5 py-1">{r.conteudo}</span>}
              <span className="font-normal text-texto-suave">{data(r.criado_em)} · {formatarTempo(r.tempo_segundos)}</span>
            </div>
            {r.disponivel && r.enunciado ? (
              <>
                <div className="line-clamp-2"><TextoQuestao texto={previa(r.enunciado)} /></div>
                <div><Link to={`/app/estudar/questao/${r.questao_id}`} className="font-semibold text-primaria underline">Abrir a questão e a resolução</Link></div>
              </>
            ) : <p className="text-sm italic text-texto-suave">Esta questão foi retirada do banco para revisão.</p>}
          </li>
        ))}
      </ul>

      {paginas > 1 && (
        <nav aria-label="Paginação" className="mt-6 flex items-center justify-center gap-3">
          <button type="button" className="btn btn-secundario" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}>Anterior</button>
          <span className="text-sm">Página {pagina + 1} de {paginas}</span>
          <button type="button" className="btn btn-secundario" disabled={pagina + 1 >= paginas} onClick={() => setPagina((p) => p + 1)}>Próxima</button>
        </nav>
      )}

      {total > 0 && filtro === 'todas' && (
        <div className="mt-10 border-t border-borda pt-6">
          <h2 className="font-bold">Apagar histórico</h2>
          <p className="mt-1 text-sm text-texto-suave">Você pode apagar todas as suas respostas a qualquer momento (LGPD). Seus indicadores voltam a zero.</p>
          <button type="button" className="btn btn-texto mt-2 text-erro underline" onClick={() => void apagarTudo()}>Apagar todo o histórico</button>
        </div>
      )}
    </>
  )
}
