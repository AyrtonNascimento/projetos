/* DOMINOX Calc · confere a conta que o estudante montou, etapa por etapa. Sem DOM. */
import { resolver, sinal, nomeDe, texto } from "../../roletasdonox/js/nox/quimica.js";
export { resolver, sinal, nomeDe, texto };
const REGRA = { F: "o flúor vale −1 em todos os compostos", O: "o oxigênio vale −2 na maioria dos compostos; em peróxidos, −1; com flúor, é positivo", H: "o hidrogênio vale +1 com ametais e −1 com metais", Al: "o alumínio vale +3", Zn: "o zinco vale +2", Ag: "a prata vale quase sempre +1" };
/* dados: { elemento: NOX } dos conhecidos; soma: total dos conhecidos; x: resposta. msg traz só o que falta corrigir. */
export function conferir(f, carga, alvo, dados, soma, x){
  const r = resolver(f, carga), msg = {}, outros = r.partes.filter(p => p[0] !== alvo), n = r.partes.find(p => p[0] === alvo)[1]; let certa = 0;
  for (const [e, q] of outros) { const v = r.nox.get(e); certa += v * q; if (dados[e] !== v) msg[e] = `Reveja o ${nomeDe(e)}: ${REGRA[e] || (v === 1 ? "elementos do grupo 1 valem +1" : v === 2 ? "elementos do grupo 2 valem +2" : v === -1 ? "ligado a metal, ele vale −1" : "use a regra do grupo dele")}.`; }
  if (outros.length && Math.abs(soma - certa) > 1e-9) { const dele = outros.reduce((s, [e, q]) => s + (dados[e] ?? 0) * q, 0), sem = outros.reduce((s, [e]) => s + (dados[e] ?? 0), 0); msg.soma = Object.keys(msg).length && Math.abs(soma - dele) < 1e-9 ? "A soma está de acordo com os valores que você usou. Corrija os valores e refaça." : soma === sem ? "Faltou multiplicar cada NOX pela quantidade de átomos." : "Multiplique cada NOX pela quantidade de átomos e some tudo."; }
  const v = r.nox.get(alvo); if (Math.abs(x - v) > 1e-9) msg.x = !outros.length ? (carga ? "No íon de um átomo só, o NOX é a carga." : "Em substância simples, o NOX é zero.") : carga && Math.abs(x + certa / n) < 1e-9 ? `Esta espécie é um íon: a soma é igual à carga, ${sinal(carga)}, e não a zero.` : n > 1 && Math.abs(x - v * n) < 1e-9 ? `Esse é o total dos ${n} átomos. Divida por ${n}.` : x === -v ? "Confira o sinal." : `Quanto falta para a soma dar ${sinal(carga)}?${n > 1 ? ` Depois, divida por ${n}.` : ""}`;
  return { ok: !Object.keys(msg).length, msg, r, media: !Number.isInteger(v) };
}
