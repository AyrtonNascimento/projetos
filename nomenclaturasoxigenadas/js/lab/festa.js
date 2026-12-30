/* OxiNomes · som, movimento e aviso de XP na página das moléculas. As preferências são as mesmas do jogo (../util.js): o som começa desligado. */
import { $ } from "../../../geometriamolecular/js/util.js"; import * as U from "../util.js"; import { xp, nivel, missoes, medalhas, PONTOS } from "../xp.js";
export const calmo = () => U.semAnimar() || matchMedia("(prefers-reduced-motion:reduce)").matches, comSom = () => U.pref.som && !U.pref.calma;
const marca = () => document.documentElement.classList.toggle("qo-calmo", calmo()); marca(); document.addEventListener("ox:pref", () => { marca(); document.dispatchEvent(new Event("qo:movimento")); });
export const tocar = q => U.tocar({ certa: "certa", errada: "ainda", nivel: "festa" }[q] || "para"), confete = n => { if (!calmo()) U.confete(n); };
let caixa = null, antes = null;
function aviso(html, classe = "", ms = 3200){
  if (!caixa) { caixa = document.createElement("div"); caixa.className = "xp-avisos"; caixa.setAttribute("role", "status"); document.body.appendChild(caixa); }
  while (caixa.children.length > 2) caixa.firstChild.remove(); const d = document.createElement("div"); d.className = "xp-a " + classe; d.innerHTML = html; caixa.appendChild(d); setTimeout(() => d.remove(), ms);
}
const foto = P => ({ x: xp(P), n: nivel(xp(P)), f: new Map([...missoes(P).map(m => ["Missão cumprida: " + m.t, m.ok]), ...medalhas(P).map(m => ["Medalha: " + m.t, m.ok])]) });
function pintar(){ const e = $("#xpChip"); e.hidden = false; e.innerHTML = `<b>${antes.n.nome}</b><span>${antes.x} XP</span>`; }
export function zerar(P){ antes = foto(P); pintar(); } // progresso chegou da conta: não é ganho novo
export function conferir(P){ const a = antes, d = antes = foto(P); pintar(); if (!a) return;
  if (d.x > a.x) { aviso(`<b>+${d.x - a.x} XP</b>${d.x - a.x === PONTOS.vista ? " molécula explorada" : ""}`); document.dispatchEvent(new CustomEvent("qo:xp")); }
  if (d.n.n > a.n.n) { aviso(`<b>Nível ${d.n.n}: ${d.n.nome}</b>`, "nivel", 6000); confete(); tocar("nivel"); } d.f.forEach((ok, t) => { if (ok && !a.f.get(t)) { aviso(`<b>${t}</b>`, "nivel", 6000); confete(50); } }); }
