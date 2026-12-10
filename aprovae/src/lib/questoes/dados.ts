import { supabase } from '../supabase'
import { LETRAS, type Alternativa, type ImagemQuestao, type Questao, type QuestaoCompleta } from './tipos'

export const BUCKET_QUESTOES = 'questoes'
export const BUCKET_IMPORTACOES = 'importacoes'

export function questaoVazia(disciplina_id: number): QuestaoCompleta {
  return {
    questao: {
      disciplina_id, serie: null, dificuldade: null, origem: 'autoral', fonte: '', ano_aplicacao: null, licenca: 'propria',
      contexto: '', enunciado: '', gabarito: null, res_interpretacao: '', res_fundamentacao: '', res_passo_a_passo: '',
      res_sintese: '', resolucao_original: '', status: 'rascunho', visibilidade: 'privada',
    },
    alternativas: LETRAS.map((letra) => ({ letra, texto: '', comentario: '' })),
    conteudos: [],
    habilidades: [],
    imagens: [],
  }
}

export async function carregarQuestao(id: string): Promise<QuestaoCompleta> {
  const [q, a, c, h, i] = await Promise.all([
    supabase.from('questoes').select('*').eq('id', id).single(),
    supabase.from('questao_alternativas').select('letra,texto,comentario').eq('questao_id', id),
    supabase.from('questao_conteudos').select('conteudo_id,principal').eq('questao_id', id),
    supabase.from('questao_habilidades').select('habilidade_id,validada,validada_por,validada_em').eq('questao_id', id),
    supabase.from('questao_imagens').select('*').eq('questao_id', id).order('ordem'),
  ])
  const erro = q.error || a.error || c.error || h.error || i.error
  if (erro) throw erro
  const alts = LETRAS.map((letra) => (a.data as Alternativa[]).find((x) => x.letra === letra) ?? { letra, texto: '', comentario: '' })
  const imagens = await comUrls(i.data as ImagemQuestao[])
  return { questao: q.data as Questao, alternativas: alts, conteudos: c.data ?? [], habilidades: h.data ?? [], imagens }
}

/** Gera URLs temporárias (1 h) para as imagens privadas. */
export async function comUrls(imagens: ImagemQuestao[]): Promise<ImagemQuestao[]> {
  if (!imagens.length) return imagens
  const { data } = await supabase.storage.from(BUCKET_QUESTOES).createSignedUrls(imagens.map((x) => x.caminho), 3600)
  return imagens.map((img) => ({ ...img, url: data?.find((d) => d.path === img.caminho)?.signedUrl ?? undefined }))
}

/** Salva a questão e todos os vínculos. Devolve o id. */
export async function salvarQuestao(qc: QuestaoCompleta): Promise<string> {
  const q = { ...qc.questao }
  delete q.criado_em; delete q.atualizado_em; delete q.revisado_em
  // status 'aprovada' só muda pela ação Aprovar; aqui nunca enviamos a aprovação
  const linha = {
    ...q,
    fonte: q.fonte?.trim() || null,
    ano_aplicacao: q.ano_aplicacao || null,
  }

  let id = q.id
  if (id) {
    const { error } = await supabase.from('questoes').update(linha).eq('id', id)
    if (error) throw error
  } else {
    const { data, error } = await supabase.from('questoes').insert(linha).select('id').single()
    if (error) throw error
    id = data.id as string
  }

  const r1 = await supabase.from('questao_alternativas').upsert(
    qc.alternativas.map((a) => ({ questao_id: id, letra: a.letra, texto: a.texto, comentario: a.comentario })),
  )
  if (r1.error) throw r1.error

  // conteúdos: substitui o conjunto
  const r2 = await supabase.from('questao_conteudos').delete().eq('questao_id', id)
  if (r2.error) throw r2.error
  if (qc.conteudos.length) {
    const r3 = await supabase.from('questao_conteudos').insert(qc.conteudos.map((c) => ({ questao_id: id, ...c })))
    if (r3.error) throw r3.error
  }

  // habilidades: upsert (preserva quem validou) + remove as desmarcadas
  const manter = qc.habilidades.map((h) => h.habilidade_id)
  if (manter.length) {
    const r4 = await supabase.from('questao_habilidades').upsert(
      qc.habilidades.map((h) => ({ questao_id: id, habilidade_id: h.habilidade_id, validada: h.validada })),
    )
    if (r4.error) throw r4.error
  }
  let del = supabase.from('questao_habilidades').delete().eq('questao_id', id)
  if (manter.length) del = del.not('habilidade_id', 'in', `(${manter.join(',')})`)
  const r5 = await del
  if (r5.error) throw r5.error

  // imagens: metadados (o arquivo é enviado por enviarImagem)
  const r6 = await supabase.from('questao_imagens').delete().eq('questao_id', id).not('ordem', 'in', `(${[0, ...qc.imagens.map((i) => i.ordem)].join(',')})`)
  if (r6.error) throw r6.error
  if (qc.imagens.length) {
    const r7 = await supabase.from('questao_imagens').upsert(
      qc.imagens.map((i) => ({ questao_id: id, ordem: i.ordem, caminho: i.caminho, alt: i.alt, legenda: i.legenda, largura: i.largura ?? null, altura: i.altura ?? null })),
      { onConflict: 'questao_id,ordem' },
    )
    if (r7.error) throw r7.error
  }
  return id!
}

/** Envia um arquivo de imagem para <questao_id>/<nome>. */
export async function enviarImagem(questaoId: string, arquivo: Blob, extensao = 'png'): Promise<string> {
  const caminho = `${questaoId}/${crypto.randomUUID()}.${extensao}`
  const { error } = await supabase.storage.from(BUCKET_QUESTOES).upload(caminho, arquivo, { contentType: arquivo.type || `image/${extensao}` })
  if (error) throw error
  return caminho
}

export async function pendencias(id: string): Promise<string[]> {
  const { data, error } = await supabase.rpc('pendencias_questao', { q: id })
  if (error) throw error
  return (data as string[]) ?? []
}
