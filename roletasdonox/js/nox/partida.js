/* Roletas do NOX · as regras da partida, sem DOM. O sorteio acontece aqui, antes da animação: a roda só mostra o resultado. */
import { monte } from "./extras.js";
import { roletaDe, sortear } from "./roletas.js";

/* as duas tabelas de pontos que aparecem no GDD original */
export const PONTOS = { tabela: { nome: "10, 20 e 30; errar tira 5", certo: 10, errado: 5 }, narrativa: { nome: "30, 60 e 90; errar tira 10", certo: 30, errado: 10 } };
const mistura = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = sortear(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* cfg: { modo, quem, nivel, fim: "rodadas"|"meta", total, pontos, tentativas, variante, R (a roleta pronta, quando é do professor) } */
export function nova(cfg){
  return { cfg, R: cfg.R || roletaDe(cfg.nivel, cfg.variante), times: Array.from({ length: cfg.quem }, () => ({ e: 0, certas: 0, erradas: 0 })), vez: 0, rodada: 1, fase: "girar", regiro: false, setor: null, carta: null, erros: 0, dicas: 0, montes: {}, historico: [], fim: false };
}
function puxar(J, cor){ if (!J.montes[cor] || !J.montes[cor].length) J.montes[cor] = mistura(J.R.montes ? J.R.montes[cor] : monte(cor)); return J.montes[cor].shift(); } // não repete carta até o monte acabar
const anota = (J, x) => J.historico.push({ rodada: J.rodada, time: J.vez, setor: J.setor ? J.setor.tipo : "", ...x });
export const valor = (J, c) => PONTOS[J.cfg.pontos].certo * c.mult;

/* gira: devolve { i, setor }. A fase seguinte: "pergunta", "girar" (gire novamente) ou "acabou" (perdeu a vez) */
export function girar(J, i = sortear(J.R.setores.length)){
  if (J.fase !== "girar" || J.fim) return null; const x = J.setor = J.R.setores[i];
  if (x.baralho) { J.carta = puxar(J, x.baralho); J.erros = 0; J.dicas = 0; J.usadas = []; J.fase = "pergunta"; }
  else if (x.tipo === "gire" && !J.regiro) { J.regiro = true; anota(J, { que: "gire" }); }
  else { J.fase = "acabou"; anota(J, { que: x.tipo === "gire" ? "gire2" : x.tipo }); }
  return { i, setor: x };
}
/* na pergunta de escolha, a última alternativa que sobra não vale como tentativa */
export const tentativas = (J, c) => c.A ? Math.min(J.cfg.tentativas, c.A.length - 1) : J.cfg.tentativas;
/* responde: devolve { ok, acabou, delta } */
export function responder(J, v){
  if (J.fase !== "pergunta") return null; const c = J.carta, t = J.times[J.vez], ok = v === c.certa, P = PONTOS[J.cfg.pontos];
  if (!ok) J.usadas.push(v); if (!ok && ++J.erros < tentativas(J, c)) return { ok, acabou: false, delta: 0, restam: tentativas(J, c) - J.erros };
  const antes = t.e; t.e = Math.max(0, t.e + (ok ? P.certo * c.mult : -P.errado)); ok ? t.certas++ : t.erradas++; // o baú não fica negativo
  J.fase = "acabou"; const delta = t.e - antes; anota(J, { que: ok ? "certa" : "errada", carta: c.id, resposta: v, delta }); return { ok, acabou: true, delta };
}
/* passa a vez; na meta, a rodada em curso termina para todos terem o mesmo número de jogadas */
export function proxima(J){
  if (J.fase !== "acabou") return; Object.assign(J, { fase: "girar", regiro: false, setor: null, carta: null }); J.vez++;
  if (J.vez >= J.times.length) { J.vez = 0; const { fim, total } = J.cfg; if (fim === "rodadas" ? J.rodada >= total : J.times.some(t => t.e >= total) || J.rodada >= 60) J.fim = true; else J.rodada++; }
}
export const classificar = J => J.times.map((t, i) => ({ ...t, i })).sort((a, b) => b.e - a.e || b.certas - a.certas || a.i - b.i);
