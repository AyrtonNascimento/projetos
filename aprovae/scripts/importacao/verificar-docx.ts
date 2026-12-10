// Lê as listas .docx da pasta quimicapdf e mostra como as questões foram separadas.
// Uso: node scripts/importacao/verificar-docx.ts [arquivo.docx] [--detalhe N]
import fs from 'node:fs'
import { lerDocx } from '../../src/lib/importacao/docx.ts'
import { segmentarDocx } from '../../src/lib/importacao/segmentarDocx.ts'

const args = process.argv.slice(2)
const iDet = args.indexOf('--detalhe')
const detalhe = iDet >= 0 ? Number(args[iDet + 1]) : 0
const alvo = args.find((a) => a.endsWith('.docx'))
const arquivos = alvo ? [alvo] : fs.readdirSync('quimicapdf').filter((f) => f.endsWith('.docx')).map((f) => `quimicapdf/${f}`)

const tot = { q: 0, objetiva: 0, imagem: 0, discursiva: 0, incompleta: 0, gab: 0, gabCor: 0, fonte: 0, imgs: 0, naoSup: 0, rep: 0 }
const vistos = new Set<string>()
for (const f of arquivos) {
  const lido = await lerDocx(fs.readFileSync(f))
  const { questoes, serieArquivo } = segmentarDocx(lido.blocos)
  const c = { objetiva: 0, imagem: 0, discursiva: 0, somatoria: 0, incompleta: 0 }
  let gab = 0, gabCor = 0, fonte = 0, rep = 0
  for (const q of questoes) {
    c[q.tipo]++
    if (q.gabarito) gab++
    if (q.gabaritoOrigem === 'cor') gabCor++
    if (q.fonte) fonte++
    const chave = q.normalizado.length > 40 ? q.normalizado.slice(0, 300) : ''
    if (chave) { if (vistos.has(chave)) rep++; else vistos.add(chave) }
  }
  const naoSup = lido.imagens.filter((i) => !i.suportada).length
  Object.assign(tot, { q: tot.q + questoes.length, objetiva: tot.objetiva + c.objetiva, imagem: tot.imagem + c.imagem, discursiva: tot.discursiva + c.discursiva,
    incompleta: tot.incompleta + c.incompleta, gab: tot.gab + gab, gabCor: tot.gabCor + gabCor, fonte: tot.fonte + fonte, imgs: tot.imgs + lido.imagens.length, naoSup: tot.naoSup + naoSup, rep: tot.rep + rep })
  console.log(`${f.split('/').pop()} | série ${serieArquivo ?? '?'} | ${questoes.length} q: obj ${c.objetiva}, img ${c.imagem}, disc ${c.discursiva}, soma ${c.somatoria}, inc ${c.incompleta} | gab ${gab} (cor ${gabCor}) | fonte ${fonte} | imagens ${lido.imagens.length} (não suportadas ${naoSup}) | repetidas ${rep}`)
  for (const q of questoes.slice(0, detalhe)) {
    console.log(`\n--- Q${q.numero} [${q.tipo}] fonte=${q.fonte ?? '-'} ano=${q.ano ?? '-'} enem=${q.enem} gab=${q.gabarito ?? '-'}(${q.gabaritoOrigem ?? ''}) rótulo=${q.rotuloConteudo ?? '-'} imgs=${q.imagens.join(',')}`)
    if (q.contexto) console.log('CTX:', q.contexto.slice(0, 400).replace(/\u0003(\d+)\u0004/g, '[img$1]'))
    console.log('ENU:', q.enunciado.slice(0, 300).replace(/\u0003(\d+)\u0004/g, '[img$1]'))
    q.alternativas?.forEach((a, i) => console.log(` ${'ABCDE'[i]})`, a.slice(0, 120).replace(/\u0003(\d+)\u0004/g, '[img$1]')))
    if (q.avisos.length) console.log('AVISOS:', q.avisos.join(' | '))
  }
}
console.log('\nTOTAL', JSON.stringify(tot))
