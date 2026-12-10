import { api, enviarArquivo, urlImagem } from '../servidor'
import { LETRAS, type ImagemQuestao, type QuestaoCompleta } from './tipos'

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
  const qc = await api<QuestaoCompleta>('questao_carregar', { id })
  return { ...qc, imagens: comUrls(qc.imagens) }
}

/** Endereço de cada imagem (servida pela API, que confere a permissão). */
export function comUrls<T extends { caminho: string }>(imagens: T[]): (T & { url: string })[] {
  return imagens.map((img) => ({ ...img, url: urlImagem('questoes', img.caminho) }))
}

/** Salva a questão e todos os vínculos (numa transação, no servidor). Devolve o id. */
export async function salvarQuestao(qc: QuestaoCompleta): Promise<string> {
  const r = await api<{ id: string }>('questao_salvar', {
    questao: qc.questao,
    alternativas: qc.alternativas,
    conteudos: qc.conteudos,
    habilidades: qc.habilidades.map((h) => ({ habilidade_id: h.habilidade_id, validada: h.validada })),
    imagens: qc.imagens.map((i: ImagemQuestao) => ({ ordem: i.ordem, caminho: i.caminho, alt: i.alt, legenda: i.legenda, largura: i.largura ?? null, altura: i.altura ?? null })),
  })
  return r.id
}

/** Envia um arquivo de imagem da questão. Devolve o caminho guardado. */
export function enviarImagem(questaoId: string, arquivo: Blob): Promise<string> {
  return enviarArquivo('questoes', { questao_id: questaoId }, arquivo)
}

export const pendencias = (id: string) => api<string[]>('questao_pendencias', { id })
export const aprovarQuestao = (id: string, publicar: boolean) => api('questao_aprovar', { id, publicar })
export const excluirQuestao = (id: string) => api('questao_excluir', { id })
