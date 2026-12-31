/* Roletas do NOX · foto e gravação (só administrador): os botões vêm de ../../captura.js. Na partida, um quadro é redesenhado
   a cada instante com o que está na tela (a roda em 3D, a carta ou o resultado), porque a página em si não pode ser gravada. */
import { barraCaptura } from "../../captura.js?v=7";

let MARCA = "Roletas do NOX · GEPTEC/IFAL"; export const marcar = n => { MARCA = `${n} · GEPTEC/IFAL`; }; // a ponte troca o nome
const L = 1080, F = "'Archivo','Segoe UI',sans-serif", FC = { verde: ["#e9f7ab", "#aede00"], vermelho: ["#ffb5b1", "#e8130c"], azul: ["#9bd0fb", "#0062b8"], roxo: ["#dfc8f8", "#5f00a5"] };
export const capturarCena = (onde, cena, nome) => barraCaptura(onde, () => ({ canvas: cena.renderer.domElement, renderer: cena.renderer, camera: cena.camera, fundo: ["#1f4db3", "#071231"] }), nome, { marca: MARCA });

/* escreve em linhas centralizadas e devolve o y da próxima linha */
function linhas(x, t, y, tam, cor, peso = 700, larg = 900){
  x.font = `${peso} ${tam}px ${F}`; x.fillStyle = cor; x.textAlign = "center"; let l = ""; const pr = []; String(t).split(" ").forEach(p => { const n = l ? l + " " + p : p; if (x.measureText(n).width > larg && l) { pr.push(l); l = p; } else l = n; }); if (l) pr.push(l);
  pr.forEach(s => { x.fillText(s, L / 2, y); y += tam * 1.25; }); return y;
}
/* olhar() devolve { cena, titulo, placar, carta: { cor, pergunta, texto, linhas }, fim: [frases] } ou null */
export function capturarPartida(onde, olhar, nome){
  const cv = document.createElement("canvas"), x = cv.getContext("2d"); cv.width = cv.height = L;
  return barraCaptura(onde, () => {
    const e = olhar(); if (!e) return null; const g = x.createRadialGradient(L / 2, L * 0.45, 60, L / 2, L * 0.45, L * 0.8); g.addColorStop(0, "#1f4db3"); g.addColorStop(1, "#071231"); x.fillStyle = g; x.fillRect(0, 0, L, L);
    let y = linhas(x, e.titulo, 90, 54, "#ffffff", 800); if (e.placar) y = linhas(x, e.placar, y + 4, 34, "#ffe100", 700, 1000);
    if (e.fim) { y += 60; e.fim.forEach(t => { y = linhas(x, t, y, 46, "#fff") + 14; }); }
    else if (e.carta) { const c = e.carta, [k, b] = FC[c.cor]; x.fillStyle = b; x.beginPath(); x.roundRect(70, y, 940, 960 - y + 14, 44); x.fill(); x.fillStyle = k; x.beginPath(); x.roundRect(78, y + 8, 924, 960 - y - 24, 38); x.fill();
      y = linhas(x, c.pergunta, y + 90, 46, "#10161a", 800, 820); y = linhas(x, c.texto, y + 70, c.texto.length > 14 ? 58 : 130, "#10161a", 600, 860) + 10; c.linhas.forEach(t => { y = linhas(x, t, y, 34, "#10161a", 650, 850) + 6; }); }
    else if (e.cena) { const o = e.cena.renderer.domElement, h = L - y - 70, w = L - 60, s = (o.width > o.height ? h / o.height : Math.min(w / o.width, h / o.height)) || 0, lw = Math.min(o.width, w / s) || 0; if (s && lw) x.drawImage(o, (o.width - lw) / 2, 0, lw, o.height, (L - lw * s) / 2, y + (h - o.height * s) / 2, lw * s, o.height * s); }   // tela deitada: corta as laterais vazias para a roda aparecer grande
    return { canvas: cv, fundo: ["#1f4db3", "#071231"] };
  }, nome, { marca: MARCA });
}
