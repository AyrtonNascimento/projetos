/* Roletas Pauling Digital · utilidades: preferências do aparelho, sons, fala, confete e avisos.
   O som começa desligado. A animação respeita o botão da plataforma e o "menos movimento" do ♿. */
export { $, $$, esc } from "../../geometriamolecular/js/util.js";
const K = "roletas_pauling_", ler = k => { try { return localStorage.getItem(K + k); } catch (e) { return null; } }, gravar = (k, v) => { try { localStorage.setItem(K + k, v); } catch (e) { /* sem armazenamento */ } };
export const pref = { tema: ler("tema") || "auto", som: ler("som") === "1", anima: ler("anima") !== "0", calma: ler("calma") === "1", cheia: ler("cheia") !== "0" };
export const guardado = (k, padrao) => { try { return JSON.parse(ler(k)) ?? padrao; } catch (e) { return padrao; } }, guardar = (k, v) => gravar(k, JSON.stringify(v));
export function aplicar(){ const d = document.documentElement; d.dataset.tema = pref.tema === "auto" ? (matchMedia("(prefers-color-scheme:dark)").matches ? "escuro" : "claro") : pref.tema; d.classList.toggle("calma", pref.calma); }
export function mudar(k, v){ pref[k] = v; gravar(k, typeof v === "boolean" ? (v ? "1" : "0") : v); aplicar(); document.dispatchEvent(new Event("rp:pref")); }
export const semAnimar = () => !pref.anima || pref.calma || document.documentElement.classList.contains("a11y-movimento");
let ac = null;
const NOTAS = { tique: [[1250, 0.03, 0.05]], certa: [[523, 0.2, 0.09], [784, 0.25, 0.09]], ainda: [[330, 0.25, 0.06]], para: [[660, 0.18, 0.09]], festa: [[523, 0.2, 0.09], [659, 0.2, 0.09], [784, 0.2, 0.09], [1047, 0.35, 0.09]] };
export function tocar(q){ if (!pref.som || pref.calma) return; try { ac = ac || new AudioContext(); if (ac.state === "suspended") ac.resume(); (NOTAS[q] || []).forEach(([f, d, v], i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.11; o.type = q === "tique" ? "square" : "triangle"; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); }); } catch (e) { /* sem áudio */ } }
export function falar(t){ if (!pref.som || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "pt-BR"; speechSynthesis.speak(u); }
export function confete(n = 60){
  if (semAnimar()) return; const c = document.createElement("canvas"); c.className = "confete"; c.setAttribute("aria-hidden", "true"); c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const x = c.getContext("2d"), cor = ["#0094d4", "#e2322b", "#4ba635", "#f07c22", "#ffdd00"], L = Array.from({ length: n }, (_, i) => ({ x: innerWidth / 2, y: innerHeight * 0.4, vx: (Math.random() - 0.5) * 15, vy: -Math.random() * 13 - 3, r: 4 + Math.random() * 5, c: cor[i % 5] })); let q = 0;
  (function p(){ x.clearRect(0, 0, c.width, c.height); x.globalAlpha = Math.max(0, 1 - q / 95); L.forEach(a => { a.x += a.vx; a.y += a.vy; a.vy += 0.42; x.fillStyle = a.c; x.beginPath(); x.arc(a.x, a.y, a.r, 0, 7); x.fill(); }); if (++q < 95) requestAnimationFrame(p); else c.remove(); })();
}
let caixa = null;
export function aviso(html, ms = 3600){ if (!caixa) { caixa = document.createElement("div"); caixa.className = "avisos"; caixa.setAttribute("role", "status"); document.body.appendChild(caixa); } while (caixa.children.length > 2) caixa.firstChild.remove(); const d = document.createElement("div"); d.innerHTML = html; caixa.appendChild(d); setTimeout(() => d.remove(), ms); }
/* tela cheia da página inteira: assim o botão ♿ continua à vista. Sem suporte (iPhone), só some o cabeçalho. */
export function telaCheia(v){ document.body.classList.toggle("em-jogo", v); try { if (v && pref.cheia && !document.fullscreenElement) document.documentElement.requestFullscreen?.()?.catch(() => {}); if (!v && document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* não permitido */ } }
aplicar(); matchMedia("(prefers-color-scheme:dark)").addEventListener("change", aplicar);
