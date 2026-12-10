import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase, traduzirErro } from '../../../lib/supabase'
import { useCatalogos } from '../../../lib/questoes/catalogos'
import { BUCKET_IMPORTACOES } from '../../../lib/questoes/dados'
import { NOME_LICENCA, type Licenca } from '../../../lib/questoes/tipos'
import { abrirPdf, paginaComoPng, textoDasPaginas, type DocPdf } from '../../../lib/importacao/pdf'
import { segmentar, type DisciplinaSugerida, type QuestaoExtraida } from '../../../lib/importacao/segmentar'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'

interface Item extends QuestaoExtraida { importar: boolean; disciplinaEscolhida: string }
interface ImportacaoSalva { id: string; fonte: string; arquivo_caderno: string; arquivo_gabarito: string | null; criado_em: string; questoes: { count: number }[] }

const NOME_SUGESTAO: Record<DisciplinaSugerida, string> = { quimica: 'Química', fisica: 'Física', biologia: 'Biologia', matematica: 'Matemática', indefinida: '?' }

export default function Importacao() {
  const { cat } = useCatalogos()
  const [fonte, setFonte] = useState('')
  const [caderno, setCaderno] = useState<File | null>(null)
  const [gabarito, setGabarito] = useState<File | null>(null)
  const [de, setDe] = useState(91)
  const [ate, setAte] = useState(135)
  const [licenca, setLicenca] = useState<Licenca>('terceiros_uso_interno')
  const [doc, setDoc] = useState<DocPdf | null>(null)
  const [itens, setItens] = useState<Item[] | null>(null)
  const [progresso, setProgresso] = useState('')
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'sucesso' | 'info'; texto: string } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [historico, setHistorico] = useState<ImportacaoSalva[]>([])

  const carregarHistorico = () =>
    supabase.from('importacoes').select('id,fonte,arquivo_caderno,arquivo_gabarito,criado_em,questoes(count)').order('criado_em', { ascending: false })
      .then(({ data }) => setHistorico((data as ImportacaoSalva[]) ?? []))
  useEffect(() => { void carregarHistorico() }, [])

  async function analisar(e: FormEvent) {
    e.preventDefault()
    if (!caderno) return setMsg({ tipo: 'erro', texto: 'Escolha o PDF do caderno.' })
    if (fonte.trim().length < 3) return setMsg({ tipo: 'erro', texto: 'Informe a fonte (ex.: Simulado Bernoulli 2025 — Vol. 0, Dia 2).' })
    setOcupado(true); setMsg(null); setItens(null)
    try {
      setProgresso('Lendo o caderno…')
      const d = await abrirPdf(caderno)
      const base = segmentar(await textoDasPaginas(d), [de, ate])
      let gab: QuestaoExtraida[] = []
      if (gabarito) {
        setProgresso('Lendo o gabarito…')
        gab = segmentar(await textoDasPaginas(await abrirPdf(gabarito)), [de, ate])
      }
      const mapaGab = new Map(gab.map((g) => [g.numero, g]))
      const juntos: Item[] = base.map((q) => {
        const g = mapaGab.get(q.numero)
        const fundido: QuestaoExtraida = g
          ? {
              ...q,
              ...(q.alternativasCompletas || !g.alternativasCompletas ? {} : { contexto: g.contexto, enunciado: g.enunciado, alternativas: g.alternativas, alternativasCompletas: true }),
              gabarito: g.gabarito ?? q.gabarito,
              resolucaoOriginal: g.resolucaoOriginal || q.resolucaoOriginal,
              disciplina: q.disciplina === 'indefinida' ? g.disciplina : q.disciplina,
            }
          : q
        return { ...fundido, importar: fundido.disciplina === 'quimica', disciplinaEscolhida: fundido.disciplina === 'indefinida' ? '' : fundido.disciplina }
      })
      setDoc(d)
      setItens(juntos)
      setMsg({ tipo: 'info', texto: `${juntos.length} questões encontradas; ${juntos.filter((i) => i.importar).length} pré-selecionadas como Química. Confira a disciplina de cada uma antes de importar.` })
    } catch (err) {
      setMsg({ tipo: 'erro', texto: `Não foi possível ler o PDF: ${(err as Error).message}` })
    } finally {
      setOcupado(false); setProgresso('')
    }
  }

  async function importar() {
    if (!cat || !doc || !itens || !caderno) return
    const escolhidas = itens.filter((i) => i.importar)
    if (!escolhidas.length) return setMsg({ tipo: 'erro', texto: 'Selecione ao menos uma questão.' })
    if (escolhidas.some((i) => !i.disciplinaEscolhida)) return setMsg({ tipo: 'erro', texto: 'Defina a disciplina de todas as questões selecionadas.' })
    setOcupado(true); setMsg(null)
    try {
      const { data: imp, error } = await supabase.from('importacoes')
        .insert({ fonte: fonte.trim(), arquivo_caderno: caderno.name, arquivo_gabarito: gabarito?.name ?? null, total_paginas: doc.numPages })
        .select('id').single()
      if (error) throw error

      const paginas = [...new Set(escolhidas.flatMap((i) => i.paginas))].sort((a, b) => a - b)
      for (const [k, p] of paginas.entries()) {
        setProgresso(`Guardando imagem da página ${p} (${k + 1}/${paginas.length})…`)
        const png = await paginaComoPng(doc, p)
        const up = await supabase.storage.from(BUCKET_IMPORTACOES).upload(`${imp.id}/p${p}.png`, png, { contentType: 'image/png', upsert: true })
        if (up.error) throw up.error
      }

      for (const [k, i] of escolhidas.entries()) {
        setProgresso(`Criando questão ${i.numero} (${k + 1}/${escolhidas.length})…`)
        const disc = cat.disciplinas.find((d) => d.slug === i.disciplinaEscolhida)
        if (!disc) throw new Error(`Disciplina ${i.disciplinaEscolhida} não cadastrada`)
        const { data: q, error: e1 } = await supabase.from('questoes').insert({
          disciplina_id: disc.id, origem: 'terceiros', licenca, fonte: `${fonte.trim()} — questão ${i.numero}`,
          contexto: i.contexto, enunciado: i.enunciado, gabarito: i.gabarito, resolucao_original: i.resolucaoOriginal,
          status: 'rascunho', visibilidade: 'privada', importacao_id: imp.id, numero_origem: i.numero, paginas_origem: i.paginas,
        }).select('id').single()
        if (e1) throw e1
        const { error: e2 } = await supabase.from('questao_alternativas').insert(
          (['A', 'B', 'C', 'D', 'E'] as const).map((l) => ({ questao_id: q.id, letra: l, texto: i.alternativas[l] })),
        )
        if (e2) throw e2
      }
      setMsg({ tipo: 'sucesso', texto: `${escolhidas.length} questões importadas como rascunho. Revise cada uma: texto, fórmulas, imagens, conteúdos, habilidades e resolução.` })
      setItens(null); setDoc(null); setCaderno(null); setGabarito(null)
      void carregarHistorico()
    } catch (err) {
      setMsg({ tipo: 'erro', texto: `Importação interrompida: ${traduzirErro((err as Error).message)}` })
    } finally {
      setOcupado(false); setProgresso('')
    }
  }

  if (!cat) return <Carregando />
  const opcoesDisc = cat.disciplinas.map((d) => [d.slug, d.nome] as const)

  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Importar questões de PDF</h1>
      <p className="mt-1 max-w-3xl text-texto-suave">
        O texto é lido no seu navegador. Tudo entra como <strong>rascunho privado</strong>: nada fica visível para estudantes até ser revisado e aprovado.
        Material de terceiros sem autorização deve ficar com a licença “só uso interno”.
      </p>

      <form onSubmit={analisar} className="cartao mt-6 grid gap-4 sm:grid-cols-2" noValidate>
        <div className="campo sm:col-span-2">
          <label htmlFor="i-fonte" className="rotulo">Fonte *</label>
          <input id="i-fonte" className="entrada" value={fonte} onChange={(e) => setFonte(e.target.value)} placeholder="Ex.: Simulado Bernoulli 2025 — Vol. 0, Dia 2" />
        </div>
        <div className="campo">
          <label htmlFor="i-cad" className="rotulo">Caderno de prova (PDF) *</label>
          <input id="i-cad" type="file" accept="application/pdf" className="entrada" onChange={(e) => setCaderno(e.target.files?.[0] ?? null)} />
        </div>
        <div className="campo">
          <label htmlFor="i-gab" className="rotulo">Gabarito / resolução (PDF, opcional)</label>
          <input id="i-gab" type="file" accept="application/pdf" className="entrada" onChange={(e) => setGabarito(e.target.files?.[0] ?? null)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="campo"><label htmlFor="i-de" className="rotulo">Da questão</label><input id="i-de" type="number" className="entrada" value={de} onChange={(e) => setDe(Number(e.target.value))} /></div>
          <div className="campo"><label htmlFor="i-ate" className="rotulo">Até a questão</label><input id="i-ate" type="number" className="entrada" value={ate} onChange={(e) => setAte(Number(e.target.value))} /></div>
        </div>
        <div className="campo">
          <label htmlFor="i-lic" className="rotulo">Licença</label>
          <select id="i-lic" className="entrada" value={licenca} onChange={(e) => setLicenca(e.target.value as Licenca)}>
            {Object.entries(NOME_LICENCA).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
          </select>
        </div>
        <button type="submit" className="btn btn-primario sm:col-span-2" disabled={ocupado}>{ocupado && !itens ? 'Lendo…' : 'Ler PDF e listar questões'}</button>
      </form>

      <div className="mt-4" aria-live="polite">
        {progresso && <p className="font-semibold">{progresso}</p>}
        {msg && <Alerta tipo={msg.tipo}>{msg.texto}</Alerta>}
      </div>

      {itens && (
        <section className="mt-6" aria-labelledby="t-encontradas">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="t-encontradas" className="text-xl font-bold">Questões encontradas ({itens.length})</h2>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-texto underline" onClick={() => setItens((l) => l && l.map((i) => ({ ...i, importar: i.disciplinaEscolhida === 'quimica' })))}>Só Química</button>
              <button type="button" className="btn btn-texto underline" onClick={() => setItens((l) => l && l.map((i) => ({ ...i, importar: false })))}>Nenhuma</button>
            </div>
          </div>
          <ul className="mt-3 flex flex-col gap-2">
            {itens.map((i, k) => (
              <li key={i.numero} className={`cartao flex flex-col gap-3 py-3 sm:flex-row sm:items-center ${i.importar ? 'ring-2 ring-primaria' : ''}`}>
                <label className="flex shrink-0 items-center gap-2 font-bold">
                  <input type="checkbox" checked={i.importar} className="h-5 w-5 accent-[var(--primaria)]"
                    onChange={(e) => setItens((l) => l && l.map((x, j) => (j === k ? { ...x, importar: e.target.checked } : x)))} />
                  Q{i.numero}
                </label>
                <div className="min-w-0 flex-1">
                  <p className="truncate">{(i.enunciado || i.contexto).slice(0, 160)}</p>
                  <p className="text-xs text-texto-suave">
                    págs. {i.paginas.join(', ')} · gabarito {i.gabarito ?? <strong className="text-erro">pendente</strong>} ·{' '}
                    {i.alternativasCompletas ? '5 alternativas' : <strong className="text-erro">alternativas incompletas (provável imagem)</strong>}
                    {' · '}sugestão: {NOME_SUGESTAO[i.disciplina]}
                  </p>
                </div>
                <label className="flex shrink-0 flex-col text-xs font-semibold">
                  Disciplina
                  <select className="entrada min-h-9 py-1 text-sm" value={i.disciplinaEscolhida}
                    onChange={(e) => setItens((l) => l && l.map((x, j) => (j === k ? { ...x, disciplinaEscolhida: e.target.value } : x)))}>
                    <option value="">Definir…</option>
                    {opcoesDisc.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                  </select>
                </label>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-destaque mt-4 w-full sm:w-auto" disabled={ocupado} onClick={() => void importar()}>
            {ocupado ? 'Importando…' : `Importar ${itens.filter((i) => i.importar).length} questão(ões) como rascunho`}
          </button>
        </section>
      )}

      <section className="mt-10" aria-labelledby="t-hist">
        <h2 id="t-hist" className="text-xl font-bold">Importações anteriores</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {historico.map((h) => (
            <li key={h.id} className="cartao flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-semibold">{h.fonte}</p>
                <p className="text-sm text-texto-suave">{h.arquivo_caderno}{h.arquivo_gabarito ? ` + ${h.arquivo_gabarito}` : ''} · {new Date(h.criado_em).toLocaleString('pt-BR')} · {h.questoes[0]?.count ?? 0} questões</p>
              </div>
              <Link to={`/app/questoes?importacao=${h.id}`} className="btn btn-secundario shrink-0">Revisar questões</Link>
            </li>
          ))}
          {!historico.length && <li className="text-texto-suave">Nenhuma importação ainda.</li>}
        </ul>
      </section>
    </>
  )
}
