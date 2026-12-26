/* SeparaLab 360° · pesos da avaliação definidos pelo professor para a turma.
   Quando o estudante está numa turma com pesos, eles valem no lugar dos pesos pessoais
   (FaseCheck e as 12 etapas de cada processo). Sem turma ou sem login, valem os pesos da conta.
   A resposta fica guardada nesta aba por 10 minutos, para não chamar o servidor a cada página. */
import { api, logado } from "./rede.js?v=20261226r";

/* pesos padrão (100 pontos cada) e nomes dos critérios */
export const PESOS_PADRAO = { materiais: 10, componentes: 15, nComp: 10, fases: 15, nFases: 10, classificacao: 10, propriedades: 10, processos: 10, justificativa: 10 };
export const ROTULOS_PESOS = { materiais: "Identificação dos materiais", componentes: "Identificação dos componentes", nComp: "Quantidade de componentes", fases: "Identificação das fases", nFases: "Quantidade de fases", classificacao: "Classificação do sistema (e estados físicos)", propriedades: "Identificação das propriedades", processos: "Seleção dos processos", justificativa: "Justificativa científica" };
export const PESOS_EXP = { hipotese: 10, propriedade: 10, materiais: 10, seguranca: 10, montagem: 15, execucao: 20, resultados: 10, erros: 10, aplicacao: 5 };
export const ROT_EXP = { hipotese: "Hipótese", propriedade: "Propriedade explorada", materiais: "Materiais e vidrarias", seguranca: "Segurança", montagem: "Montagem", execucao: "Execução", resultados: "Resultados", erros: "Erros comuns", aplicacao: "Aplicação real" };

const CHAVE = "sl_pesos_turma", VALIDADE = 10 * 60 * 1000;
let T = null;
try { const c = JSON.parse(sessionStorage.getItem(CHAVE) || "null"); if (c && Date.now() - c.em < VALIDADE) T = c.t; } catch { /* sem sessionStorage */ }

/* { turma, fase, exp } da turma mais recente que tem pesos, ou null */
export const pesosDaTurma = () => T;

export async function atualizarPesosTurma(forcar = false){
  try { const c = JSON.parse(sessionStorage.getItem(CHAVE) || "null"); if (!forcar && c && Date.now() - c.em < VALIDADE) return T; } catch { /* segue */ }
  const u = await logado();
  if (!u) { T = null; return T; }
  try { definirPesosDe((await api("separalab", "eu")).minhas); }
  catch { /* sem servidor: ficam os pesos pessoais */ }
  return T;
}

/* a página de Turmas já recebe a lista: aproveita sem nova chamada (entrar ou sair de turma muda os pesos) */
export function definirPesosDe(minhas){
  const t = (minhas || []).find(x => x.pesos && (x.pesos.fase || x.pesos.exp));
  T = t ? { turma: t.nome, fase: t.pesos.fase || null, exp: t.pesos.exp || null } : null;
  try { sessionStorage.setItem(CHAVE, JSON.stringify({ em: Date.now(), t: T })); } catch { /* cheio */ }
}

/* aviso para os editores pessoais de pesos */
export const avisoTurma = grupo => T && T[grupo]
  ? `<p class="feedback info">👩‍🏫 Valem os pesos definidos pelo professor da turma <b>${String(T.turma).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]))}</b>. Os pesos pessoais abaixo só voltam a valer fora dessa turma.</p>` : "";
