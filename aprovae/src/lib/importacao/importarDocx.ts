// Importação de listas em Word para o banco (navegador, só administrador).
import { supabase } from '../supabase'
import { BUCKET_QUESTOES } from '../questoes/dados'
import type { Conteudo, Disciplina, Letra } from '../questoes/tipos'
import { lerDocx, type ImagemDocx } from './docx'
import { segmentarDocx, sugerirConteudo, sugerirDisciplina, type QuestaoDocx } from './segmentarDocx'

const RE_IMG = /\u0003(\d+)\u0004/g
const LETRAS: Letra[] = ['A', 'B', 'C', 'D', 'E']

export type SemFonte = 'autoral' | 'terceiros_interno'
export type Situacao = 'nova' | 'repetida' | 'no_banco'

export interface ItemImport {
  chave: string
  arquivo: string
  indice: number
  q: QuestaoDocx
  assinatura: string
  situacao: Situacao
  selecionada: boolean
  disciplinaId: number
  conteudoId: number | null
}

export interface ArquivoLido { nome: string; serie: number | null; imagens: Map<number, ImagemDocx>; urls: Map<number, string> }

async function sha(dados: Uint8Array | string): Promise<string> {
  const bytes = typeof dados === 'string' ? new TextEncoder().encode(dados) : dados
  const h = await crypto.subtle.digest('SHA-256', bytes as BufferSource)
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
}

const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp' }

export async function lerArquivo(arquivo: File, disciplinas: Disciplina[], conteudos: Conteudo[]): Promise<{ lido: ArquivoLido; itens: ItemImport[] }> {
  const { blocos, imagens } = await lerDocx(await arquivo.arrayBuffer())
  const { questoes, serieArquivo } = segmentarDocx(blocos)
  const mapa = new Map(imagens.map((i) => [i.k, i]))
  const urls = new Map<number, string>()
  for (const i of imagens) if (i.suportada && i.dados.length) urls.set(i.k, URL.createObjectURL(new Blob([i.dados as BlobPart], { type: MIME[i.ext] ?? 'image/png' })))
  const quimica = disciplinas.find((d) => d.slug === 'quimica') ?? disciplinas[0]
  const ativos = conteudos.filter((c) => c.ativo)

  const itens: ItemImport[] = []
  for (const [indice, q] of questoes.entries()) {
    let assinatura: string
    if (q.normalizado.length >= 40) assinatura = 'txt:' + (await sha(q.normalizado.slice(0, 400)))
    else {
      const dados = q.imagens.map((k) => mapa.get(k)?.dados).filter((d): d is Uint8Array => !!d?.length)
      assinatura = dados.length ? 'img:' + (await sha(dados[0])) : 'txt:' + (await sha(q.normalizado + '#' + arquivo.name + '#' + indice))
    }
    const sd = sugerirDisciplina(q.rotuloConteudo)
    const disc = (sd && disciplinas.find((d) => d.slug === sd)) || quimica
    const cont = disc.id === quimica.id ? sugerirConteudo(q.rotuloConteudo, arquivo.name, ativos.filter((c) => c.disciplina_id === quimica.id)) : null
    itens.push({
      chave: `${arquivo.name}#${indice}`, arquivo: arquivo.name, indice, q, assinatura, situacao: 'nova',
      selecionada: q.tipo === 'objetiva' || q.tipo === 'imagem', disciplinaId: disc.id, conteudoId: cont?.id ?? null,
    })
  }
  return { lido: { nome: arquivo.name, serie: serieArquivo, imagens: mapa, urls }, itens }
}

/**
 * Marca repetidas: dentro do lote fica a melhor versão (com gabarito, com fonte, com mais texto);
 * as que já estão no banco não são importadas de novo.
 */
export async function marcarRepetidas(itens: ItemImport[]): Promise<void> {
  const nota = (i: ItemImport) => (i.q.gabarito ? 4 : 0) + (i.q.fonte ? 2 : 0) + (i.q.tipo === 'objetiva' ? 1 : 0)
  const grupos = new Map<string, ItemImport[]>()
  for (const i of itens) grupos.set(i.assinatura, [...(grupos.get(i.assinatura) ?? []), i])
  for (const g of grupos.values()) {
    g.sort((a, b) => nota(b) - nota(a))
    g.slice(1).forEach((i) => { i.situacao = 'repetida'; i.selecionada = false })
    // a versão escolhida herda o gabarito de uma repetida, se só ela tiver
    if (!g[0].q.gabarito) { const comGab = g.find((x) => x.q.gabarito); if (comGab) g[0].q = { ...g[0].q, gabarito: comGab.q.gabarito, gabaritoOrigem: comGab.q.gabaritoOrigem } }
  }
  const todas = [...grupos.keys()]
  const existentes = new Set<string>()
  for (let i = 0; i < todas.length; i += 400) {
    const { data, error } = await supabase.rpc('assinaturas_existentes', { p_assinaturas: todas.slice(i, i + 400) })
    if (error) throw error
    for (const a of (data as string[]) ?? []) existentes.add(a)
  }
  for (const i of itens) if (existentes.has(i.assinatura)) { i.situacao = 'no_banco'; i.selecionada = false }
}

/** Origem, fonte e licença. A instituição de origem é sempre citada quando conhecida. */
export function classificar(q: QuestaoDocx, semFonte: SemFonte) {
  if (q.enem) {
    return { origem: q.ano ? 'enem_oficial' : 'terceiros', fonte: q.fonte ?? 'ENEM', ano: q.ano, licenca: 'publica_oficial' } as const
  }
  if (q.fonte) return { origem: q.adaptada ? 'adaptada' : 'terceiros', fonte: q.fonte, ano: q.ano, licenca: 'citacao_fonte' } as const
  return semFonte === 'autoral'
    ? ({ origem: 'autoral', fonte: null, ano: null, licenca: 'propria' } as const)
    : ({ origem: 'terceiros', fonte: null, ano: null, licenca: 'terceiros_uso_interno' } as const)
}

async function paraPngSePreciso(img: ImagemDocx): Promise<{ blob: Blob; ext: string }> {
  if (['png', 'jpg', 'jpeg', 'webp'].includes(img.ext)) return { blob: new Blob([img.dados as BlobPart], { type: MIME[img.ext] }), ext: img.ext === 'jpeg' ? 'jpg' : img.ext }
  const bmp = await createImageBitmap(new Blob([img.dados as BlobPart], { type: MIME[img.ext] }))
  const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height
  c.getContext('2d')!.drawImage(bmp, 0, 0)
  const blob = await new Promise<Blob>((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error('Falha ao converter imagem'))), 'image/png'))
  return { blob, ext: 'png' }
}

/** Grava uma questão (rascunho, privada) com alternativas, conteúdo sugerido e imagens. */
export async function gravarQuestao(item: ItemImport, lido: ArquivoLido, importacaoId: string, semFonte: SemFonte, serieDoConteudo: number | null): Promise<string> {
  const q = item.q
  const cls = classificar(q, semFonte)
  // imagens da questão: renumera 1..n na ordem em que aparecem
  const ordem = new Map<number, number>()
  const usadas = [...new Set(q.imagens)]
  let n = 0
  for (const k of usadas) if (lido.imagens.get(k)?.suportada && lido.imagens.get(k)!.dados.length) ordem.set(k, ++n)
  let pendentes = 0
  const trocar = (t: string) => t.replace(RE_IMG, (_, k) => {
    const o = ordem.get(Number(k))
    if (o) return `![Imagem ${o}](img:${o})`
    pendentes++
    return '**[⚠ FIGURA PENDENTE: imagem do Word em formato não suportado]**'
  })
  const notas = [`Importada de “${item.arquivo}”, questão ${q.numero}.`, ...q.avisos]
  if (q.rotuloConteudo) notas.push(`Conteúdo indicado no arquivo: ${q.rotuloConteudo}`)
  if (q.gabaritoOrigem === 'cor') notas.push('Gabarito deduzido da alternativa destacada em cor na versão do professor.')

  const contexto = trocar(q.contexto)
  const enunciado = trocar(q.enunciado)
  const alternativas = (q.alternativas ?? ['', '', '', '', '']).map(trocar)
  if (pendentes) notas.push(`${pendentes} figura(s) em formato EMF/WMF não importada(s).`)

  const { data, error } = await supabase.from('questoes').insert({
    disciplina_id: item.disciplinaId,
    serie: serieDoConteudo ?? lido.serie,
    origem: cls.origem, fonte: cls.fonte, ano_aplicacao: cls.ano, licenca: cls.licenca,
    contexto, enunciado, gabarito: q.gabarito,
    status: 'rascunho', visibilidade: 'privada',
    importacao_id: importacaoId, numero_origem: q.numero, assinatura: item.assinatura,
    notas_importacao: notas.join('\n'),
  }).select('id').single()
  if (error) throw error
  const id = data.id as string

  const r1 = await supabase.from('questao_alternativas').insert(LETRAS.map((letra, i) => ({ questao_id: id, letra, texto: alternativas[i] ?? '', comentario: '' })))
  if (r1.error) throw r1.error
  if (item.conteudoId) {
    const r2 = await supabase.from('questao_conteudos').insert({ questao_id: id, conteudo_id: item.conteudoId, principal: true })
    if (r2.error) throw r2.error
  }
  for (const [k, o] of ordem) {
    const img = lido.imagens.get(k)!
    const { blob, ext } = await paraPngSePreciso(img)
    const caminho = `${id}/${crypto.randomUUID()}.${ext}`
    const up = await supabase.storage.from(BUCKET_QUESTOES).upload(caminho, blob, { contentType: blob.type })
    if (up.error) throw up.error
    const r3 = await supabase.from('questao_imagens').insert({ questao_id: id, ordem: o, caminho, alt: 'PENDENTE: descrever a imagem', legenda: '' })
    if (r3.error) throw r3.error
  }
  return id
}

/** Texto de prévia com as imagens locais (antes de enviar). */
export function previaComImagens(t: string, lido: ArquivoLido): { texto: string; imagens: { ordem: number; url: string; alt: string }[] } {
  const imagens: { ordem: number; url: string; alt: string }[] = []
  const texto = t.replace(RE_IMG, (_, k) => {
    const url = lido.urls.get(Number(k))
    if (!url) return '**[figura em formato não suportado]**'
    if (!imagens.some((i) => i.ordem === Number(k))) imagens.push({ ordem: Number(k), url, alt: 'Figura da questão' })
    return `![Figura](img:${k})`
  })
  return { texto, imagens }
}
