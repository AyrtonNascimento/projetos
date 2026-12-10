// Separa as questões de uma lista em Word já lida por lerDocx().
// Funções puras (testadas em scripts/importacao/verificar-docx.ts com os arquivos reais).
import type { BlocoDocx } from './docx'

const COR_INI = '\u0001'
const COR_FIM = '\u0002'
const RE_IMG = /\u0003(\d+)\u0004/g
type Letra = 'A' | 'B' | 'C' | 'D' | 'E'
const LETRAS: Letra[] = ['A', 'B', 'C', 'D', 'E']

export type TipoQuestaoDocx = 'objetiva' | 'imagem' | 'discursiva' | 'somatoria' | 'incompleta'

export interface QuestaoDocx {
  numero: number
  fonteBruta: string | null
  fonte: string | null
  ano: number | null
  enem: boolean
  adaptada: boolean
  contexto: string
  enunciado: string
  alternativas: string[] | null
  /** Imagens (índices do documento) na ordem em que aparecem na questão. */
  imagens: number[]
  gabarito: Letra | null
  gabaritoOrigem: 'explicito' | 'cor' | null
  rotuloConteudo: string | null
  tipo: TipoQuestaoDocx
  avisos: string[]
  /** Texto normalizado (sem acentos/pontuação) para detectar repetidas. */
  normalizado: string
}

export interface ResultadoDocx { questoes: QuestaoDocx[]; serieArquivo: number | null }

// "1ª Questão:", "12a Questão", "Questão 3", "QUESTÃO 03 -"
const RE_QUESTAO = /^\s*(?:(\d{1,3})\s*(?:ª|º|°|a|o)?\s*[.\-–—)]?\s*QUEST[ÃA]O\b(?:\s*\d{1,3})?|QUEST[ÃA]O\s*(\d{1,3}))\s*[:.\-–—)]?\s*/i
// "1. (UFPE) ...", "12) Texto" — só usado quando o arquivo não tem "Questão"
const RE_NUMERADA = /^\s*(\d{1,3})\s*[.)\-–]\s+(?=\(|[A-ZÀ-Ý"“])/
const RE_CONTEUDO = /^CONTE[ÚU]DO\s*:\s*(.+)$/i
const RE_GABARITO = /^(?:gabarito|resposta|alternativa correta)\s*:?\s*(?:letra\s*)?\(?([A-Ea-e])?\)?\s*[.;]?\s*$/i
const RE_ALT = /^\s*\(?([A-Ea-e])\s*[).\-–]\s*/
const RE_DISCURSIVA = /\b(calcule|determine|explique|justifique|escreva|indique|represente|d[eê] o nome|qual (?:é|e) o valor|apresente|demonstre)\b/i

const LISTA_LETRA = '\u0005'
const LISTA_NUMERO = '\u0006'
const semMarcas = (t: string) => t.replace(/[\u0001\u0002\u0005\u0006]/g, '')
export const imagensDe = (t: string) => [...t.matchAll(RE_IMG)].map((m) => Number(m[1]))
const temTexto = (t: string) => semMarcas(t).replace(RE_IMG, '').replace(/[\s\\]/g, '').length > 0

export function normalizar(t: string): string {
  return semMarcas(t).replace(RE_IMG, ' ').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

/** Divide "a) xxx b) yyy c) zzz" (alternativas na mesma linha) em pedaços. */
export function dividirAlternativasEmLinha(t: string): string[] {
  const marcas: number[] = []
  const re = /(^|[\s.;:,!?\u0001\u0002\u0004])\(?([a-eA-E])\s*\)\s*/g
  let esperado = 0
  for (const m of t.matchAll(re)) {
    const letra = m[2].toUpperCase().charCodeAt(0) - 65
    if (letra === esperado) { marcas.push(m.index! + m[1].length); esperado++ }
    else if (letra === 0 && esperado > 0 && marcas.length < 2) { marcas.length = 0; marcas.push(m.index! + m[1].length); esperado = 1 }
    if (esperado === 5) break
  }
  if (marcas.length < 2) return [t]
  const partes: string[] = []
  if (marcas[0] > 0) partes.push(t.slice(0, marcas[0]).trim())
  marcas.forEach((ini, i) => partes.push(t.slice(ini, marcas[i + 1] ?? t.length).trim()))
  return partes.filter(Boolean)
}

/** Fonte entre parênteses no começo: "(UNICISAL)", "(Enem 2017)", "(G1 - cftmg 2012)". */
const PALAVRAS_COMUNS = /^(em|no|na|nos|nas|o|a|os|as|de|do|da|para|segundo|desde|at[ée]|entre|durante|um|uma|ap[óo]s|at[ée]|considere|observe|leia|sabendo|dados?|qual|quais|assinale)$/i
export function extrairFonte(t: string): { fonteBruta: string | null; resto: string } {
  const limpo = semMarcas(t)
  let m = /^\s*\(([^()]{2,70})\)\s*[-–:.]?\s*/.exec(limpo)
  if (!m) {
    // sem parênteses: "Unesp 2020 Texto…", "Famerp-SP 2022 …", "G1 - cftmg 2012 …", "UFLA-MG Texto…"
    const s = /^\s*([A-Z][\w\u00C0-\u00FF.\/&]*(?:-[A-Z]{2,})?(?:\s+[A-Z][\w\u00C0-\u00FF.\/&]*(?:-[A-Z]{2,})?){0,2}(?:\s*-\s*[a-z][\w]*)?)\s+((?:19[89]|20[0-3])\d)\b\s*[-–:.]?\s*/.exec(limpo)
      ?? /^\s*([A-Z]{2,}[A-Za-z]*-[A-Z]{2})\s+(?=[A-ZÀ-Ý])/.exec(limpo)
    if (s && !PALAVRAS_COMUNS.test(s[1].split(/[\s-]/)[0])) m = Object.assign([s[0], s[2] ? `${s[1]} ${s[2]}` : s[1]], { index: 0, input: limpo, groups: undefined }) as RegExpExecArray
  }
  if (!m) return { fonteBruta: null, resto: t }
  const f = m[1].trim()
  const pareceFonte = /^[A-Z0-9]/.test(f) || /^(enem|uf|g1|puc|unesp|fuvest|unicamp|vunesp|mackenzie|cefet|fatec|ifs?|uern|uece|uel|ufpr|unifesp|uerj|ufrgs|unb|fgv|ita|ime)/i.test(f)
  if (!pareceFonte || f.split(/\s+/).length > 8) return { fonteBruta: null, resto: t }
  // corta o mesmo trecho do texto com as marcas de cor
  let corte = 0, n = 0
  while (n < m[0].length && corte < t.length) { if (t[corte] !== COR_INI && t[corte] !== COR_FIM) n++; corte++ }
  return { fonteBruta: f, resto: t.slice(corte).trimStart() }
}

export function interpretarFonte(f: string | null): { fonte: string | null; ano: number | null; enem: boolean; adaptada: boolean } {
  if (!f) return { fonte: null, ano: null, enem: false, adaptada: false }
  const ano = Number(/\b(19[89]\d|20[0-3]\d)\b/.exec(f)?.[1]) || null
  const enem = /\benem\b/i.test(f) && !/modelo|estilo|tipo|simulad|in[ée]dit/i.test(f)
  const adaptada = /adaptad/i.test(f)
  const fonte = f.replace(/\s*[/–-]\s*adaptad[ao]\s*$/i, '').replace(/\s+/g, ' ').trim()
  return { fonte, ano, enem, adaptada }
}

export function segmentarDocx(blocos: BlocoDocx[]): ResultadoDocx {
  // Série no cabeçalho: "(1º Ano)", "3ª série"
  let serieArquivo: number | null = null
  const temQuestao = blocos.some((b) => RE_QUESTAO.test(semMarcas(b.texto)))
  const temNumerada = !temQuestao && blocos.filter((b) => RE_NUMERADA.test(semMarcas(b.texto))).length >= 3
  let contadorLista = 0
  const inicio = (t: string): { n: number; resto: string } | null => {
    const s = semMarcas(t)
    const s2 = s.replace(RE_IMG, '')
    if (!RE_QUESTAO.test(s) && RE_QUESTAO.test(s2)) {
      const m2 = RE_QUESTAO.exec(s2)!
      // imagem ancorada no meio de "Questão": as imagens do parágrafo vão para o começo do texto
      const imgs = [...s.matchAll(RE_IMG)].map((x) => x[0]).join(' ')
      return { n: Number(m2[1] ?? m2[2]), resto: `${imgs} ${s2.slice(m2[0].length)}`.trim() }
    }
    const m = RE_QUESTAO.exec(s) ?? (!temQuestao ? RE_NUMERADA.exec(s) : null)
    if (!m) {
      if (!temQuestao && !temNumerada && t.startsWith(LISTA_NUMERO)) return { n: ++contadorLista, resto: t.slice(1) }
      return null
    }
    // corta o marcador preservando as marcas de cor do resto
    let corte = 0, n = 0
    while (n < m[0].length && corte < t.length) { if (t[corte] !== COR_INI && t[corte] !== COR_FIM) n++; corte++ }
    return { n: Number(m[1] ?? m[2]), resto: t.slice(corte) }
  }

  const brutas: { numero: number; blocos: BlocoDocx[]; rotulo: string | null; gabarito: Letra | null }[] = []
  let atual: (typeof brutas)[number] | null = null
  let rotuloPendente: string | null = null

  let esperandoRotulo = false
  for (const b0 of blocos) {
    let b = b0
    if (esperandoRotulo) {
      esperandoRotulo = false
      const r = semMarcas(b.texto).trim()
      if (r.length <= 60 && !RE_QUESTAO.test(r)) { rotuloPendente = r; continue }
    }
    // "…texto Gabarito: D" e "…texto CONTEÚDO:" no fim do parágrafo
    const fimGab = /\s*Gabarito\s*:\s*([A-Ea-e])?\s*\.?\s*$/.exec(semMarcas(b.texto))
    if (fimGab && fimGab.index > 0) {
      if (fimGab[1] && atual) atual.gabarito = fimGab[1].toUpperCase() as Letra
      b = { ...b, texto: semMarcas(b.texto).slice(0, fimGab.index) }
    }
    const fimRot = /\s*CONTE[ÚU]DO\s*:\s*$/i.exec(semMarcas(b.texto))
    if (fimRot) { esperandoRotulo = true; b = { ...b, texto: semMarcas(b.texto).slice(0, fimRot.index) }; if (!b.texto.trim()) continue }
    const s = semMarcas(b.texto).trim()
    if (/^CONTE[ÚU]DO\s*:?\s*$/i.test(s)) { esperandoRotulo = true; continue }
    if (!atual && serieArquivo === null) {
      const sm = /\((\d)\s*[ºª°o]?\s*(?:ano|s[ée]rie)\)/i.exec(s) ?? /\b(\d)\s*[ºª°]\s*(?:ano|s[ée]rie)\b/i.exec(s)
      if (sm && +sm[1] >= 1 && +sm[1] <= 3) serieArquivo = +sm[1]
    }
    const rc = RE_CONTEUDO.exec(s)
    if (rc) { rotuloPendente = rc[1].trim(); continue }
    const rg = RE_GABARITO.exec(s)
    if (rg && atual) { if (rg[1]) atual.gabarito = rg[1].toUpperCase() as Letra; continue }
    const ini = b.tipo === 'p' ? inicio(b.texto) : null
    if (ini) {
      atual = { numero: ini.n, blocos: [], rotulo: rotuloPendente, gabarito: null }
      rotuloPendente = null
      brutas.push(atual)
      if (ini.resto.trim()) atual.blocos.push({ tipo: 'p', texto: ini.resto.trim() })
      continue
    }
    if (atual) atual.blocos.push(b)
  }

  return { questoes: brutas.map((q) => montar(q)), serieArquivo }
}

function montar(q: { numero: number; blocos: BlocoDocx[]; rotulo: string | null; gabarito: Letra | null }): QuestaoDocx {
  const avisos: string[] = []
  // 1) fonte
  let blocos = [...q.blocos]
  let fonteBruta: string | null = null
  if (blocos[0]?.tipo === 'p') {
    const f = extrairFonte(blocos[0].texto)
    fonteBruta = f.fonteBruta
    blocos[0] = { ...blocos[0], texto: f.resto }
    if (!f.resto.trim()) blocos = blocos.slice(1)
  }

  // 2) parágrafos, com alternativas em linha separadas e quebras de linha como parágrafos
  const pars: string[] = []
  for (const b of blocos) {
    if (b.tipo === 'tabela') { pars.push(b.texto); continue }
    for (const linha of b.texto.split('\n')) for (const p of dividirAlternativasEmLinha(linha.trim())) if (p) pars.push(p)
  }

  // 3) alternativas: a última sequência A..E
  let iA = -1
  for (let i = pars.length - 1; i >= 0; i--) {
    const m = RE_ALT.exec(semMarcas(pars[i]))
    if (m && m[1].toUpperCase() === 'A') {
      const letras = pars.slice(i).map((p) => RE_ALT.exec(semMarcas(p))?.[1].toUpperCase()).filter(Boolean)
      if (letras.includes('B')) { iA = i; break }
    }
  }
  // Sem "a)" no texto: alternativas em lista automática do Word (último grupo de itens com letra)
  if (iA < 0) {
    let fimGrupo = -1
    for (let i = pars.length - 1; i >= 0; i--) if (pars[i].startsWith(LISTA_LETRA)) { fimGrupo = i; break }
    if (fimGrupo >= 0) {
      let ini = fimGrupo
      while (ini > 0 && pars[ini - 1].startsWith(LISTA_LETRA)) ini--
      const n = fimGrupo - ini + 1
      if (n >= 4 && n <= 5) {
        pars.splice(ini, n, ...pars.slice(ini, fimGrupo + 1).map((p, k) => `${'abcde'[k]}) ${p.slice(1)}`))
        iA = ini
      }
    }
  }
  let alternativas: string[] | null = null
  let marcadas: boolean[] = []
  let sobra: string[] = []
  const corpo = iA >= 0 ? pars.slice(0, iA) : pars
  if (iA >= 0) {
    const alts: string[] = []
    let esperado = 0
    for (const p of pars.slice(iA)) {
      const m = RE_ALT.exec(semMarcas(p))
      const letra = m ? m[1].toUpperCase().charCodeAt(0) - 65 : -1
      if (m && letra === esperado) {
        // remove o "a)" preservando a marca de cor
        let corte = 0, n = 0
        while (n < m[0].length && corte < p.length) { if (p[corte] !== COR_INI && p[corte] !== COR_FIM) n++; corte++ }
        const abriuCor = p.slice(0, corte).includes(COR_INI) && !p.slice(0, corte).includes(COR_FIM)
        alts.push((abriuCor ? COR_INI : '') + p.slice(corte).trim())
        esperado++
      } else if (alts.length && esperado <= 5 && (esperado < 5 || !temTexto(p) || semMarcas(p).length < 60) && sobra.length === 0) {
        alts[alts.length - 1] += (temTexto(p) ? ' ' : '\n\n') + p
      } else sobra.push(p)
    }
    // Itens a) … j) de questão discursiva não são alternativas
    const passaDoE = alts.length >= 4 && /(^|\s)[f-j]\)\s/i.test(semMarcas(alts[alts.length - 1]))
    if (passaDoE) {
      sobra = pars.slice(iA)
    } else if (alts.length === 5 || alts.length === 4) {
      marcadas = alts.map((a) => a.includes(COR_INI))
      alternativas = alts.map((a) => semMarcas(a).trim())
      if (alts.length === 4) { alternativas.push(''); marcadas.push(false); avisos.push('Só 4 alternativas na lista original: escreva a alternativa E') }
    } else {
      avisos.push(`Só ${alts.length} alternativa(s) encontrada(s)`)
      sobra = pars.slice(iA)
    }
  }

  // 4) contexto e enunciado: o último parágrafo antes das alternativas costuma ser o comando
  if (alternativas) alternativas = alternativas.map(protegerInicio)
  const corpoLimpo = corpo.map((p) => protegerInicio(semMarcas(p).trim())).filter(Boolean)
  const enunciado = corpoLimpo.length ? corpoLimpo[corpoLimpo.length - 1] : ''
  const contexto = corpoLimpo.slice(0, -1).join('\n\n')
  const textoTodo = [contexto, enunciado, ...(alternativas ?? []), ...sobra.map(semMarcas)].join('\n')
  const imagens = imagensDe(textoTodo)

  // 5) tipo
  let tipo: TipoQuestaoDocx
  const textoSemImg = textoTodo.replace(RE_IMG, '')
  if (alternativas) tipo = 'objetiva'
  else if (!temTexto(textoSemImg) && imagens.length) tipo = 'imagem'
  else if (/\bsoma\s*[:(=]|assinale o que for correto|alternativa\(s\) correta\(s\)|^\s*0[1248]\s/im.test(textoSemImg)) tipo = 'somatoria'
  else if (RE_DISCURSIVA.test(textoSemImg) || /(^|\s)[f-j]\)\s/im.test(textoSemImg) || /^\s*[a-e]\)\s*(calcule|determine|explique|qual|quais|escreva|indique)/im.test(textoSemImg)) tipo = 'discursiva'
  else tipo = 'incompleta'
  if (tipo === 'imagem') avisos.push('Questão em imagem: transcreva o texto e as alternativas')
  if (sobra.length && alternativas) avisos.push('Há texto depois da alternativa E (conferir)')

  // 6) gabarito: explícito ("Gabarito: B") ou a única alternativa marcada em cor
  let gabarito = q.gabarito
  let gabaritoOrigem: QuestaoDocx['gabaritoOrigem'] = gabarito ? 'explicito' : null
  if (!gabarito && alternativas && marcadas.filter(Boolean).length === 1) {
    gabarito = LETRAS[marcadas.indexOf(true)]
    gabaritoOrigem = 'cor'
    avisos.push(`Gabarito ${gabarito} sugerido pela cor da alternativa (confirmar)`)
  }

  const fi = interpretarFonte(fonteBruta)
  if (fi.enem && !fi.ano) avisos.push('Questão do ENEM sem ano: informe o ano')
  return {
    numero: q.numero, fonteBruta, ...fi, contexto, enunciado: enunciado || (contexto ? '' : ''), alternativas, imagens,
    gabarito, gabaritoOrigem, rotuloConteudo: q.rotulo, tipo, avisos,
    normalizado: normalizar([contexto, enunciado, ...(alternativas ?? [])].join(' ')),
  }
}

/** "+ 1090 kJ" ou "- 14" no começo da linha não podem virar lista/título no Markdown. */
export function protegerInicio(t: string): string {
  return t.replace(/^([ \t]*)([+\-*>]|#{1,6})(?=[ \t])/gm, '$1\\$2')
}

// ---------------------------------------------------------------------------
// Sugestões de classificação (o administrador confirma tudo na revisão)
// ---------------------------------------------------------------------------
const sem = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** [expressão no rótulo/nome do arquivo, nome do conteúdo cadastrado] — a primeira que casar vence. */
const MAPA_CONTEUDOS: [RegExp, string][] = [
  [/\bph\b|poh/, 'pH e pOH'],
  [/equilibrio[s]? ionic/, 'Equilíbrio iônico'],
  [/equilibrio/, 'Equilíbrio químico'],
  [/eletrolise/, 'Eletrólise'],
  [/pilha|bateria/, 'Pilhas e baterias'],
  [/eletroquim|oxirredu|nox/, 'Eletroquímica'],
  [/termoquim|entalpia|hess/, 'Termoquímica'],
  [/cinetica|velocidade de reac/, 'Cinética química'],
  [/coligativ/, 'Propriedades coligativas'],
  [/mistura[s]? de soluc/, 'Mistura de soluções'],
  [/diluic/, 'Diluição'],
  [/molaridade|concentracao molar|mol\/l/, 'Molaridade'],
  [/concentrac/, 'Concentração comum'],
  [/soluc|dispers|coloid|solubilidade/, 'Soluções'],
  [/estequiometr/, 'Estequiometria'],
  [/leis? ponderai|lavoisier|proust/, 'Leis ponderais'],
  [/balanceament/, 'Balanceamento'],
  [/\bmol\b|massa molar/, 'Mol e massa molar'],
  [/isomeria (geometrica|optica|espacial)|isomeria cis|quiral/, 'Isomeria espacial'],
  [/isomeria/, 'Isomeria plana'],
  [/reac(ao|oes) (de )?(substituic|adic|eliminac|organic)|reacoes organicas/, 'Reações orgânicas'],
  [/polimer|plastic/, 'Polímeros'],
  [/petroleo|combustive/, 'Petróleo e combustíveis'],
  [/nomenclatura/, 'Nomenclatura'],
  [/cadeia|classificacao carbonica|carbono/, 'Cadeias carbônicas'],
  [/funcoes (oxigenadas|nitrogenadas|organicas)|funcao organica|hidrocarbonet|organica/, 'Funções orgânicas'],
  [/bioquim/, 'Bioquímica'],
  [/funcoes inorganicas|acidos? e bases?|sais|oxidos/, 'Funções inorgânicas'],
  [/intermolecular/, 'Forças intermoleculares'],
  [/polaridade/, 'Polaridade'],
  [/geometria molecular/, 'Geometria molecular'],
  [/ligac/, 'Ligações químicas'],
  [/propriedades periodicas|raio atomico|eletronegatividade/, 'Propriedades periódicas'],
  [/tabela periodica/, 'Tabela periódica'],
  [/distribuicao eletronica|linus pauling/, 'Distribuição eletrônica'],
  [/estrutura atomica|isotop|numero atomico/, 'Estrutura atômica'],
  [/modelos? atomic|atomistic/, 'Modelos atômicos'],
  [/separac/, 'Separação de misturas'],
  [/substancias|misturas/, 'Substâncias e misturas'],
  [/estados? fisico|mudancas de estado/, 'Estados físicos e mudanças de estado'],
  [/propriedades (gerais|especificas|da materia)|densidade/, 'Propriedades da matéria'],
  [/materia e energia|materia e suas transformac|transformacoes quimicas e fisicas/, 'Matéria e energia'],
  [/meio ambiente|ambiental|biogas|ciclo/, 'Química ambiental'],
  [/industria/, 'Química industrial'],
  [/introducao|ciencia quimica|alquimia|historia da quimica/, 'Introdução à Química'],
  [/reac(ao|oes) quimica/, 'Reações químicas'],
]

export function sugerirConteudo<C extends { id: number; nome: string }>(rotulo: string | null, nomeArquivo: string, conteudos: C[]): C | null {
  const achar = (texto: string) => {
    const t = sem(texto)
    for (const [re, nome] of MAPA_CONTEUDOS) if (re.test(t)) return conteudos.find((c) => sem(c.nome) === sem(nome)) ?? null
    return null
  }
  return (rotulo ? achar(rotulo) : null) ?? achar(nomeArquivo.replace(/\.docx$/i, '').replace(/^(lista|l)\s*[\d.]+\s*[-–]?\s*/i, ''))
}

/** Rótulos de conteúdo que indicam outra disciplina (ex.: listas ENEM com Física misturada). */
export function sugerirDisciplina(rotulo: string | null): 'fisica' | 'biologia' | null {
  if (!rotulo) return null
  const t = sem(rotulo)
  if (/ondas|eletromagnet|optica|cinematica|dinamica|eletricidade|circuito|magnetismo|^calor$|termologia|gravita|mecanica|unidades de medida/.test(t)) return 'fisica'
  if (/genetica|celula|ecologia|evoluc|fisiologia|botanica|zoologia/.test(t)) return 'biologia'
  return null
}
