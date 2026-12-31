/* AzoCartas · avisos de XP da Jornada, som e movimento. As preferências são as mesmas do jogo (../util.js): o som começa desligado. */
import { $ } from "../../../geometriamolecular/js/util.js"; import * as U from "../util.js"; import { xp, nivel, medalhas, ROTULO, mundos } from "./xp.js"; import * as JOGO from "../xp.js";
export const calmo = () => U.semAnimar() || matchMedia("(prefers-reduced-motion:reduce)").matches, comSom = () => U.pref.som && !U.pref.calma;
const marca = () => document.documentElement.classList.toggle("qo-calmo", calmo()); marca();
document.addEventListener("ox:pref", () => { marca(); document.dispatchEvent(new Event("qo:movimento")); });
export function definirCalmo(v){ if (!v && U.pref.calma) U.mudar("calma", false); U.mudar("anima", !v); }
export function definirSom(v){ if (v && U.pref.calma) U.mudar("calma", false); U.mudar("som", v); if (v) tocar("certa"); }
export const tocar = q => U.tocar({ certa: "certa", errada: "ainda", nivel: "festa" }[q] || "para"), confete = n => { if (!calmo()) U.confete(n); };
let caixa = null;
function aviso(html, classe = "", ms = 3200){
  if (!caixa) { caixa = document.createElement("div"); caixa.className = "xp-avisos"; caixa.setAttribute("role", "status"); document.body.appendChild(caixa); }
  while (caixa.children.length > 2) caixa.firstChild.remove(); const d = document.createElement("div"); d.className = "xp-a " + classe; d.innerHTML = html; caixa.appendChild(d); setTimeout(() => d.remove(), ms);
}
let antes = null;
const foto = P => { const x = xp(P); return { x, n: nivel(x.total), m: new Set(medalhas(P).filter(m => m.ok).map(m => m.id)), w: new Set(mundos(P).filter(m => m.feitas === m.us.length).map(m => m.id)) }; };
export function pintarChip(P){ const e = $("#xpChip"), t = JOGO.xp(P); e.hidden = false; e.innerHTML = `<b>${JOGO.nivel(t).nome}</b><span>${t} XP</span>`; }
export function zerar(P){ antes = foto(P); pintarChip(P); } // progresso chegou da conta: não é ganho novo
export function conferir(P){
  const d = foto(P), a = antes; antes = d; pintarChip(P); if (!a) return;
  const g = d.x.total - a.x.total; if (g > 0) { const k = Object.keys(d.x.partes).filter(k => d.x.partes[k] > (a.x.partes[k] || 0)).sort((p, q) => d.x.partes[q] - (a.x.partes[q] || 0) - d.x.partes[p] + (a.x.partes[p] || 0))[0]; aviso(`<b>+${g} XP</b> ${ROTULO[k] || ""}`); document.dispatchEvent(new CustomEvent("qo:xp", { detail: g })); }
  if (d.n.n > a.n.n) { aviso(`<b>Nível ${d.n.n}: ${d.n.nome}</b> Sua cadeia ganhou mais um carbono.`, "nivel", 6000); confete(); tocar("nivel"); }
  medalhas(P).filter(m => m.ok && !a.m.has(m.id)).forEach(m => { aviso(`<b>Medalha: ${m.t}</b> ${m.d}.`, "nivel", 6000); confete(50); });
  mundos(P).filter(m => d.w.has(m.id) && !a.w.has(m.id)).forEach(m => { aviso(`<b>Mundo concluído: ${m.t}</b> Carimbo no passaporte.`, "nivel", 6000); confete(); });
}
document.addEventListener("qo:resposta", e => tocar(e.detail ? "certa" : "errada"));
