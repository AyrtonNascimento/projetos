import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { PaginaTexto } from './segmentar'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export type DocPdf = pdfjs.PDFDocumentProxy

export async function abrirPdf(arquivo: File): Promise<DocPdf> {
  return pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) }).promise
}

/** Texto de cada página, reconstruindo linhas pela posição vertical dos trechos. */
export async function textoDasPaginas(doc: DocPdf): Promise<PaginaTexto[]> {
  const paginas: PaginaTexto[] = []
  for (let p = 1; p <= doc.numPages; p++) {
    const pg = await doc.getPage(p)
    const tc = await pg.getTextContent()
    const linhas: string[] = []
    let atual = ''
    let ultimoY: number | null = null
    for (const it of tc.items) {
      if (!('str' in it)) continue
      const y = Math.round(it.transform[5])
      if (ultimoY !== null && Math.abs(y - ultimoY) > 2) { linhas.push(atual); atual = '' }
      atual += it.str
      ultimoY = y
      if (it.hasEOL) { linhas.push(atual); atual = ''; ultimoY = null }
    }
    if (atual) linhas.push(atual)
    paginas.push({ pagina: p, texto: linhas.filter(Boolean).join('\n') })
  }
  return paginas
}

/** Renderiza uma página como PNG (escala 2 = boa leitura e recortes nítidos). */
export async function paginaComoPng(doc: DocPdf, numero: number, escala = 2): Promise<Blob> {
  const pg = await doc.getPage(numero)
  const vp = pg.getViewport({ scale: escala })
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(vp.width)
  canvas.height = Math.ceil(vp.height)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  await pg.render({ canvasContext: ctx, viewport: vp, canvas }).promise
  return new Promise((ok, falha) => canvas.toBlob((b) => (b ? ok(b) : falha(new Error('Falha ao gerar imagem'))), 'image/png'))
}
