/* Roletas Pauling Digital · as seis roletas do jogo físico e o sorteio. Sem DOM.
   Setores, ordem, cores e tamanhos lidos das artes originais, no sentido horário a partir do topo:
   2019 = "Roleta 01" a "Roleta 06" (13/10/2019); 2021 = as cópias refeitas das roletas 05 e 06 (28/07/2021). */
export const GIRE = 0;
const S = (v, ang, cores) => ({ v, ang, cores }), iguais = (vs, t) => vs.map(v => S(v, 360 / vs.length, v === GIRE && t !== "f" ? "x" : t));
export const ROLETAS = [
  { id: "r1", n: 1, nome: "Níveis de energia", curto: "Nível", versoes: { 2019: [S(1, 45, "s"), S(2, 45, "sp"), S(3, 45, "spd"), S(4, 45, "spdf"), S(5, 45, "spdf"), S(6, 45, "spd"), S(7, 45, "sp"), S(GIRE, 45, "x")] },
    sobre: "Sete níveis e um setor “Gire novamente”. As faixas de cor mostram os subníveis que os elementos conhecidos ocupam em cada nível." },
  { id: "r2", n: 2, nome: "Subníveis de energia", curto: "Subnível", versoes: { 2019: ["s", "p", "d", "f", "s", "p", "d", "f"].map(t => S(t, 45, t)) }, sobre: "Cada subnível aparece duas vezes." },
  { id: "r3", n: 3, nome: "Elétrons no subnível s", curto: "Elétrons em s", tipo: "s", versoes: { 2019: iguais([1, 2, 1, 2, 1, 2, 1, 2], "s") }, sobre: "Os números 1 e 2 aparecem quatro vezes cada. O subnível s comporta 2 elétrons." },
  { id: "r4", n: 4, nome: "Elétrons no subnível p", curto: "Elétrons em p", tipo: "p", versoes: { 2019: iguais([1, 2, 3, GIRE, 4, 5, 6, GIRE], "p") }, sobre: "Os números de 1 a 6 e dois setores “Gire novamente”. O subnível p comporta 6 elétrons." },
  { id: "r5", n: 5, nome: "Elétrons no subnível d", curto: "Elétrons em d", tipo: "d", versoes: {
    2019: [[1, 45], [2, 45], [3, 45], [4, 22.5], [5, 22.5], [6, 45], [7, 45], [8, 45], [9, 22.5], [10, 22.5]].map(([v, a]) => S(v, a, "d")), 2021: iguais([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "d") },
    sobre: "Os números de 1 a 10. Na arte de 2019, os setores 4, 5, 9 e 10 têm metade do tamanho dos outros." },
  { id: "r6", n: 6, nome: "Elétrons no subnível f", curto: "Elétrons em f", tipo: "f", versoes: {
    2019: [[1, 45], [2, 22.5], [3, 22.5], [4, 22.5], [5, 22.5], [6, 22.5], [7, 22.5], [8, 45], [9, 22.5], [10, 22.5], [11, 22.5], [12, 22.5], [13, 22.5], [14, 22.5]].map(([v, a]) => S(v, a, "f")),
    2021: iguais([GIRE, 1, 2, 3, 4, 5, 6, 7, GIRE, 8, 9, 10, 11, 12, 13, 14], "f") }, sobre: "Os números de 1 a 14. Na arte de 2019, os setores 1 e 8 têm o dobro do tamanho dos outros." }
];
export const roleta = id => ROLETAS.find(r => r.id === id), daSub = t => ROLETAS.find(r => r.tipo === t);
/* cfg: { versao: "2019" | "2021" | "iguais" | "pesos", pesos: { r1: { "3": 2 } } } */
export const PADRAO = { versao: "2019", pesos: {} };
export const original = cfg => !cfg || cfg.versao === "2019" || cfg.versao === "2021";
export function setores(id, cfg = PADRAO){
  const R = roleta(id), base = R.versoes[cfg.versao] || R.versoes[2019]; let l = base;
  if (cfg.versao === "iguais") l = base.map(s => ({ ...s, ang: 360 / base.length }));
  if (cfg.versao === "pesos") { const w = cfg.pesos[id] || {}, p = base.map(s => ({ ...s, ang: s.ang * Math.max(0, Math.min(9, w[s.v] ?? 1)) })).filter(s => s.ang > 0), t = p.reduce((a, s) => a + s.ang, 0); l = p.some(s => s.v !== GIRE) ? p.map(s => ({ ...s, ang: s.ang / t * 360 })) : base; }
  let a = 0; return l.map((s, i) => { const o = { ...s, i, de: a, ate: a + s.ang }; a += s.ang; return o; });
}
export const chance = (id, v, cfg) => setores(id, cfg).filter(s => s.v === v).reduce((a, s) => a + s.ang, 0) / 360;
export const valores = id => [...new Set(roleta(id).versoes[2019].map(s => s.v))];
/* número de 0 a 360 vindo do gerador criptográfico do navegador: é a posição que para embaixo da seta */
export function angulo(){ const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] / 4294967296 * 360; }
export const noAngulo = (l, x) => l.find(s => x >= s.de && x < s.ate) || l.at(-1);
export function sortear(id, cfg){ const l = setores(id, cfg), x = angulo(); return { x, s: noAngulo(l, x), de: l.length }; }
/* modo demonstração: para no meio de um setor escolhido */
export function forcar(id, v, cfg){ const l = setores(id, cfg).filter(s => s.v === v); if (!l.length) return null; const s = l[Math.floor(angulo() / 360 * l.length)]; return { x: (s.de + s.ate) / 2, s, demo: true }; }
export const rotulo = (id, v) => v === GIRE ? "Gire novamente" : id === "r1" ? `Nível ${v}, camada ${"KLMNOPQ"[v - 1]}` : id === "r2" ? `Subnível ${v}` : `${v} ${v === 1 ? "elétron" : "elétrons"}`;
