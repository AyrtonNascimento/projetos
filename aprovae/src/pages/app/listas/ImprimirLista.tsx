import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { carregarImpressao, imagensParaTexto, type ListaImpressa, type QuestaoImpressa } from '../../../lib/estudo/api'
import { useAuth } from '../../../lib/auth'
import { useCatalogos } from '../../../lib/questoes/catalogos'
import { LETRAS, NOME_ORIGEM } from '../../../lib/questoes/tipos'
import { traduzirErro } from '../../../lib/supabase'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'
import { Logo } from '../../../components/Logo'
import { TextoQuestao } from '../../../components/questoes/TextoQuestao'
import { descreverFiltros } from '../../../components/estudo/FiltrosEstudo'

/**
 * Lista pronta para impressão A4 (e "Salvar como PDF" do navegador).
 * Versão do estudante: questões, folha de respostas e folha de gabarito.
 * Versão do professor: questões com gabarito e resolução completa.
 */
export default function ImprimirLista() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const { profile } = useAuth()
  const { cat } = useCatalogos()
  const versao = params.get('versao') === 'professor' ? 'professor' : 'estudante'
  const [lista, setLista] = useState<ListaImpressa | null>(null)
  const [erro, setErro] = useState('')
  const [comGabarito, setComGabarito] = useState(true)
  const [comFolha, setComFolha] = useState(true)
  const docente = profile?.perfil === 'professor' || profile?.perfil === 'instituicao' || profile?.perfil === 'admin'

  useEffect(() => {
    if (!id) return
    let ativo = true
    setLista(null); setErro('')
    carregarImpressao(id, versao).then((l) => ativo && setLista(l)).catch((e) => ativo && setErro(traduzirErro(e.message)))
    return () => { ativo = false }
  }, [id, versao])

  useEffect(() => {
    if (lista) document.title = `${lista.titulo} — APROVAÊ`
    return () => { document.title = 'APROVAÊ' }
  }, [lista])

  if (erro) return <div className="container-app py-8"><Alerta tipo="erro">{erro}</Alerta><Link to="/app/listas" className="btn btn-secundario mt-4">Voltar às listas</Link></div>
  if (!lista) return <Carregando />

  const omitidas = lista.total_original - lista.questoes.length
  const desc = cat ? descreverFiltros(lista.filtros, cat) : ''
  const data = new Date(lista.criado_em).toLocaleDateString('pt-BR')

  return (
    <div className="min-h-dvh bg-fundo print:bg-white">
      {/* Barra de ações (não sai na impressão) */}
      <div className="sticky top-0 z-20 border-b border-borda bg-superficie/95 backdrop-blur print:hidden">
        <div className="container-app flex flex-wrap items-center gap-3 py-3">
          <Link to="/app/listas" className="btn btn-texto -ml-3 underline">← Listas</Link>
          {docente && (
            <div role="group" aria-label="Versão" className="inline-flex rounded-xl border border-borda p-1">
              {(['estudante', 'professor'] as const).map((v) => (
                <button key={v} type="button" aria-pressed={versao === v}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${versao === v ? 'bg-primaria text-primaria-texto' : ''}`}
                  onClick={() => setParams(v === 'professor' ? { versao: v } : {}, { replace: true })}>
                  {v === 'estudante' ? 'Estudante' : 'Professor'}
                </button>
              ))}
            </div>
          )}
          {versao === 'estudante' && (
            <>
              <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={comFolha} onChange={(e) => setComFolha(e.target.checked)} /> Folha de respostas</label>
              <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={comGabarito} onChange={(e) => setComGabarito(e.target.checked)} /> Folha de gabarito</label>
            </>
          )}
          <button type="button" className="btn btn-primario ml-auto" onClick={() => window.print()}>Imprimir / salvar PDF</button>
        </div>
        <p className="container-app pb-3 text-xs text-texto-suave">Para baixar em PDF, clique em “Imprimir / salvar PDF” e escolha <strong>Salvar como PDF</strong> como impressora. Papel A4.</p>
      </div>

      {omitidas > 0 && (
        <div className="container-app mt-4 print:hidden">
          <Alerta tipo="info">{omitidas} questão(ões) desta lista foram retiradas do banco para revisão e não aparecem na impressão.</Alerta>
        </div>
      )}

      <article className="folha mx-auto my-6 max-w-[210mm] bg-white p-[14mm] text-[11pt] shadow-lg print:my-0 print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-4 border-b-2 border-[#102b50] pb-3">
          <div>
            <Logo tamanho={30} />
            <h1 className="mt-3 text-[16pt] font-extrabold">{lista.titulo}</h1>
            <p className="text-[9.5pt] text-[#4a5d78]">
              {versao === 'professor' ? 'Versão do professor · com gabarito e resolução' : 'Lista de exercícios'} · {lista.questoes.length} questão(ões) · gerada em {data}
            </p>
            {desc && <p className="text-[9.5pt] text-[#4a5d78]">{desc}</p>}
          </div>
        </header>
        {versao === 'estudante' && (
          <div className="mt-3 grid grid-cols-[3fr_1.4fr_1fr] gap-4 text-[10pt]">
            <p>Nome: ______________________________</p><p>Turma: __________</p><p>Data: ___/___/____</p>
          </div>
        )}

        <ol className="mt-5 flex flex-col gap-6">
          {lista.questoes.map((q, i) => <QuestaoFolha key={q.id} q={q} n={i + 1} professor={versao === 'professor'} />)}
        </ol>

        {versao === 'estudante' && comFolha && (
          <section className="mt-8 break-before-page" aria-labelledby="folha-resp">
            <h2 id="folha-resp" className="text-[13pt] font-bold">Folha de respostas — {lista.titulo}</h2>
            <p className="text-[9.5pt] text-[#4a5d78]">Pinte a alternativa escolhida.</p>
            <Grade questoes={lista.questoes} />
          </section>
        )}

        {versao === 'estudante' && comGabarito && (
          <section className="mt-8 break-before-page" aria-labelledby="folha-gab">
            <h2 id="folha-gab" className="text-[13pt] font-bold">Gabarito — {lista.titulo}</h2>
            <p className="text-[9.5pt] text-[#4a5d78]">Confira depois de resolver. A resolução comentada de cada questão está na plataforma.</p>
            <Grade questoes={lista.questoes} gabarito />
          </section>
        )}

        <footer className="mt-8 border-t border-[#d3dce8] pt-2 text-center text-[8.5pt] text-[#4a5d78]">
          APROVAÊ · {lista.titulo}
        </footer>
      </article>
    </div>
  )
}

function QuestaoFolha({ q, n, professor }: { q: QuestaoImpressa; n: number; professor: boolean }) {
  const imgs = imagensParaTexto(q)
  const fonte = [q.fonte, q.ano_aplicacao].filter(Boolean).join(' ')
  const r = q.resolucao
  return (
    <li className="break-inside-avoid-page">
      <p className="font-bold">
        Questão {n}
        {fonte && <span className="font-semibold text-[#4a5d78]"> ({fonte})</span>}
        {!fonte && q.origem !== 'autoral' && <span className="font-semibold text-[#4a5d78]"> ({NOME_ORIGEM[q.origem]})</span>}
      </p>
      <div className="mt-1 flex flex-col gap-2">
        {q.contexto && <TextoQuestao texto={q.contexto} imagens={imgs} />}
        <TextoQuestao texto={q.enunciado} imagens={imgs} />
        <ol className="flex flex-col gap-1">
          {LETRAS.map((l) => {
            const a = q.alternativas.find((x) => x.letra === l)
            const certa = professor && r?.gabarito === l
            return (
              <li key={l} className={`flex gap-2 ${certa ? 'font-semibold' : ''}`}>
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[9pt] font-bold ${certa ? 'border-[#146c43] bg-[#146c43] text-white' : 'border-[#4a5d78]'}`}>{l}</span>
                <span className="min-w-0 flex-1"><TextoQuestao texto={a?.texto ?? ''} imagens={imgs} /></span>
              </li>
            )
          })}
        </ol>
      </div>
      {professor && r && (
        <div className="mt-3 rounded-lg border border-[#d3dce8] p-3 text-[10pt]">
          <p className="font-bold text-[#146c43]">Gabarito: {r.gabarito}</p>
          {[['1. Interpretação', r.interpretacao], ['2. Fundamentação', r.fundamentacao], ['3. Passo a passo', r.passo_a_passo]].map(([t, x]) => x && (
            <div key={t} className="mt-2"><p className="font-bold">{t}</p><TextoQuestao texto={x} imagens={imgs} /></div>
          ))}
          <div className="mt-2">
            <p className="font-bold">4. Análise das alternativas</p>
            {r.comentarios.filter((c) => c.comentario).map((c) => (
              <div key={c.letra} className="flex gap-2"><strong>{c.letra})</strong><span className="min-w-0 flex-1"><TextoQuestao texto={c.comentario} imagens={imgs} /></span></div>
            ))}
          </div>
          {r.sintese && <div className="mt-2"><p className="font-bold">5. Síntese</p><TextoQuestao texto={r.sintese} imagens={imgs} /></div>}
        </div>
      )}
    </li>
  )
}

function Grade({ questoes, gabarito = false }: { questoes: QuestaoImpressa[]; gabarito?: boolean }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-x-8 gap-y-1.5 sm:grid-cols-3 print:grid-cols-3">
      {questoes.map((q, i) => (
        <div key={q.id} className="flex items-center gap-2 text-[10pt]">
          <span className="w-7 text-right font-bold tabular-nums">{i + 1}.</span>
          {gabarito
            ? <span className="font-bold">{q.gabarito ?? '—'}</span>
            : LETRAS.map((l) => (
              <span key={l} className="flex h-5 w-5 items-center justify-center rounded-full border border-[#4a5d78] text-[8pt]">{l}</span>
            ))}
        </div>
      ))}
    </div>
  )
}
