/**
 * Conversa com a API em PHP (pasta api/), que usa o banco MySQL da pasta projetos.
 * A sessão fica num cookie HttpOnly; o navegador nunca vê senha nem token.
 */
const BASE = `${import.meta.env.BASE_URL}api/`

export class ErroServidor extends Error {
  status: number
  constructor(mensagem: string, status: number) {
    super(mensagem)
    this.status = status
  }
}

/* Avisa o AuthProvider quando a sessão terminou (senha trocada em outro aparelho, conta desativada…) */
const ouvintesSessao = new Set<() => void>()
export function aoPerderSessao(fn: () => void) {
  ouvintesSessao.add(fn)
  return () => { ouvintesSessao.delete(fn) }
}

async function tratar<T>(r: Response): Promise<T> {
  const j = await r.json().catch(() => null)
  if (!r.ok) {
    if (r.status === 401) ouvintesSessao.forEach((fn) => fn())
    throw new ErroServidor((j && typeof j.erro === 'string' && j.erro) || `Erro ${r.status} no servidor.`, r.status)
  }
  return j as T
}

/** Chama uma ação da API e devolve o JSON da resposta (ou lança ErroServidor com a mensagem em português). */
export async function api<T = unknown>(acao: string, dados: Record<string, unknown> = {}): Promise<T> {
  let r: Response
  try {
    r = await fetch(`${BASE}?acao=${encodeURIComponent(acao)}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Aprovae': '1' },
      body: JSON.stringify(dados),
    })
  } catch {
    throw new ErroServidor('Sem conexão com o servidor. Verifique sua internet.', 0)
  }
  return tratar<T>(r)
}

export type Balde = 'questoes' | 'importacoes'

/** Envia um arquivo (imagem de questão ou página de PDF importado). Devolve o caminho guardado. */
export async function enviarArquivo(balde: Balde, campos: Record<string, string>, arquivo: Blob): Promise<string> {
  const f = new FormData()
  f.append('balde', balde)
  for (const [k, v] of Object.entries(campos)) f.append(k, v)
  f.append('arquivo', arquivo, `arquivo.${(arquivo.type.split('/')[1] || 'png').replace('svg+xml', 'svg')}`)
  let r: Response
  try {
    r = await fetch(`${BASE}?acao=enviar_arquivo`, { method: 'POST', credentials: 'same-origin', headers: { 'X-Aprovae': '1' }, body: f })
  } catch {
    throw new ErroServidor('Sem conexão com o servidor. Verifique sua internet.', 0)
  }
  return (await tratar<{ caminho: string }>(r)).caminho
}

/** Endereço de uma imagem guardada no banco (a API confere se quem pede pode vê-la). */
export const urlImagem = (balde: Balde, caminho: string) => `${BASE}imagem.php?b=${balde}&c=${encodeURIComponent(caminho)}`

/** Mensagem de erro amigável. A API já responde em português; aqui só cobrimos falhas de rede. */
export function traduzirErro(msg?: string | null): string {
  if (!msg) return 'Algo deu errado. Tente novamente.'
  const m = msg.toLowerCase()
  if (m.includes('failed to fetch') || m.includes('networkerror') || m.includes('load failed')) return 'Sem conexão com o servidor. Verifique sua internet.'
  return msg
}
