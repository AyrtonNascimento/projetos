// Roda o segmentador sobre os textos extraídos e mostra um resumo (verificação local).
import fs from 'node:fs'
import { segmentar } from '../../src/lib/importacao/segmentar.ts'
const [, , entrada, saida] = process.argv
const qs = segmentar(JSON.parse(fs.readFileSync(entrada, 'utf8')))
if (saida) fs.writeFileSync(saida, JSON.stringify(qs, null, 1))
const cont: Record<string, number> = {}
for (const q of qs) cont[q.disciplina] = (cont[q.disciplina] ?? 0) + 1
console.log(`${qs.length} questões | completas: ${qs.filter((q) => q.alternativasCompletas).length} | com gabarito: ${qs.filter((q) => q.gabarito).length} |`, JSON.stringify(cont))
for (const q of qs) console.log(q.numero, q.disciplina.padEnd(10), q.gabarito ?? '-', q.alternativasCompletas ? '✓' : '✗', JSON.stringify(q.pontuacao), '|', (q.enunciado || q.contexto).slice(0, 70).replace(/\n/g, ' '))
