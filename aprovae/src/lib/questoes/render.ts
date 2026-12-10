import { Marked } from 'marked'
import DOMPurify from 'dompurify'
import katex from 'katex'
import 'katex/dist/contrib/mhchem.mjs'
import 'katex/dist/katex.min.css'

/**
 * Formato de texto das questões (enunciado, alternativas, resolução):
 *  - Markdown: **negrito**, *itálico*, listas, tabelas, parágrafos.
 *  - Fórmulas: $...$ (na linha) e $$...$$ (bloco), em LaTeX/KaTeX.
 *  - Química: \ce{...} dentro das fórmulas, ex.: $\ce{2H2 + O2 -> 2H2O}$.
 *  - Imagem da questão: ![texto alternativo](img:1)  (número = ordem da imagem).
 */

export interface ImagemResolvida { ordem: number; url: string; alt: string; legenda?: string }

const formula = (tex: string, bloco: boolean) => {
  try {
    return katex.renderToString(tex, { displayMode: bloco, throwOnError: false, output: 'htmlAndMathml', strict: false })
  } catch {
    return `<code>${tex}</code>`
  }
}

function criarMarked(imagens: ImagemResolvida[]) {
  const m = new Marked({ gfm: true, breaks: false })
  m.use({
    extensions: [
      {
        name: 'formulaBloco',
        level: 'block',
        start: (src: string) => src.indexOf('$$'),
        tokenizer(src: string) {
          const r = /^\$\$([\s\S]+?)\$\$/.exec(src)
          if (r) return { type: 'formulaBloco', raw: r[0], tex: r[1].trim() }
        },
        renderer: (t) => `<div class="formula-bloco">${formula((t as unknown as { tex: string }).tex, true)}</div>`,
      },
      {
        name: 'formula',
        level: 'inline',
        start: (src: string) => src.indexOf('$'),
        tokenizer(src: string) {
          const r = /^\$(?!\$)((?:\\\$|[^$])+?)\$/.exec(src)
          if (r) return { type: 'formula', raw: r[0], tex: r[1] }
        },
        renderer: (t) => formula((t as unknown as { tex: string }).tex, false),
      },
    ],
    renderer: {
      image({ href, text }) {
        const n = /^img:(\d+)$/.exec(href ?? '')
        if (!n) return ''
        const img = imagens.find((i) => i.ordem === Number(n[1]))
        if (!img) return `<span class="img-faltando">[imagem ${n[1]} não encontrada]</span>`
        const alt = (text || img.alt).replace(/"/g, '&quot;')
        const leg = img.legenda ? `<figcaption>${img.legenda}</figcaption>` : ''
        return `<figure class="img-questao"><img src="${img.url}" alt="${alt}" loading="lazy" />${leg}</figure>`
      },
    },
  })
  return m
}

/** Converte o texto da questão em HTML seguro. */
export function renderizar(texto: string, imagens: ImagemResolvida[] = [], inline = false): string {
  if (!texto?.trim()) return ''
  const m = criarMarked(imagens)
  const html = inline ? (m.parseInline(texto) as string) : (m.parse(texto) as string)
  return DOMPurify.sanitize(html, {
    ADD_TAGS: ['math', 'semantics', 'mrow', 'mi', 'mo', 'mn', 'msup', 'msub', 'msubsup', 'mfrac', 'mtext', 'annotation', 'mspace', 'mover', 'munder', 'msqrt', 'mtable', 'mtr', 'mtd', 'mpadded', 'mstyle'],
    ADD_ATTR: ['encoding', 'aria-hidden', 'loading'],
  })
}
