/* AzoCartas · peças da mesa: opções, frases das jogadas e arraste. A sala ao vivo (Etapa 3) vai usar as mesmas peças. */
import { $, esc } from "./util.js"; import * as M from "./motor.js"; import { carta, func, CORES, FUNCOES, curto } from "./cartas.js"; import { simbolo } from "./arte.js";
export const K4 = Object.keys(CORES), F7 = Object.keys(FUNCOES), umaF = f => `${FUNCOES[f].art} ${FUNCOES[f].um}`;
export const opc = (L, v) => L.map(([k, t]) => `<option value="${esc(k)}" ${String(k) === String(v) ? "selected" : ""}>${t}</option>`).join("");
export const radios = (nome, L, v) => L.map(([k, t, d]) => `<label class="op-r"><input type="radio" name="${nome}" value="${k}" ${k === v ? "checked" : ""}><span><b>${t}</b><span>${d}</span></span></label>`).join("");
export const MODO = [["aprender", "Aprendizagem", "Diga por que a carta combina. Com ajuda e explicação a cada ligação."], ["classico", "Clássico", "Só as regras das cartas, como na mesa."], ["avaliar", "Avaliação", "Diga a função de cada estrutura que jogar. As respostas vêm no fim."]];
export const REGRAS = { mao: [5, 6, 7, 8].map(x => [x, x === 7 ? "7 (original)" : x]), criterio: [["cor-ou-funcao", "Vale a cor ou a função"], ["so-funcao", "Vale só a função"]], multa: [[2, "Compra 2"], [1, "Compra 1"], [0, "Sem multa"]], just: [["cada", "Em cada ligação"], ["uma", "Uma vez por função"], ["nao", "Não pedir"]], tapa: [["69", "Nas cartas 6 e 9"], ["9", "Só na carta 9"], ["nao", "Não usar"]], tapaMulta: [[1, "Compra 1"], [2, "Compra 2"], [3, "Compra 3"]] };
export const selo = k => `<svg viewBox="0 0 20 20" class="selo" aria-hidden="true"><rect width="20" height="20" rx="5" fill="${CORES[k].hex}"/>${simbolo(k, 10, 10, 5.6, CORES[k].txt)}</svg>`;
const ORD = { num: 0, CF: 1, CE: 2, mais2: 3, inverte: 4, bloqueio: 5, coringa: 6, mais4: 7, feiticeiro: 8 };
export const arruma = m => [...m].sort((a, b) => { const x = carta(a), y = carta(b), c = k => k.cor ? K4.indexOf(k.cor) : 9; return c(x) - c(y) || ORD[x.tipo] - ORD[y.tipo] || (x.tipo === "num" ? x.valor - y.valor : 0) || a - b; });
/* "Ana S." no fim da frase não leva outro ponto */
export const umPonto = t => t.replace(/\.(<\/b>)?\./g, ".$1");
/* uma linha do histórico por escrito; o(i) é o nome em começo de frase, e nome(i), no meio */
export const contaJogada = (h, nome, o) => umPonto(h.id ? `jogou ${curto(carta(h.id))}${h.cor ? `, e a cor virou ${CORES[h.cor].nome}` : ""}${h.fez === "compra" ? `. ${o(h.alvo)} comprou ${h.total}` : h.fez === "pula" ? `. ${o(h.alvo)} perdeu a vez` : h.fez === "troca" ? `. Trocou as mãos com ${nome(h.alvo) === "Você" ? "você" : nome(h.alvo)}` : h.fez === "inverte" ? ". O sentido mudou" : h.fez === "acumula" ? `. A compra soma ${h.total}` : h.fez === "tapa" ? ". Tapa na mesa!" : ""}${h.fez === "tapa" ? "" : "."}` : h.passou ? "passou a vez." : h.fez === "tapa" ? `bateu por último e comprou ${h.comprou}.` : h.fez === "falou" ? "falou durante o silêncio e comprou uma." : h.multa ? `esqueceu o Azota! e comprou ${h.multa}.` : `comprou ${h.comprou}.`);
/* por que a carta não entra */
export function recusa(j, l){
  const t = M.topo(j), c = j.c; if (l.por === "pendente") return `Agora só dá para comprar ${j.pend} ou responder com outra carta de compra.`; if (l.por === "mais4") return "O Químico Maluco só entra quando nenhuma outra carta da mão serve. Você tem outra.";
  if (l.por === "funcao-diferente") return c.modo === "avaliar" ? "Esta carta não combina com a da mesa." : `As funções são diferentes: a sua carta é ${umaF(l.fa)}, e a da mesa é ${umaF(l.ft)}. ${c.criterio === "so-funcao" ? "Nesta partida, entre cartas de Química, só vale a função." : "A cor também é diferente."}`;
  return `Esta carta não combina. A mesa pede ${CORES[j.cor].nome}${t.tipo === "num" ? `, outro ${t.valor}` : func(t) ? " ou a mesma função" : t.cor ? " ou o mesmo símbolo" : ""}.`;
}
/* arrastar a carta b até o tampo dentro de A; o toque simples chama clicar */
export function arrastar(b, A, livre, clicar, soltar){
  let andou = false; b.onclick = () => { if (andou) { andou = false; return; } clicar(); };
  b.onpointerdown = e => { if (e.button || !livre()) return; const x = e.clientX, y = e.clientY, T = $(".tampo", A); let em = false;
    const mexe = m => { const dx = m.clientX - x, dy = m.clientY - y; if (!andou) { if (Math.hypot(dx, dy) < 8) return; andou = true; try { b.setPointerCapture(e.pointerId); } catch (er) { /* solto */ } b.classList.add("vai"); } b.style.transform = `translate(${dx}px,${dy}px)`; const r = T.getBoundingClientRect(); em = m.clientX > r.left && m.clientX < r.right && m.clientY > r.top && m.clientY < r.bottom; T.classList.toggle("alvo", em); };
    const solta = ok => { removeEventListener("pointermove", mexe); removeEventListener("pointerup", sobe); removeEventListener("pointercancel", cai); b.classList.remove("vai"); b.style.transform = ""; T.classList.remove("alvo"); if (ok && andou && em) soltar(); if (andou) setTimeout(() => { andou = false; }, 0); }, sobe = () => solta(true), cai = () => solta(false); addEventListener("pointermove", mexe); addEventListener("pointerup", sobe); addEventListener("pointercancel", cai); };
}
