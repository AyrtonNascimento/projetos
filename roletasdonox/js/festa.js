/* Roletas do NOX · sons curtos (desligados no início), confete, avisos, conquistas e o contador do topo. As conquistas se calculam do progresso. */
import { $ } from "../../geometriamolecular/js/util.js";
import { CARTAS, DISTINTAS, chavesDe } from "./nox/cartas.js";
import { TEMATICAS } from "./nox/roletas.js";
import { LAB } from "./nox/bancada.js";
import { COISAS } from "./nox/mundo.js";

const ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, gravar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento: vale só agora */ } };
let som = ler("roletas_nox_som") === "1";
export const calmo = () => /(^| )(a11y-movimento|calma)( |$)/.test(document.documentElement.className) || matchMedia("(prefers-reduced-motion:reduce)").matches;
new MutationObserver(() => document.dispatchEvent(new Event("nox:movimento"))).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); // o botão ♿ liga e desliga o movimento
export const comSom = () => som, somDaCasa = v => { som = !!v; }; // somDaCasa: outro jogo de NOX abriu uma área daqui (ponte.js) e manda no som
export function definirSom(v){ som = v; gravar("roletas_nox_som", v ? "1" : "0"); if (v) tocar("certa"); aplicarTrilha(); document.dispatchEvent(new Event("nox:som")); }
/* botão de som: usado no topo e na mesa */
export function botaoSom(b){ const pinta = () => { b.setAttribute("aria-pressed", String(som)); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9Z"/>${som ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" fill="none"/>' : '<path d="m16 9.5 5 5m0-5-5 5" fill="none"/>'}</svg><span>${som ? "Desligar som" : "Ligar som"}</span>`; }; b.onclick = () => definirSom(!som); pinta(); document.addEventListener("nox:som", pinta); return () => document.removeEventListener("nox:som", pinta); }
export const suporta3D = (() => { let r = null; return () => { if (r === null) { try { const c = document.createElement("canvas"); r = !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { r = false; } } return r; }; })();

/* as duas músicas são do GT de Jogos Digitais do PDVL. Só são baixadas quando o som está ligado. */
let mus = null, faixa = "", tocando = "", espera = false;
export function trilha(q){ faixa = q; aplicarTrilha(); }
function aplicarTrilha(){
  if (!som || !faixa || document.hidden) { if (mus) mus.pause(); return; } if (!mus) { mus = new Audio(); mus.loop = true; mus.volume = 0.32; }
  if (tocando !== faixa) { tocando = faixa; mus.src = `som/tema-${faixa}.mp3`; }
  mus.play().catch(() => { if (!espera) { espera = true; const f = () => { espera = false; removeEventListener("pointerdown", f); removeEventListener("keydown", f); aplicarTrilha(); }; addEventListener("pointerdown", f); addEventListener("keydown", f); } }); // o navegador só toca depois de um toque na página
}
document.addEventListener("visibilitychange", aplicarTrilha);

let ac = null, saida = null, ultimoTique = 0;
const SONS = { certa: [[523, 659, 784, 1047], 0.26, 0.3], errada: [[330, 247], 0.3, 0.3], fim: [[523, 659, 784, 1047, 784, 1047], 0.32, 0.3], carta: [[587, 880], 0.2, 0.26], passa: [[440, 349, 262], 0.24, 0.28], gire: [[392, 523, 659], 0.18, 0.28] };
export function tocar(q){
  if (!som) return; try {
    if (!ac) { ac = new AudioContext(); saida = ac.createDynamicsCompressor(); saida.connect(ac.destination); } if (ac.state === "suspended") ac.resume(); const t0 = ac.currentTime + 0.01;
    const nota = (f, t, dur, vol, tipo = "triangle", f2) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(saida); o.start(t); o.stop(t + dur + 0.02); };
    const chiado = (dur, vol, corte) => { const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2); s.buffer = b; f.type = "lowpass"; f.frequency.value = corte; g.gain.value = vol; s.connect(f).connect(g).connect(saida); s.start(t0); };
    if (q === "tique") { if (t0 - ultimoTique < 0.045) return; ultimoTique = t0; nota(1500, t0, 0.05, 0.22, "square", 500); }
    else if (q === "boom") { chiado(1.1, 0.95, 900); nota(130, t0, 0.8, 0.7, "sine", 32); }
    else if (q === "gira") { chiado(0.6, 0.35, 1800); nota(180, t0, 0.55, 0.22, "sawtooth", 620); }
    else { const [N, dur, vol] = SONS[q] || SONS.carta; N.forEach((f, i) => nota(f, t0 + i * 0.11, dur, vol)); }
  } catch (e) { /* sem áudio */ }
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
    M("ions", "Mestre dos Íons", `Acertar os ${IONS.length} íons das cartas`, q(IONS), IONS.length), M("roletas", "Mestre das Roletas", "Terminar uma partida em cada uma das quatro roletas do jogo original", P.niveis.filter(n => n <= 4).length, 4), M("cientista", "Cientista dos Compostos", `Acertar as ${COMPOSTOS.length} perguntas com compostos`, q(COMPOSTOS), COMPOSTOS.length),
    M("oxidacao", "Guardião da Oxidação", "Acertar todas as questões das cinco unidades do Aprender", Object.values(P.unidades).filter(v => v >= 3).length, 5), M("temas", "Explorador dos Temas", "Terminar uma partida em cada uma das seis roletas temáticas", TEMATICAS.filter(R => P.niveis.includes(R.id)).length, TEMATICAS.length), M("redox", "Guardião da Oxirredução", "Acertar 15 perguntas diferentes do nível 4", P.extras.filter(k => k.startsWith("redox-")).length, 15), M("pilha", "Cientista Eletroquímico", "Acertar 15 perguntas diferentes do nível 5", P.extras.filter(k => k.startsWith("pilha-")).length, 15), M("bancada", "Mestre da Bancada", `Cumprir os ${LAB.length} desafios do laboratório`, P.lab.length, LAB.length), M("detetive", "Detetive do NOX", `Descobrir as ${COISAS.length} situações do dia a dia`, P.achados.length, COISAS.length),
    M("enem", "Rumo ao ENEM", "Acertar 10 questões diferentes do ENEM", P.enem.length, 10), M("diario", "Memória de Cientista", "Fazer 5 anotações no diário de bordo", P.diario.length, 5),
    M("guardiao", "Guardião da Química", `Acertar as ${DISTINTAS.length} perguntas diferentes do jogo original`, tem.size, DISTINTAS.length)];
}
let antes = null; const foto = P => new Set(conquistas(P).filter(m => m.ok).map(m => m.id));
export function pintarChip(P){ const e = $("#xpChip"); if (!e) return; e.hidden = false; e.innerHTML = `<b>Perguntas</b><span>${P.cartas.length}/${DISTINTAS.length}</span>`; e.setAttribute("aria-label", `Você já acertou ${P.cartas.length} de ${DISTINTAS.length} perguntas diferentes. Ver as conquistas`); }
export function zerar(P){ antes = foto(P); pintarChip(P); } // o progresso chegou da conta: não é ganho novo
export function conferir(P){ const a = antes; antes = foto(P); pintarChip(P); if (a) conquistas(P).filter(m => m.ok && !a.has(m.id)).forEach(m => { aviso(`<b>Conquista: ${m.t}</b> ${m.d}.`); confete(50); }); }
export { CARTAS, DISTINTAS };
