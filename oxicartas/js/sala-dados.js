/* OxiCartas · os dados da sala ao vivo. Sem DOM. A pergunta para todos vai pela referência tipo.nível.funções.semente: com ela, cada aparelho monta o mesmo desafio de desafio.js. */
import { desafio } from "./desafio.js"; import { FUNCOES7 } from "./cartas.js"; import { MOL } from "./moleculas.js";
const F = Object.keys(FUNCOES7);
export const TIPOS = [["sorteio", "Sortear o tipo"], ["qual", "Que função é esta?"], ["par", "Achar a estrutura"], ["vida", "Do dia a dia"], ["fora", "Achar a intrusa"], ["erro", "Corrigir o erro"], ["formula", "Ler a fórmula"], ["compara", "Comparar moléculas"]];
export function sorteio(s){ return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function perguntaDe(ref){
  const [tipo, nivel, fs, s] = String(ref).split("."), L = (fs || "").split("-").filter(f => FUNCOES7[f]); if (!TIPOS.some(t => t[0] === tipo) || !L.length || !/^\d+$/.test(s || "")) return null;
  const d = desafio(L, sorteio(+s), +nivel || 1, tipo === "sorteio" ? null : tipo); return { ...d, certa: d.op.findIndex(o => o.ok) };
}
const marca = d => d.t + (d.mostra || d.op.map(o => o.mol || "")).join("|");
/* uma pergunta que ainda não saiu nesta sala; se todas já saíram, repete */
export function novaPergunta({ tipo = "sorteio", nivel = 1, funcoes = F }, usadas = []){
  const ja = new Set(usadas.map(perguntaDe).filter(Boolean).map(marca)); let ref, d; for (let i = 0; i < 60; i++) { ref = `${tipo}.${nivel}.${funcoes.join("-")}.${Math.floor(Math.random() * 1e9)}`; d = perguntaDe(ref); if (!ja.has(marca(d))) break; } return { ref, f: d.f, certa: d.certa, alternativas: d.op.length };
}
export const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
/* as funções da mais difícil para a mais fácil; com menos de 3 respostas, ainda é cedo para dizer */
export const dificeis = f => F.filter(k => f[k]?.[1] >= 3 && f[k][0] / f[k][1] < 0.7).sort((a, b) => f[a][0] / f[a][1] - f[b][0] / f[b][1]);
export const somaF = f => F.reduce((s, k) => f[k] ? [s[0] + f[k][0], s[1] + f[k][1]] : s, [0, 0]);
/* CSV com ponto e vírgula, para abrir direto no Excel em português; aspas e fórmulas são neutralizadas */
const cel = v => { let t = String(v ?? ""); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export function planilha(D){
  const L = [["Nome", ...(D.ngrupos ? ["Equipe"] : []), ...F.flatMap(f => [`${FUNCOES7[f].nome}: acertos`, `${FUNCOES7[f].nome}: respostas`]), "Total de acertos", "Total de respostas", "Partidas jogadas", "Partidas vencidas", "Trocas (função > o que disse)"]];
  D.pessoas.forEach(p => { const [a, t] = somaF(p.f); L.push([p.nome, ...(D.ngrupos ? [p.grupo] : []), ...F.flatMap(f => p.f[f] || [0, 0]), a, t, p.jogos, p.venceu, Object.entries(p.conf).map(([k, n]) => { const [x, y] = k.split(">"); return `${FUNCOES7[x].um} > ${FUNCOES7[y].um} (${n})`; }).join(", ")]); });
  return "\ufeff" + L.map(l => l.map(cel).join(";")).join("\r\n");
}
export const moleculasDe = d => [...new Set([...(d.mostra || []), ...d.op.map(o => o.mol)].filter(k => MOL[k]))];
