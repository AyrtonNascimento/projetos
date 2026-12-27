/* Avisos de XP, subida de nível, confete e sons curtos. Som começa desligado; com "menos movimento", nada se mexe. */
import { $ } from "../../geometriamolecular/js/util.js";
import { xp, nivel, medalhas, ROTULO, mundos } from "./xp.js";

const ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, gravar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento: vale só agora */ } };
let parado = ler("nitrogenadas_roletas_calmo") === "1", som = ler("nitrogenadas_roletas_som") === "1";
export const calmo = () => parado || document.documentElement.classList.contains("a11y-movimento") || matchMedia("(prefers-reduced-motion:reduce)").matches;
export const comSom = () => som;
const marca = () => document.documentElement.classList.toggle("qo-calmo", calmo()); marca();
export function definirCalmo(v){ parado = v; gravar("nitrogenadas_roletas_calmo", v ? "1" : "0"); marca(); document.dispatchEvent(new Event("qo:movimento")); }
export function definirSom(v){ som = v; gravar("nitrogenadas_roletas_som", v ? "1" : "0"); if (v) tocar("certa"); }

let ac = null;
export function tocar(q){
  if (!som) return; try { ac = ac || new AudioContext(); const N = { certa: [523, 784], errada: [247, 208], nivel: [523, 659, 784, 1047], xp: [880] }[q] || [660];
    N.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.11; o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.24); }); } catch (e) { /* sem áudio */ }
}
export function confete(n = 70){
  if (calmo()) return; const c = document.createElement("canvas"); c.className = "confete"; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const x = c.getContext("2d"), cor = ["#e4514a", "#5b87ea", "#e3b015", "#4ecca3", "#b48cff", "#e9edf0"], L = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - 0.5) * 220, y: innerHeight * 0.42, vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 13 - 4, r: 4 + Math.random() * 6, c: cor[Math.floor(Math.random() * 6)] })); let q = 0;
  const p = () => { x.clearRect(0, 0, c.width, c.height); L.forEach(a => { a.x += a.vx; a.y += a.vy; a.vy += 0.42; a.vx *= 0.985; x.globalAlpha = Math.max(0, 1 - q / 105); x.fillStyle = a.c; x.beginPath(); x.arc(a.x, a.y, a.r, 0, 7); x.fill(); }); if (++q < 105) requestAnimationFrame(p); else c.remove(); }; p(); // átomos, não papel picado
}
let caixa = null;
function aviso(html, classe = "", ms = 3200){
  if (!caixa) { caixa = document.createElement("div"); caixa.className = "xp-avisos"; caixa.setAttribute("role", "status"); document.body.appendChild(caixa); }
  while (caixa.children.length > 2) caixa.firstChild.remove(); const d = document.createElement("div"); d.className = "xp-a " + classe; d.innerHTML = html; caixa.appendChild(d); setTimeout(() => d.remove(), ms);
}
/* chip do topo e comparação com o estado anterior */
let antes = null;
const foto = P => { const x = xp(P); return { x, n: nivel(x.total), m: new Set(medalhas(P).filter(m => m.ok).map(m => m.id)), w: new Set(mundos(P).filter(m => m.feitas === m.us.length).map(m => m.id)) }; };
export function pintarChip(P){ const e = $("#xpChip"); if (!e) return; const { x, n } = foto(P); e.hidden = false; e.innerHTML = `<b>Nível ${n.n}</b><span>${x.total} XP</span>`; e.setAttribute("aria-label", `Nível ${n.n}, ${n.nome}, ${x.total} pontos de experiência. Abrir a área Aprender`); }
export function zerar(P){ antes = foto(P); pintarChip(P); } // progresso chegou da conta: não é ganho novo
export function conferir(P){
  const d = foto(P), a = antes; antes = d; pintarChip(P); if (!a) return;
  const g = d.x.total - a.x.total; if (g > 0) { const k = Object.keys(d.x.partes).filter(k => d.x.partes[k] > (a.x.partes[k] || 0)).sort((p, q) => d.x.partes[q] - (a.x.partes[q] || 0) - d.x.partes[p] + (a.x.partes[p] || 0))[0]; aviso(`<b>+${g} XP</b> ${ROTULO[k] || ""}`); document.dispatchEvent(new CustomEvent("qo:xp", { detail: g })); }
  if (d.n.n > a.n.n) { aviso(`<b>Nível ${d.n.n}: ${d.n.nome}</b> Sua cadeia ganhou mais um carbono.`, "nivel", 6000); confete(); tocar("nivel"); }
  medalhas(P).filter(m => m.ok && !a.m.has(m.id)).forEach(m => { aviso(`<b>Medalha: ${m.t}</b> ${m.d}.`, "nivel", 6000); confete(50); });
  mundos(P).filter(m => d.w.has(m.id) && !a.w.has(m.id)).forEach(m => { aviso(`<b>Mundo concluído: ${m.t}</b> Carimbo no passaporte.`, "nivel", 6000); confete(); });
}
document.addEventListener("qo:resposta", e => tocar(e.detail ? "certa" : "errada"));
