// Extrai o texto de cada página de um PDF (uso interno da importação).
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import fs from 'node:fs'
const [, , arquivo, saida] = process.argv
const doc = await getDocument({ data: new Uint8Array(fs.readFileSync(arquivo)), useSystemFonts: true }).promise
const paginas = []
for (let p = 1; p <= doc.numPages; p++) {
  const pg = await doc.getPage(p)
  const tc = await pg.getTextContent()
  let linhas = [], atual = '', ultimoY = null
  for (const it of tc.items) {
    const y = Math.round(it.transform[5])
    if (ultimoY !== null && Math.abs(y - ultimoY) > 2) { linhas.push(atual); atual = '' }
    atual += it.str; ultimoY = y
    if (it.hasEOL) { linhas.push(atual); atual = ''; ultimoY = null }
  }
  if (atual) linhas.push(atual)
  paginas.push({ pagina: p, texto: linhas.filter(Boolean).join('\n') })
}
fs.writeFileSync(saida, JSON.stringify(paginas, null, 1))
console.log(arquivo.split('/').pop(), '→', doc.numPages, 'páginas')
