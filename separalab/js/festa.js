/* SeparaLab 360° · avisos de XP, subida de nível, medalhas, confete e sons curtos.
   O som começa desligado; no modo calmo (ou com "menos movimento" no sistema) nada se mexe. */
const ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, gravar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento: vale só agora */ } };
let parado = ler("sl_calmo") === "1", som = ler("sl_som") === "1";
export const calmo = () => parado || document.documentElement.classList.contains("a11y-movimento") || matchMedia("(prefers-reduced-motion: reduce)").matches;
export const comSom = () => som;
const marca = () => document.documentElement.classList.toggle("sl-calmo", calmo()); marca();
export function definirCalmo(v){ parado = v; gravar("sl_calmo", v ? "1" : "0"); marca(); document.dispatchEvent(new Event("sl:movimento")); }
export function definirSom(v){ som = v; gravar("sl_som", v ? "1" : "0"); if (v) tocar("certa"); }

let ac = null;
export function tocar(q){
  if (!som) return;
  try { ac = ac || new AudioContext(); const N = { certa: [523, 784], errada: [247, 208], nivel: [523, 659, 784, 1047], xp: [880] }[q] || [660];
    N.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .11; o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .25); });
  } catch (e) { /* sem áudio */ }
}
/* confete em forma de gotas e cristais (água, óleo, sal, enxofre, cobre) */
export function confete(n = 70){
  if (calmo()) return; const c = document.createElement("canvas"); c.className = "confete"; c.width = innerWidth; c.height = innerHeight; c.setAttribute("aria-hidden", "true"); document.body.appendChild(c);
  const x = c.getContext("2d"), cor = ["#3d9be9", "#f2c23a", "#ffffff", "#e8c81f", "#1b74e4", "#2fb38a", "#e4514a"];
  const L = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 240, y: innerHeight * .42, vx: (Math.random() - .5) * 13, vy: -Math.random() * 13 - 4, r: 4 + Math.random() * 6, c: cor[Math.floor(Math.random() * cor.length)], q: Math.random() < .5, a: Math.random() * 6 }));
  let k = 0; const p = () => { x.clearRect(0, 0, c.width, c.height); x.globalAlpha = Math.max(0, 1 - k / 105);
    L.forEach(a => { a.x += a.vx; a.y += a.vy; a.vy += .42; a.vx *= .985; a.a += .1; x.fillStyle = a.c; x.save(); x.translate(a.x, a.y); x.rotate(a.a);
      if (a.q) x.fillRect(-a.r / 2, -a.r / 2, a.r, a.r); else { x.beginPath(); x.moveTo(0, -a.r); x.quadraticCurveTo(a.r, a.r * .4, 0, a.r); x.quadraticCurveTo(-a.r, a.r * .4, 0, -a.r); x.fill(); } x.restore(); });
    if (++k < 105) requestAnimationFrame(p); else c.remove(); }; p();
}
let caixa = null;
export function aviso(html, classe = "", ms = 3200){
  if (!caixa) { caixa = document.createElement("div"); caixa.className = "xp-avisos"; caixa.setAttribute("role", "status"); caixa.setAttribute("aria-live", "polite"); document.body.appendChild(caixa); }
  while (caixa.children.length > 2) caixa.firstChild.remove(); const d = document.createElement("div"); d.className = "xp-a " + classe; d.innerHTML = html; caixa.appendChild(d); setTimeout(() => d.remove(), ms);
}
/* compara o progresso com o de antes: avisa XP ganho, nível novo e medalha nova */
let antes = null, U = null;
export function ligarFesta(util){ U = util; antes = foto(); }
const foto = () => ({ x: U.xpTotal(), n: U.nivelXp().n, m: new Set(U.medalhas().filter(m => m[3]).map(m => m[1])) });
export function zerar(){ if (U) antes = foto(); } // progresso chegou da conta: não é ganho novo
export function conferir(){
  if (!U) return; const d = foto(), a = antes; antes = d; if (!a) return;
  const g = d.x - a.x; if (g > 0) { aviso(`<b>+${g} XP</b> novo recorde nesta atividade`); tocar("xp"); document.dispatchEvent(new CustomEvent("sl:xp", { detail: g })); }
  if (d.n > a.n) { const n = U.nivelXp(); aviso(`<b>Nível ${n.n}: ${n.nome}</b> Mais um degrau no laboratório!`, "nivel", 6000); confete(); tocar("nivel"); }
  U.medalhas().filter(m => m[3] && !a.m.has(m[1])).forEach(m => { aviso(`<b>${m[0]} Medalha: ${m[1]}</b> ${m[2]}.`, "nivel", 6000); confete(50); });
}
document.addEventListener("sl:resposta", e => tocar(e.detail ? "certa" : "errada"));
document.addEventListener("sl:pontos", () => conferir());
