// Leitura de listas de questões em Word (.docx), no navegador ou no Node.
// Converte cada parágrafo/tabela em texto no formato das questões (Markdown + $LaTeX$),
// preservando: índices/expoentes (H₂O, Fe³⁺), equações do Word (OMML → LaTeX),
// a posição das imagens e a marcação em cor (usada como gabarito sugerido nas versões "professor").
import JSZip from 'jszip'
import { DOMParser } from '@xmldom/xmldom'

/** Sentinelas dentro do texto: início/fim de trecho colorido e posição de imagem. */
export const COR_INI = '\u0001'
export const COR_FIM = '\u0002'
/** Parágrafo de lista automática do Word com letras (a, b, c…) ou números (1, 2, 3…, nível 0). */
export const LISTA_LETRA = '\u0005'
export const LISTA_NUMERO = '\u0006'
export const imgToken = (k: number) => `\u0003${k}\u0004`
export const RE_IMG_TOKEN = /\u0003(\d+)\u0004/g

export interface BlocoDocx { tipo: 'p' | 'tabela'; texto: string }
export interface ImagemDocx { k: number; caminho: string; ext: string; dados: Uint8Array; suportada: boolean }
export interface DocxLido { blocos: BlocoDocx[]; imagens: ImagemDocx[] }

type No = { nodeName: string; nodeType: number; childNodes: ArrayLike<No>; nodeValue: string | null; getAttribute?: (n: string) => string | null }

const filhos = (n: No): No[] => Array.from(n.childNodes ?? []).filter((c) => c.nodeType === 1)
const filho = (n: No, nome: string) => filhos(n).find((c) => c.nodeName === nome)
const attr = (n: No | undefined, nome: string) => n?.getAttribute?.(nome) ?? null
function descendente(n: No, nome: string): No | undefined {
  for (const c of filhos(n)) {
    if (c.nodeName === nome) return c
    const d = descendente(c, nome)
    if (d) return d
  }
}

// ---------------------------------------------------------------------------
// Texto
// ---------------------------------------------------------------------------
const SUB: Record<string, string> = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋', '−': '₋', '(': '₍', ')': '₎' }
const SUP: Record<string, string> = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '−': '⁻', '(': '⁽', ')': '⁾', n: 'ⁿ' }

function indice(t: string, tabela: Record<string, string>, tag: 'sub' | 'sup'): string {
  const s = t.trim()
  if (!s) return t
  if ([...s].every((c) => tabela[c])) return [...s].map((c) => tabela[c]).join('')
  return `<${tag}>${escaparMd(s)}</${tag}>`
}

/** Escapa o que o Markdown/fórmulas interpretariam por engano. */
export function escaparMd(t: string): string {
  return t.replace(/\\/g, '\\\\').replace(/([*_$`[\]])/g, '\\$1').replace(/</g, '&lt;')
}

/** Vírgula decimal em fórmula: "28,3" vira "28{,}3" para o KaTeX não pôr espaço depois dela. */
export function virgulaDecimal(tex: string): string {
  return tex.replace(/(\d),(?=\d)/g, '$1{,}')
}

/** Cor "de verdade" (azul, vermelho, verde…), não preto/cinza escuro. */
function corMarcante(val: string | null): boolean {
  if (!val || !/^[0-9a-f]{6}$/i.test(val)) return false
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(val.slice(i, i + 2), 16))
  return Math.max(r, g, b) - Math.min(r, g, b) > 80
}

// ---------------------------------------------------------------------------
// Equações do Word (OMML) → LaTeX
// ---------------------------------------------------------------------------
const SIMBOLOS: Record<string, string> = {
  '→': '\\rightarrow ', '⟶': '\\longrightarrow ', '←': '\\leftarrow ', '⇌': '\\rightleftharpoons ', '⇄': '\\rightleftarrows ',
  '↔': '\\leftrightarrow ', '⇒': '\\Rightarrow ', '↑': '\\uparrow ', '↓': '\\downarrow ',
  'Δ': '\\Delta ', '∆': '\\Delta ', 'α': '\\alpha ', 'β': '\\beta ', 'γ': '\\gamma ', 'δ': '\\delta ', 'λ': '\\lambda ', 'μ': '\\mu ', 'µ': '\\mu ',
  'π': '\\pi ', 'θ': '\\theta ', 'ρ': '\\rho ', 'σ': '\\sigma ', 'τ': '\\tau ', 'ω': '\\omega ', 'Ω': '\\Omega ', 'ν': '\\nu ', 'ε': '\\varepsilon ',
  '·': '\\cdot ', '⋅': '\\cdot ', '×': '\\times ', '÷': '\\div ', '±': '\\pm ', '∓': '\\mp ', '≈': '\\approx ', '≅': '\\cong ', '≠': '\\neq ',
  '≤': '\\le ', '≥': '\\ge ', '∞': '\\infty ', '°': '^{\\circ}', '−': '-', '…': '\\ldots ', '∑': '\\sum ', '∫': '\\int ', '√': '\\surd ',
  '%': '\\%', '#': '\\#', '&': '\\&', '{': '\\{', '}': '\\}', '_': '\\_', '^': '\\hat{}', '~': '\\sim ', '\\': '\\backslash ', '$': '\\$',
}

function texDeTexto(t: string, normal: boolean): string {
  let out = ''
  let palavra = ''
  const fechar = () => {
    if (!palavra) return
    const p = palavra.replace(/ +$/, '')
    const resto = palavra.slice(p.length)
    out += `\\mathrm{${p.replace(/ /g, '\\ ')}}` + (resto ? '\\ ' : '')
    palavra = ''
  }
  for (const c of t) {
    if (/[A-Za-zÀ-ÿ]/.test(c)) { palavra += c; continue }
    if (palavra && c === ' ' && normal) { palavra += c; continue }
    fechar()
    if (SIMBOLOS[c] !== undefined) out += SIMBOLOS[c]
    else if (c === ' ') out += '\\ '
    else out += c
  }
  fechar()
  return out
}

const NARY: Record<string, string> = { '∑': '\\sum', '∏': '\\prod', '∫': '\\int', '∬': '\\iint', '∮': '\\oint', '⋃': '\\bigcup', '⋂': '\\bigcap' }
const ACENTO: Record<string, string> = { '\u0302': '\\hat', '\u20d7': '\\vec', '\u0305': '\\overline', '\u0304': '\\bar', '\u0307': '\\dot', '\u0308': '\\ddot', '\u0303': '\\tilde' }
const DELIM: Record<string, string> = { '(': '(', ')': ')', '[': '[', ']': ']', '{': '\\{', '}': '\\}', '|': '|', '‖': '\\|', '⟨': '\\langle', '⟩': '\\rangle', '': '.' }
const SETA_GRUPO: Record<string, string> = { '→': '\\xrightarrow', '⟶': '\\xrightarrow', '←': '\\xleftarrow', '⇌': '\\xrightleftharpoons', '⇄': '\\xrightleftharpoons' }

const val = (n: No | undefined, pr: string, el: string) => {
  const p = n && filho(n, pr)
  const e = p && filho(p, el)
  return e ? attr(e, 'm:val') : null
}

export function ommlParaTex(n: No): string {
  const arg = (nome: string) => { const a = filho(n, nome); return a ? ommlParaTex(a) : '' }
  const todos = () => filhos(n).map(ommlParaTex).join('')
  switch (n.nodeName) {
    case 'm:oMath': case 'm:e': case 'm:num': case 'm:den': case 'm:sub': case 'm:sup': case 'm:deg':
    case 'm:lim': case 'm:fName': case 'm:box': case 'm:borderBox':
      return todos()
    case 'm:r': {
      const normal = !!descendente(n, 'm:nor') || attr(filho(filho(n, 'm:rPr') ?? n, 'm:sty') ?? undefined, 'm:val') === 'p'
      return filhos(n).filter((c) => c.nodeName === 'm:t' || c.nodeName === 'w:t').map((c) => texDeTexto(textoDe(c), normal)).join('')
    }
    case 'm:sSub': return `{${arg('m:e')}}_{${arg('m:sub')}}`
    case 'm:sSup': return `{${arg('m:e')}}^{${arg('m:sup')}}`
    case 'm:sSubSup': return `{${arg('m:e')}}_{${arg('m:sub')}}^{${arg('m:sup')}}`
    case 'm:sPre': return `{}_{${arg('m:sub')}}^{${arg('m:sup')}}{${arg('m:e')}}`
    case 'm:f': return val(n, 'm:fPr', 'm:type') === 'lin' ? `${arg('m:num')}/${arg('m:den')}` : `\\frac{${arg('m:num')}}{${arg('m:den')}}`
    case 'm:rad': { const g = arg('m:deg'); return g ? `\\sqrt[${g}]{${arg('m:e')}}` : `\\sqrt{${arg('m:e')}}` }
    case 'm:d': {
      const ini = val(n, 'm:dPr', 'm:begChr') ?? '('
      const fim = val(n, 'm:dPr', 'm:endChr') ?? ')'
      const sep = val(n, 'm:dPr', 'm:sepChr') ?? '|'
      const es = filhos(n).filter((c) => c.nodeName === 'm:e').map(ommlParaTex)
      return `\\left${DELIM[ini] ?? '('}${es.join(sep === '|' ? '\\mid ' : texDeTexto(sep, false))}\\right${DELIM[fim] ?? ')'}`
    }
    case 'm:nary': {
      const c = val(n, 'm:naryPr', 'm:chr') ?? '∫'
      const s = arg('m:sub'), p = arg('m:sup')
      return `${NARY[c] ?? texDeTexto(c, false)}${s ? `_{${s}}` : ''}${p ? `^{${p}}` : ''}{${arg('m:e')}}`
    }
    case 'm:func': return `\\operatorname{${filho(n, 'm:fName') ? textoPlano(filho(n, 'm:fName')!) : ''}}{${arg('m:e')}}`
    case 'm:acc': { const c = val(n, 'm:accPr', 'm:chr') ?? '\u0302'; return `${ACENTO[c] ?? '\\hat'}{${arg('m:e')}}` }
    case 'm:bar': return val(n, 'm:barPr', 'm:pos') === 'bot' ? `\\underline{${arg('m:e')}}` : `\\overline{${arg('m:e')}}`
    case 'm:groupChr': {
      const c = val(n, 'm:groupChrPr', 'm:chr') ?? '⏟'
      const e = arg('m:e')
      if (SETA_GRUPO[c]) return `${SETA_GRUPO[c]}{${e}}`
      return c === '⏞' ? `\\overbrace{${e}}` : `\\underbrace{${e}}`
    }
    case 'm:limUpp': return `\\overset{${arg('m:lim')}}{${arg('m:e')}}`
    case 'm:limLow': return `\\underset{${arg('m:lim')}}{${arg('m:e')}}`
    case 'm:eqArr': return `\\begin{aligned}${filhos(n).filter((c) => c.nodeName === 'm:e').map(ommlParaTex).join('\\\\')}\\end{aligned}`
    case 'm:m': return `\\begin{matrix}${filhos(n).filter((c) => c.nodeName === 'm:mr').map((r) => filhos(r).filter((c) => c.nodeName === 'm:e').map(ommlParaTex).join('&')).join('\\\\')}\\end{matrix}`
    default:
      return n.nodeName.endsWith('Pr') || n.nodeName === 'm:ctrlPr' ? '' : todos()
  }
}

function textoDe(n: No): string {
  return Array.from(n.childNodes ?? []).map((c) => (c.nodeType === 3 ? c.nodeValue ?? '' : '')).join('')
}
function textoPlano(n: No): string {
  if (n.nodeName === 'm:t' || n.nodeName === 'w:t') return textoDe(n)
  return filhos(n).map(textoPlano).join('')
}

// ---------------------------------------------------------------------------
// Documento
// ---------------------------------------------------------------------------
const SUPORTADAS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'])

export async function lerDocx(arquivo: ArrayBuffer | Uint8Array): Promise<DocxLido> {
  const zip = await JSZip.loadAsync(arquivo)
  const docXml = await zip.file('word/document.xml')?.async('string')
  if (!docXml) throw new Error('Arquivo .docx inválido (sem word/document.xml)')
  const relsXml = (await zip.file('word/_rels/document.xml.rels')?.async('string')) ?? ''
  const rels = new Map<string, string>()
  for (const m of relsXml.matchAll(/<Relationship\b[^>]*?Id="([^"]+)"[^>]*?Target="([^"]+)"/g)) rels.set(m[1], m[2])
  for (const m of relsXml.matchAll(/<Relationship\b[^>]*?Target="([^"]+)"[^>]*?Id="([^"]+)"/g)) rels.set(m[2], m[1])

  const doc = new DOMParser().parseFromString(docXml, 'text/xml') as unknown as No

  // Formato das listas automáticas: numId:ilvl → numFmt (lowerLetter, upperLetter, decimal…)
  const formatos = new Map<string, string>()
  const numXml = await zip.file('word/numbering.xml')?.async('string')
  if (numXml) {
    const nd = new DOMParser().parseFromString(numXml, 'text/xml') as unknown as No
    const raiz = descendente(nd, 'w:numbering')
    const abstratos = new Map<string, Map<string, string>>()
    for (const a of filhos(raiz ?? nd).filter((x) => x.nodeName === 'w:abstractNum')) {
      const m = new Map<string, string>()
      for (const l of filhos(a).filter((x) => x.nodeName === 'w:lvl')) m.set(attr(l, 'w:ilvl') ?? '0', attr(filho(l, 'w:numFmt'), 'w:val') ?? '')
      abstratos.set(attr(a, 'w:abstractNumId') ?? '', m)
    }
    for (const n of filhos(raiz ?? nd).filter((x) => x.nodeName === 'w:num')) {
      const id = attr(n, 'w:numId') ?? ''
      const base = abstratos.get(attr(filho(n, 'w:abstractNumId'), 'w:val') ?? '') ?? new Map()
      for (const [lv, f] of base) formatos.set(`${id}:${lv}`, f)
      for (const o of filhos(n).filter((x) => x.nodeName === 'w:lvlOverride')) {
        const f = attr(filho(filho(o, 'w:lvl') ?? o, 'w:numFmt'), 'w:val')
        if (f) formatos.set(`${id}:${attr(o, 'w:ilvl') ?? '0'}`, f)
      }
    }
  }
  const prefixoLista = (p: No): string => {
    const np = filho(filho(p, 'w:pPr') ?? p, 'w:numPr')
    if (!np) return ''
    const id = attr(filho(np, 'w:numId'), 'w:val') ?? ''
    const lv = attr(filho(np, 'w:ilvl'), 'w:val') ?? '0'
    if (id === '0') return ''
    const f = formatos.get(`${id}:${lv}`) ?? ''
    if (/letter/i.test(f)) return LISTA_LETRA
    if (f === 'decimal' && lv === '0') return LISTA_NUMERO
    return ''
  }
  const body = descendente(doc, 'w:body')
  if (!body) throw new Error('Documento vazio')

  const imagens: ImagemDocx[] = []
  const porRel = new Map<string, number>()
  const pendentes: Promise<void>[] = []
  const imagem = (rid: string | null): string => {
    if (!rid || !rels.has(rid)) return ''
    if (!porRel.has(rid)) {
      const alvo = rels.get(rid)!.replace(/^\/?(word\/)?/, '')
      const caminho = `word/${alvo}`
      const ext = (alvo.split('.').pop() ?? '').toLowerCase()
      const k = imagens.length + 1
      porRel.set(rid, k)
      const reg: ImagemDocx = { k, caminho, ext, dados: new Uint8Array(), suportada: SUPORTADAS.has(ext) }
      imagens.push(reg)
      const f = zip.file(caminho)
      if (f) pendentes.push(f.async('uint8array').then((d) => { reg.dados = d }))
      else reg.suportada = false
    }
    return imgToken(porRel.get(rid)!)
  }

  /** Conteúdo de um parágrafo (ou de qualquer nó com runs). */
  const inline = (n: No): string => {
    let out = ''
    for (const c of filhos(n)) {
      switch (c.nodeName) {
        case 'w:r': out += run(c); break
        case 'm:oMath': { const t = virgulaDecimal(ommlParaTex(c).trim()); if (t) out += ` $${t}$ `; break }
        case 'm:oMathPara': for (const m of filhos(c).filter((x) => x.nodeName === 'm:oMath')) { const t = virgulaDecimal(ommlParaTex(m).trim()); if (t) out += ` $${t}$ ` } break
        case 'w:hyperlink': case 'w:smartTag': case 'w:ins': case 'w:fldSimple': case 'w:customXml': case 'w:sdt': case 'w:sdtContent':
          out += inline(c); break
        case 'mc:AlternateContent': { const ch = filho(c, 'mc:Choice') ?? filho(c, 'mc:Fallback'); if (ch) out += inline(ch); break }
        default: break // w:pPr, w:del, w:bookmarkStart, comentários…
      }
    }
    return out
  }

  const run = (r: No): string => {
    const pr = filho(r, 'w:rPr')
    const va = pr ? attr(filho(pr, 'w:vertAlign'), 'w:val') : null
    const colorido = !!pr && (corMarcante(attr(filho(pr, 'w:color'), 'w:val'))
      || (!!filho(pr, 'w:highlight') && attr(filho(pr, 'w:highlight'), 'w:val') !== 'none'))
    const out = pedacos(filhos(r), va)
    return colorido && out.trim() ? `${COR_INI}${out}${COR_FIM}` : out
  }

  const pedacos = (lista: No[], va: string | null): string => {
    let out = ''
    for (const c of lista) {
      switch (c.nodeName) {
        case 'w:t': {
          const t = textoDe(c)
          out += va === 'subscript' ? indice(t, SUB, 'sub') : va === 'superscript' ? indice(t, SUP, 'sup') : escaparMd(t)
          break
        }
        case 'w:tab': out += ' '; break
        case 'w:br': case 'w:cr': out += '\n'; break
        case 'w:sym': { const ch = attr(c, 'w:char'); if (ch) out += String.fromCodePoint(parseInt(ch, 16) > 0xf000 ? parseInt(ch, 16) - 0xf000 : parseInt(ch, 16)); break }
        case 'w:drawing': {
          // imagem embutida; ignora caixas de texto e formas sem imagem
          const blip = descendente(c, 'a:blip')
          if (blip) out += imagem(attr(blip, 'r:embed') ?? attr(blip, 'r:link'))
          break
        }
        case 'w:pict': case 'w:object': {
          const im = descendente(c, 'v:imagedata')
          if (im) out += imagem(attr(im, 'r:id'))
          break
        }
        case 'mc:AlternateContent': { const ch = filho(c, 'mc:Choice') ?? filho(c, 'mc:Fallback'); if (ch) out += pedacos(filhos(ch), va); break }
        default: break
      }
    }
    return out
  }

  const blocos: BlocoDocx[] = []
  const paragrafo = (p: No) => {
    const t = inline(p).replace(/[ \u00a0]+/g, ' ').replace(/ *\n */g, '\n').trim()
    if (t) blocos.push({ tipo: 'p', texto: prefixoLista(p) + t })
  }
  const tabela = (t: No) => {
    const linhas = filhos(t).filter((x) => x.nodeName === 'w:tr').map((tr) =>
      filhos(tr).filter((x) => x.nodeName === 'w:tc').map((tc) =>
        filhos(tc).filter((x) => x.nodeName === 'w:p').map((p) => inline(p).trim()).filter(Boolean).join('<br>').replace(/\|/g, '\\|').replace(/\n/g, '<br>')))
    if (!linhas.length) return
    // Tabela de uma célula só (moldura/caixa): vira parágrafos normais
    if (linhas.every((l) => l.length <= 1)) {
      for (const tr of filhos(t).filter((x) => x.nodeName === 'w:tr'))
        for (const tc of filhos(tr).filter((x) => x.nodeName === 'w:tc'))
          for (const x of filhos(tc)) if (x.nodeName === 'w:p') paragrafo(x); else if (x.nodeName === 'w:tbl') tabela(x)
      return
    }
    const cols = Math.max(...linhas.map((l) => l.length))
    const md = linhas.map((l) => `| ${[...l, ...Array(cols - l.length).fill('')].join(' | ')} |`)
    md.splice(1, 0, `|${' --- |'.repeat(cols)}`)
    blocos.push({ tipo: 'tabela', texto: md.join('\n') })
  }
  const percorrer = (n: No) => {
    for (const c of filhos(n)) {
      if (c.nodeName === 'w:p') paragrafo(c)
      else if (c.nodeName === 'w:tbl') tabela(c)
      else if (c.nodeName === 'w:sdt' || c.nodeName === 'w:sdtContent' || c.nodeName === 'w:customXml') percorrer(c)
    }
  }
  percorrer(body)
  await Promise.all(pendentes)
  return { blocos, imagens }
}
