// Testa as regras puras dos indicadores. Uso: node scripts/testes/testar-indicadores.ts
import { formatarTempo, pct, recomendar, situacao } from '../../src/lib/estudo/indicadores.ts'

let falhas = 0
const ok = (c: boolean, n: string) => { console.log(`${c ? '✓' : '✗'} ${n}`); if (!c) falhas++ }

ok(situacao(1, 2) === 'poucos_dados', 'com 2 respostas não classifica')
ok(situacao(1, 3) === 'reforco', '1/3 precisa de reforço')
ok(situacao(4, 4) === 'em_andamento', '4/4 ainda não é "dominado" (mínimo 5 respostas)')
ok(situacao(4, 5) === 'dominado', '4/5 = 80% é dominado')
ok(situacao(3, 5) === 'em_andamento', '60% fica em andamento')
ok(pct(0.756) === '76%' && pct(null) === '—', 'percentual')
ok(formatarTempo(0) === '0 min' && formatarTempo(45) === '45 s' && formatarTempo(3720) === '1 h 2 min', 'formatação de tempo')

const catalogo = [
  { id: 1, nome: 'Estequiometria', serie: 2, ordem: 4 },
  { id: 2, nome: 'pH e pOH', serie: 2, ordem: 16 },
  { id: 3, nome: 'Modelos atômicos', serie: 1, ordem: 7 },
  { id: 4, nome: 'Eletrólise', serie: 3, ordem: 3 },
]
const disp = new Map([[1, { disponiveis: 10, resolvidas: 4 }], [2, { disponiveis: 3, resolvidas: 3 }], [3, { disponiveis: 5, resolvidas: 0 }], [4, { disponiveis: 0, resolvidas: 0 }]])
const recs = recomendar({
  porConteudo: [{ id: 1, nome: 'Estequiometria', serie: 2, total: 5, acertos: 1 }, { id: 2, nome: 'pH e pOH', serie: 2, total: 3, acertos: 1 }],
  catalogo, disponiveisPorConteudo: disp, erradasPendentes: 2,
})
ok(recs[0].titulo === 'Reforçar: Estequiometria' && recs[0].filtros.situacao === 'nao_resolvidas', 'pior conteúdo primeiro, com questões novas')
ok(recs[1].titulo === 'Reforçar: pH e pOH' && recs[1].filtros.situacao === 'erradas', 'sem questões novas, recomenda refazer erradas')
ok(recs[2].tipo === 'revisar_erros', 'recomenda refazer erradas')
ok(recs[3].titulo === 'Começar: Modelos atômicos', 'sugere conteúdo não iniciado que tem questões')
ok(!recs.some((r) => r.titulo.includes('Eletrólise')), 'não sugere conteúdo sem questões')
ok(recomendar({ porConteudo: [], catalogo, disponiveisPorConteudo: new Map(), erradasPendentes: 0 }).length === 0, 'sem banco, sem recomendações inventadas')

console.log(falhas ? `\n${falhas} falha(s)` : '\nTodos os testes passaram')
process.exit(falhas ? 1 : 0)
