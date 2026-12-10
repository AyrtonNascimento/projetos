import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { carregarResolucao, imagensParaTexto, responder, type QuestaoEstudo, type Resolucao } from '../../lib/estudo/api'
import { traduzirErro } from '../../lib/servidor'
import type { ImagemResolvida } from '../../lib/questoes/render'
import { LETRAS, NOME_DIFICULDADE, NOME_ORIGEM, type Letra } from '../../lib/questoes/tipos'
import { Alerta } from '../Alerta'
import { TextoQuestao } from '../questoes/TextoQuestao'

/** Conta só o tempo com a aba visível (não soma a aba esquecida aberta). */
function useCronometro(chave: string) {
  const acumulado = useRef(0)
  const inicio = useRef<number | null>(null)
  useEffect(() => {
    acumulado.current = 0
    inicio.current = document.visibilityState === 'visible' ? performance.now() : null
    const mudou = () => {
      if (document.visibilityState === 'visible') inicio.current = performance.now()
      else if (inicio.current !== null) { acumulado.current += performance.now() - inicio.current; inicio.current = null }
    }
    document.addEventListener('visibilitychange', mudou)
    return () => document.removeEventListener('visibilitychange', mudou)
  }, [chave])
  return () => Math.round((acumulado.current + (inicio.current !== null ? performance.now() - inicio.current : 0)) / 1000)
}

type Resultado = Resolucao & { correta?: boolean; alternativa?: Letra }

export function ResponderQuestao({ questao, aoResponder, depois }: {
  questao: QuestaoEstudo
  aoResponder?: (correta: boolean) => void
  /** Ações mostradas depois de responder (ex.: próxima questão). */
  depois?: ReactNode
}) {
  const [escolha, setEscolha] = useState<Letra | null>(null)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const tempo = useCronometro(questao.id)
  const imgs = useMemo(() => imagensParaTexto(questao), [questao])
  const anterior = questao.tentativas[0]
  const feedbackRef = useRef<HTMLDivElement>(null)

  useEffect(() => { setEscolha(null); setResultado(null); setErro('') }, [questao.id])

  async function confirmar() {
    if (!escolha) return
    setEnviando(true); setErro('')
    try {
      const r = await responder(questao.id, escolha, tempo())
      setResultado(r)
      aoResponder?.(r.correta)
      requestAnimationFrame(() => feedbackRef.current?.focus())
    } catch (e) {
      setErro(traduzirErro((e as Error).message))
    } finally {
      setEnviando(false)
    }
  }

  async function verResolucao() {
    setEnviando(true); setErro('')
    try { setResultado(await carregarResolucao(questao.id)) }
    catch (e) { setErro(traduzirErro((e as Error).message)) }
    finally { setEnviando(false) }
  }

  const respondida = !!resultado
  const fonte = [questao.fonte, questao.ano_aplicacao].filter(Boolean).join(' · ')

  return (
    <article className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        <span className="rounded-full bg-superficie-2 px-2.5 py-1">{NOME_ORIGEM[questao.origem]}</span>
        {questao.serie && <span className="rounded-full bg-superficie-2 px-2.5 py-1">{questao.serie}º ano</span>}
        {questao.dificuldade && <span className="rounded-full bg-superficie-2 px-2.5 py-1">{NOME_DIFICULDADE[questao.dificuldade]}</span>}
        {questao.conteudos.map((c) => <span key={c.id} className="rounded-full bg-turquesa/25 px-2.5 py-1">{c.nome}</span>)}
        {questao.habilidades.map((h) => (
          <span key={h.id} className="rounded-full bg-azul/20 px-2.5 py-1" title={h.descricao}>C{h.competencia} · H{h.numero}</span>
        ))}
      </div>
      {fonte && <p className="-mt-2 text-sm text-texto-suave">Fonte: {fonte}</p>}

      {anterior && !respondida && (
        <div className="rounded-xl bg-superficie-2 p-3 text-sm">
          Você já respondeu esta questão {questao.tentativas.length} vez(es). Na última, {anterior.correta ? 'acertou' : 'errou'}.{' '}
          <button type="button" className="font-semibold text-primaria underline" onClick={() => void verResolucao()} disabled={enviando}>Ver a resolução</button>
          {' '}ou responda de novo abaixo.
        </div>
      )}

      {questao.contexto && <TextoQuestao texto={questao.contexto} imagens={imgs} />}
      <TextoQuestao texto={questao.enunciado} imagens={imgs} className="font-medium" />

      <fieldset className="flex flex-col gap-2" disabled={respondida || enviando}>
        <legend className="sr-only">Escolha uma alternativa</legend>
        {LETRAS.map((l) => {
          const alt = questao.alternativas.find((a) => a.letra === l)
          const correta = respondida && resultado.gabarito === l
          const marcadaErrada = respondida && resultado.alternativa === l && !correta
          const estilo = correta ? 'border-sucesso bg-sucesso/10'
            : marcadaErrada ? 'border-erro bg-erro/10'
              : escolha === l ? 'border-primaria bg-primaria/10' : 'border-borda hover:border-primaria/60'
          return (
            <label key={l} className={`flex cursor-pointer gap-3 rounded-xl border-2 p-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-[color:var(--foco)] ${estilo} ${respondida ? 'cursor-default' : ''}`}>
              <input type="radio" name={`alt-${questao.id}`} value={l} className="sr-only" checked={escolha === l} onChange={() => setEscolha(l)} />
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold ${escolha === l && !respondida ? 'bg-primaria text-primaria-texto' : 'bg-superficie-2'}`} aria-hidden="true">{l}</span>
              <span className="min-w-0 flex-1">
                <span className="sr-only">Alternativa {l}: </span>
                <TextoQuestao texto={alt?.texto ?? ''} imagens={imgs} />
                {correta && <span className="mt-1 block text-sm font-semibold text-sucesso">✓ Alternativa correta</span>}
                {marcadaErrada && <span className="mt-1 block text-sm font-semibold text-erro">✗ Sua resposta</span>}
              </span>
            </label>
          )
        })}
      </fieldset>

      {erro && <Alerta tipo="erro">{erro}</Alerta>}

      {!respondida && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-primario" disabled={!escolha || enviando} onClick={() => void confirmar()}>
            {enviando ? 'Enviando…' : 'Confirmar resposta'}
          </button>
          {!escolha && <span className="text-sm text-texto-suave">Escolha uma alternativa.</span>}
        </div>
      )}

      {respondida && (
        <>
          <div ref={feedbackRef} tabIndex={-1} aria-live="polite"
            className={`rounded-2xl p-4 font-semibold ${resultado.correta === undefined ? 'bg-superficie-2' : resultado.correta ? 'bg-sucesso/15 text-sucesso' : 'bg-erro/10 text-erro'}`}>
            {resultado.correta === undefined
              ? `Gabarito: alternativa ${resultado.gabarito}.`
              : resultado.correta
                ? `✓ Você acertou! A resposta é a alternativa ${resultado.gabarito}.`
                : `✗ Não foi dessa vez. Você marcou ${resultado.alternativa}; a resposta é a alternativa ${resultado.gabarito}. Veja a resolução abaixo.`}
          </div>
          <SecaoResolucao r={resultado} imgs={imgs} />
          {depois && <div className="flex flex-wrap gap-3">{depois}</div>}
        </>
      )}
    </article>
  )
}

export function SecaoResolucao({ r, imgs }: { r: Resolucao; imgs: ImagemResolvida[] }) {
  return (
    <section aria-labelledby="res-titulo" className="flex flex-col gap-4 rounded-2xl bg-superficie-2 p-4 sm:p-5">
      <h2 id="res-titulo" className="text-xl font-bold">Resolução comentada</h2>
      <Parte n={1} titulo="Interpretação do enunciado" texto={r.interpretacao} imgs={imgs} />
      <Parte n={2} titulo="Fundamentação científica" texto={r.fundamentacao} imgs={imgs} />
      <Parte n={3} titulo="Resolução passo a passo" texto={r.passo_a_passo} imgs={imgs} />
      <div>
        <h3 className="font-bold">4. Análise das alternativas</h3>
        <ul className="mt-2 flex flex-col gap-2">
          {LETRAS.map((l) => {
            const c = r.comentarios.find((x) => x.letra === l)?.comentario
            return (
              <li key={l} className="flex gap-2">
                <strong className={r.gabarito === l ? 'text-sucesso' : ''}>{l}{r.gabarito === l && <span className="sr-only"> (correta)</span>}</strong>
                <span className="min-w-0 flex-1">{c ? <TextoQuestao texto={c} imagens={imgs} /> : <em className="text-texto-suave">Sem comentário.</em>}</span>
              </li>
            )
          })}
        </ul>
      </div>
      <Parte n={5} titulo="Síntese e dicas para questões semelhantes" texto={r.sintese} imgs={imgs} />
    </section>
  )
}

function Parte({ n, titulo, texto, imgs }: { n: number; titulo: string; texto: string; imgs: ImagemResolvida[] }) {
  if (!texto.trim()) return null
  return (
    <div>
      <h3 className="font-bold">{n}. {titulo}</h3>
      <TextoQuestao texto={texto} imagens={imgs} className="mt-1" />
    </div>
  )
}
