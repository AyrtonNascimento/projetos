/* Roletas do NOX · sons curtos (desligados no início), confete, avisos, conquistas e o contador do topo. As conquistas se calculam do progresso. */
import { $ } from "../../geometriamolecular/js/util.js";
import { CARTAS, DISTINTAS, chavesDe } from "./nox/cartas.js";

const ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, gravar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento: vale só agora */ } };
let som = ler("roletas_nox_som") === "1";
export const calmo = () => document.documentElement.classList.contains("a11y-movimento") || matchMedia("(prefers-reduced-motion:reduce)").matches;
new MutationObserver(() => document.dispatchEvent(new Event("nox:movimento"))).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); // o botão ♿ liga e desliga o movimento
export const comSom = () => som;
export function definirSom(v){ som = v; gravar("roletas_nox_som", v ? "1" : "0"); if (v) tocar("certa"); }
export const suporta3D = (() => { let r = null; return () => { if (r === null) { try { const c = document.createElement("canvas"); r = !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { r = false; } } return r; }; })();

let ac = null;
export function tocar(q){
  if (!som) return; try { ac = ac || new AudioContext(); if (ac.state === "suspended") ac.resume(); const [N, dur, vol] = { certa: [[523, 784], 0.22, 0.09], errada: [[247, 208], 0.22, 0.09], fim: [[523, 659, 784, 1047], 0.24, 0.09], boom: [[110, 70], 0.4, 0.16], tique: [[1500 + Math.random() * 300], 0.03, 0.1] }[q] || [[660], 0.15, 0.08];
    N.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.11; o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02); }); } catch (e) { /* sem áudio */ }
}
export function confete(n = 60){
  if (calmo()) return; const c = document.createElement("canvas"); c.className = "confete"; c.width = innerWidth; c.height = innerHeight; (document.fullscreenElement || document.body).appendChild(c);
  const x = c.getContext("2d"), L = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - 0.5) * 220, y: innerHeight * 0.45, vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 13 - 4, r: 9 + Math.random() * 7 })); let q = 0; x.textAlign = "center"; x.textBaseline = "middle";
  const p = () => { x.clearRect(0, 0, c.width, c.height); L.forEach(a => { a.x += a.vx; a.y += a.vy; a.vy += 0.42; a.vx *= 0.985; x.globalAlpha = Math.max(0, 1 - q / 105); x.fillStyle = "#ffe100"; x.beginPath(); x.arc(a.x, a.y, a.r, 0, 7); x.fill(); x.fillStyle = "#0a1a44"; x.font = `900 ${a.r * 1.2}px Arial`; x.fillText("e⁻", a.x, a.y); }); if (++q < 105) requestAnimationFrame(p); else c.remove(); }; p(); // elétrons, não papel picado
}
let caixa = null;
function aviso(html, ms = 6000){
  if (!caixa) { caixa = document.createElement("div"); caixa.className = "xp-avisos"; caixa.setAttribute("role", "status"); } (document.fullscreenElement || document.body).appendChild(caixa);
  while (caixa.children.length > 2) caixa.firstChild.remove(); const d = document.createElement("div"); d.className = "xp-a nivel"; d.innerHTML = html; caixa.appendChild(d); setTimeout(() => d.remove(), ms);
}

const simples = c => c.partes.length === 1, IONS = chavesDe(c => simples(c) && c.carga), COMPOSTOS = chavesDe(c => !simples(c)), SIMPLES = chavesDe(simples);
export function conquistas(P){
  const tem = new Set(P.cartas), q = L => L.filter(k => tem.has(k)).length, M = (id, t, d, v, n) => ({ id, t, d, v: Math.min(v, n), n, ok: v >= n });
  return [M("primeiro", "Primeiro Elétron", "Acertar a primeira pergunta", tem.size, 1), M("aprendiz", "Aprendiz do NOX", "Acertar 10 perguntas diferentes de substâncias simples e íons", q(SIMPLES), 10), M("cacador", "Caçador de Elétrons", "Guardar 100 elétrons em uma partida", P.melhor, 100),
    M("ions", "Mestre dos Íons", `Acertar os ${IONS.length} íons das cartas`, q(IONS), IONS.length), M("roletas", "Mestre das Roletas", "Terminar uma partida em cada uma das quatro roletas", P.niveis.length, 4), M("cientista", "Cientista dos Compostos", `Acertar as ${COMPOSTOS.length} perguntas com compostos`, q(COMPOSTOS), COMPOSTOS.length),
    M("oxidacao", "Guardião da Oxidação", "Acertar todas as questões das cinco unidades do Aprender", Object.values(P.unidades).filter(v => v >= 3).length, 5), M("guardiao", "Guardião da Química", `Acertar as ${DISTINTAS.length} perguntas diferentes do jogo`, tem.size, DISTINTAS.length)];
}
let antes = null; const foto = P => new Set(conquistas(P).filter(m => m.ok).map(m => m.id));
export function pintarChip(P){ const e = $("#xpChip"); if (!e) return; e.hidden = false; e.innerHTML = `<b>Perguntas</b><span>${P.cartas.length}/${DISTINTAS.length}</span>`; e.setAttribute("aria-label", `Você já acertou ${P.cartas.length} de ${DISTINTAS.length} perguntas diferentes. Ver as conquistas`); }
export function zerar(P){ antes = foto(P); pintarChip(P); } // o progresso chegou da conta: não é ganho novo
export function conferir(P){ const a = antes; antes = foto(P); pintarChip(P); if (a) conquistas(P).filter(m => m.ok && !a.has(m.id)).forEach(m => { aviso(`<b>Conquista: ${m.t}</b> ${m.d}.`); confete(50); }); }
export { CARTAS, DISTINTAS };
