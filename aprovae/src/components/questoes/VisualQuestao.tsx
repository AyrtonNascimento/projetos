import type { ImagemResolvida } from '../../lib/questoes/render'
import { LETRAS, type QuestaoCompleta } from '../../lib/questoes/tipos'
import { TextoQuestao } from './TextoQuestao'

export function imagensResolvidas(qc: QuestaoCompleta): ImagemResolvida[] {
  return qc.imagens.filter((i) => i.url).map((i) => ({ ordem: i.ordem, url: i.url!, alt: i.alt, legenda: i.legenda }))
}

/** Questão como o estudante verá (com gabarito e resolução opcionais). */
export function VisualQuestao({ qc, mostrarGabarito = true, mostrarResolucao = true }: { qc: QuestaoCompleta; mostrarGabarito?: boolean; mostrarResolucao?: boolean }) {
  const imgs = imagensResolvidas(qc)
  const q = qc.questao
  return (
    <article className="flex flex-col gap-5">
      {q.contexto && <TextoQuestao texto={q.contexto} imagens={imgs} />}
      <TextoQuestao texto={q.enunciado} imagens={imgs} className="font-medium" />
      <ol className="flex flex-col gap-2" aria-label="Alternativas">
        {LETRAS.map((l) => {
          const a = qc.alternativas.find((x) => x.letra === l)
          const correta = mostrarGabarito && q.gabarito === l
          return (
            <li key={l} className={`flex gap-3 rounded-xl border-2 p-3 ${correta ? 'border-sucesso bg-sucesso/10' : 'border-borda'}`}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-superficie-2 font-bold" aria-hidden="true">{l}</span>
              <span className="min-w-0 flex-1">
                <span className="sr-only">Alternativa {l}: </span>
                <TextoQuestao texto={a?.texto ?? ''} imagens={imgs} />
                {correta && <span className="mt-1 block text-sm font-semibold text-sucesso">Alternativa correta</span>}
              </span>
            </li>
          )
        })}
      </ol>

      {mostrarResolucao && (
        <section aria-labelledby="res-titulo" className="flex flex-col gap-4 rounded-2xl bg-superficie-2 p-4 sm:p-5">
          <h2 id="res-titulo" className="text-xl font-bold">Resolução comentada</h2>
          <Parte n={1} titulo="Interpretação do enunciado" texto={q.res_interpretacao} imgs={imgs} />
          <Parte n={2} titulo="Fundamentação científica" texto={q.res_fundamentacao} imgs={imgs} />
          <Parte n={3} titulo="Resolução passo a passo" texto={q.res_passo_a_passo} imgs={imgs} />
          <div>
            <h3 className="font-bold">4. Análise das alternativas</h3>
            <ul className="mt-2 flex flex-col gap-2">
              {LETRAS.map((l) => {
                const a = qc.alternativas.find((x) => x.letra === l)
                return (
                  <li key={l} className="flex gap-2">
                    <strong className={q.gabarito === l ? 'text-sucesso' : ''}>{l}</strong>
                    <span className="min-w-0 flex-1">{a?.comentario ? <TextoQuestao texto={a.comentario} imagens={imgs} /> : <em className="text-texto-suave">Sem comentário.</em>}</span>
                  </li>
                )
              })}
            </ul>
          </div>
          <Parte n={5} titulo="Síntese e dicas para questões semelhantes" texto={q.res_sintese} imgs={imgs} />
        </section>
      )}
    </article>
  )
}

function Parte({ n, titulo, texto, imgs }: { n: number; titulo: string; texto: string; imgs: ImagemResolvida[] }) {
  return (
    <div>
      <h3 className="font-bold">{n}. {titulo}</h3>
      {texto.trim() ? <TextoQuestao texto={texto} imagens={imgs} className="mt-1" /> : <p className="mt-1 italic text-texto-suave">Ainda não escrita.</p>}
    </div>
  )
}
