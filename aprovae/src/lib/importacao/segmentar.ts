/**
 * Segmentação de cadernos de prova em questões (texto vindo do pdf.js).
 * Módulo sem dependências: roda no navegador (tela de importação) e no Node
 * (scripts de verificação). Só usa sintaxe TypeScript "apagável".
 *
 * O resultado é sempre um RASCUNHO: precisa de revisão humana.
 */

export interface PaginaTexto { pagina: number; texto: string }

export type Letra = 'A' | 'B' | 'C' | 'D' | 'E'
export type DisciplinaSugerida = 'quimica' | 'fisica' | 'biologia' | 'matematica' | 'indefinida'

export interface QuestaoExtraida {
  numero: number
  paginas: number[]
  contexto: string
  enunciado: string
  alternativas: Record<Letra, string>
  alternativasCompletas: boolean
  gabarito: Letra | null
  resolucaoOriginal: string
  disciplina: DisciplinaSugerida
  pontuacao: Record<string, number>
}

const LETRAS: Letra[] = ['A', 'B', 'C', 'D', 'E']

// ---------------------------------------------------------------- limpeza

const RUIDO: RegExp[] = [
  /^Disponibilizado por /i,
  /^Copyright ©/i,
  /^ENEM\s*[–-]\s*VOL/i,
  /^CNAT\s*[–-]\s*PROVA/i,
  /^MAT\s*[–-]\s*PROVA/i,
  /B E R N O U L L I/,
  /^Exame Nacional do Ensino Médio$/i,
  /^CIÊNCIAS DA NATUREZA E SUAS TECNOLOGIAS(\s*\d)?$/i,
  /^MATEMÁTICA E SUAS TECNOLOGIAS(\s*\d)?$/i,
  /^Questões de \d+ a \d+$/i,
  /DIA CADERNO/i,
  /^(\d{4})\1$/, // "20252025"
  /^[A-Z0-9Ø]{4}$/, // códigos de controle "WOP7", "GG9Ø"
  /^o\s*$/,
  /^\d{1,3}$/, // número de página isolado (só no início/fim da página, ver abaixo)
]

function limparPagina(texto: string): string[] {
  const linhas = texto.split('\n').map((l) => l.replace(/\s+$/g, ''))
  // número de página só é ruído na 1ª/última linha
  return linhas.filter((l, i) => {
    const t = l.trim()
    if (!t) return false
    if (/^\d{1,3}$/.test(t)) return !(i <= 1 || i >= linhas.length - 2)
    return !RUIDO.slice(0, -1).some((r) => r.test(t))
  })
}

const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' }
const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '–': '⁻', '−': '⁻' }

const ehSobrescrito = (t: string) => /^([0-9]{0,2}[+\-–−]|[+\-–−][0-9]{1,2})$/.test(t)
const ehSubscrito = (t: string) => /^[0-9]{1,2}$/.test(t)
const FINAL_FORMULA = /[A-Za-z)\]0-9]$/

/**
 * Reanexa índices e cargas que o PDF solta em linhas próprias:
 * "Na" / "+" → "Na⁺";  "Ca(OH)" / "2" → "Ca(OH)₂";  "10" / "–6" → "10⁻⁶".
 */
function reanexarIndices(linhas: string[]): string[] {
  const out: string[] = []
  for (const bruta of linhas) {
    const t = bruta.trim()
    const ant = out.length ? out[out.length - 1] : ''
    if (ant && FINAL_FORMULA.test(ant.trimEnd())) {
      if (ehSobrescrito(t)) { out[out.length - 1] = ant.trimEnd() + [...t].map((c) => SUP[c] ?? c).join(''); continue }
      if (ehSubscrito(t)) { out[out.length - 1] = ant.trimEnd() + [...t].map((c) => SUB[c] ?? c).join(''); continue }
    }
    // linha que começa com índice colado ao resto: "+ das amostras"
    const m = /^([+\-–−]|[0-9]?[+\-–−])\s+(\S.*)$/.exec(t)
    if (ant && FINAL_FORMULA.test(ant.trimEnd()) && m && /[A-Z][a-z]?$|\)$/.test(ant.trimEnd())) {
      out[out.length - 1] = ant.trimEnd() + [...m[1]].map((c) => SUP[c] ?? c).join('')
      out.push(m[2])
      continue
    }
    out.push(t)
  }
  return out
}

const ENCLITICO = /^(se|lo|la|los|las|lhe|lhes|me|te|nos|vos|o|a|os|as)\b/

/** Une linhas em parágrafos; quebra de parágrafo quando a linha termina frase e é bem mais curta que as demais. */
function paragrafos(linhas: string[]): string {
  if (!linhas.length) return ''
  const larg = Math.max(...linhas.map((l) => l.length))
  let texto = ''
  linhas.forEach((l, i) => {
    if (i === 0) { texto = l; return }
    const ant = linhas[i - 1]
    const fimParagrafo = /[.:?!\]>]$/.test(ant) && ant.length < larg * 0.72
    if (fimParagrafo) texto += '\n\n' + l
    else if (/[a-zà-ú]-$/.test(ant) && /^[a-zà-ú]/.test(l) && !ENCLITICO.test(l)) texto = texto.slice(0, -1) + l
    else texto += (texto.endsWith('-') ? '' : ' ') + l
  })
  return texto.replace(/[ \t]{2,}/g, ' ').trim()
}

// ---------------------------------------------------------------- disciplina

const TERMOS: Record<Exclude<DisciplinaSugerida, 'indefinida' | 'matematica'>, RegExp[]> = {
  quimica: [
    /\bmol\b|mol\/L|g\/mol|massa molar/i, /\breaç(ão|ões)\b/i, /ácid[oa]s?\b|\bbases?\b|\bpH\b|\bpOH\b/,
    /soluç(ão|ões)|soluto|solvente|concentraç/i, /\bíons?\b|cátion|ânion|isoeletrônic/i, /átomo|atômic|elétron|eletrônic|próton|nêutron/i,
    /ligaç(ão|ões) (iônica|covalente|metálica|de hidrogênio)|intermolecular/i, /oxidaç|reduç(ão) |oxidant|redutor|nox/i,
    /pilha|eletrólise|eletrod|ânodo|cátodo/i, /orgânic|hidrocarbonet|carbono|isômer|polímer|éster|álcool|aldeído|cetona|amina|amida|fenol/i,
    /combust(ão|ível)|entalpia|ΔH|exotérm|endotérm/i, /equilíbrio químico|constante de equilíbrio|Kc|Kp|Le Chatelier/i,
    /catalis|catalisador|cinética/i, /estequiom|rendimento|reagente|produto da reação/i, /molécula|substância|mistura|destilaç|decantaç|filtraç/i,
    /\bsal\b|sais\b|óxido|hidróxido|tabela periódica|eletronegativ|raio atômico/i, /titulaç|precipit|solubilidad|coligativ|osmose|tonoscop|ebuliosc/i,
    /radioativ|meia-vida|decaimento/i, /\b[A-Z][a-z]?[₀-₉⁺⁻]/,
  ],
  fisica: [
    /velocidade|aceleraç|força|newton|\bN\b/i, /energia cinética|energia potencial|trabalho mecânico|potência/i,
    /corrente elétrica|tensão elétrica|resist(or|ência elétrica)|circuito|ohm|volt|ampère|watt/i, /\bonda|frequência|comprimento de onda|hertz|\bHz\b|som\b|acústic/i,
    /lente|espelho|refraç|reflex(ão)|óptic/i, /campo magnético|ímã|indução|eletromagn/i, /movimento|trajetória|queda livre|gravidade|m\/s/i,
    /dilataç|calor específico|calorimetr|termodinâmic|máquina térmica/i, /empuxo|hidrostátic|densidade|pressão/i,
  ],
  biologia: [
    /célula|celular|membrana plasmática|organela|mitocôndri|ribossom/i, /\bDNA\b|\bRNA\b|gene|genétic|cromossom|alelo|hereditári/i,
    /espécie|organismo|seres vivos|evoluç|seleção natural/i, /ecossistema|cadeia alimentar|trófic|bioma|população|comunidade/i,
    /vírus|bactéria|fungo|protozoár|parasit|vacina|imun|anticorpo/i, /fotossíntese|respiração celular|clorofil/i,
    /hormôn|sangue|tecido|órgão|sistema (nervoso|digestório|circulatório)|fisiolog/i, /enzima|proteína|metabolism/i, /planta|vegetal|animal|botânic/i,
  ],
}

function classificar(texto: string): { disciplina: DisciplinaSugerida; pontuacao: Record<string, number> } {
  const pontuacao: Record<string, number> = {}
  for (const [d, regras] of Object.entries(TERMOS)) {
    pontuacao[d] = regras.reduce((s, r) => s + (r.test(texto) ? 1 : 0), 0)
  }
  const ordem = Object.entries(pontuacao).sort((a, b) => b[1] - a[1])
  const [melhor, segundo] = ordem
  const disciplina = melhor[1] >= 2 && melhor[1] > segundo[1] ? (melhor[0] as DisciplinaSugerida) : 'indefinida'
  return { disciplina, pontuacao }
}

// ---------------------------------------------------------------- segmentação

const INICIO_QUESTAO = /^(?:[A-Z0-9Ø]{4}\s+)?QUESTÃO\s+(\d{1,3})$/i // pode vir colado a um código "SXU3 QUESTÃO 112"
const ALTERNATIVA = /^([A-E])(?:\1|\.|\))\s*(.*)$/ // "A. texto" | "AA texto" | "A) texto"
const GABARITO = /^Alternativa\s+([A-E])\b/i
const RESOLUCAO = /^Resolução:\s*(.*)$/i
const CREDITO = /(Disponível em:|Acesso em:|\[Fragmento|\[Adaptado|Adaptado\.|^[A-ZÀ-Ú]{2,}(, [A-Z]\.)+)/

interface Bloco { numero: number; paginas: Set<number>; linhas: string[] }

export function segmentar(paginas: PaginaTexto[], faixa: [number, number] = [91, 135]): QuestaoExtraida[] {
  const blocos: Bloco[] = []
  let atual: Bloco | null = null
  for (const p of paginas) {
    for (const l of limparPagina(p.texto)) {
      const m = INICIO_QUESTAO.exec(l.trim())
      if (m) {
        atual = { numero: Number(m[1]), paginas: new Set([p.pagina]), linhas: [] }
        blocos.push(atual)
        continue
      }
      if (atual) { atual.linhas.push(l); atual.paginas.add(p.pagina) }
    }
  }

  // a mesma questão pode aparecer duas vezes (ex.: caderno + gabarito juntos): fica a mais completa
  const porNumero = new Map<number, QuestaoExtraida>()
  for (const b of blocos) {
    if (b.numero < faixa[0] || b.numero > faixa[1]) continue
    const q = analisarBloco(b)
    const anterior = porNumero.get(b.numero)
    if (!anterior || pontosCompletude(q) > pontosCompletude(anterior)) porNumero.set(b.numero, q)
  }
  return [...porNumero.values()].sort((a, b) => a.numero - b.numero)
}

const pontosCompletude = (q: QuestaoExtraida) =>
  (q.alternativasCompletas ? 4 : 0) + (q.gabarito ? 2 : 0) + (q.resolucaoOriginal ? 1 : 0)

function analisarBloco(b: Bloco): QuestaoExtraida {
  const linhas = reanexarIndices(b.linhas)
  const alternativas = { A: '', B: '', C: '', D: '', E: '' } as Record<Letra, string>
  const antes: string[] = []
  const resol: string[] = []
  let gabarito: Letra | null = null
  let estado: 'antes' | Letra | 'depois' | 'resolucao' = 'antes'
  let proxima = 0

  for (const l of linhas) {
    if (estado === 'resolucao') { resol.push(l); continue }
    const g = GABARITO.exec(l)
    if (g) { gabarito = g[1] as Letra; estado = 'depois'; continue }
    const r = RESOLUCAO.exec(l)
    if (r) { estado = 'resolucao'; if (r[1]) resol.push(r[1]); continue }
    const a = ALTERNATIVA.exec(l)
    if (a && proxima < 5 && a[1] === LETRAS[proxima]) {
      estado = LETRAS[proxima]
      alternativas[estado] = a[2]
      proxima++
      continue
    }
    if (estado === 'antes') antes.push(l)
    else if (estado !== 'depois') alternativas[estado] = (alternativas[estado] + ' ' + l).trim()
  }

  // contexto = até a última linha de crédito da fonte; enunciado = o restante
  let corte = -1
  antes.forEach((l, i) => { if (CREDITO.test(l)) corte = i })
  const contexto = corte >= 0 ? paragrafos(antes.slice(0, corte + 1)) : ''
  const enunciado = paragrafos(corte >= 0 ? antes.slice(corte + 1) : antes)
  for (const k of LETRAS) alternativas[k] = alternativas[k].replace(/\s+/g, ' ').trim()

  const textoTodo = [contexto, enunciado, ...LETRAS.map((k) => alternativas[k]), resol.join(' ')].join(' ')
  const { disciplina, pontuacao } = classificar(textoTodo)

  return {
    numero: b.numero,
    paginas: [...b.paginas].sort((x, y) => x - y),
    contexto,
    enunciado,
    alternativas,
    alternativasCompletas: proxima === 5 && LETRAS.every((k) => alternativas[k].length > 0),
    gabarito,
    resolucaoOriginal: paragrafos(resol),
    disciplina,
    pontuacao,
  }
}
