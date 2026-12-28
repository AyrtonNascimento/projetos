/* OxigenoDados 3D · as funções do motor do OrganiLab mais o sal de ácido carboxílico, que o Capítulo 11 põe no dado
   das funções oxigenadas (modo legado). O motor trata só moléculas: o sal entra aqui só para nomes e etiquetas. */
import { FUNCOES as BASE, funcoes as funcoesBase } from "../../organica/js/estrutura.js";
import { props as propsBase } from "../../organica/js/propriedades.js";
/* polaridade e forças: o motor trata só moléculas, e o sal é iônico */
export const props = m => m.funcoes.includes("sal") ? { ...propsBase(m), polaridade: "composto iônico (tem cargas inteiras, não só polos)", forcas: "atração entre o íon carboxilato e o íon do metal (ligação iônica)", lh: "não entre os próprios íons; os oxigênios recebem ligações de hidrogênio da água", reacoes: "com um ácido forte, volta a ser o ácido carboxílico" } : propsBase(m);
export const FUNCOES = { ...BASE, sal: { nome: "Sal de ácido carboxílico", plural: "Sais de ácido carboxílico", cat: "ox", grupo: "–COO⁻ M⁺", prioridade: null, sufixo: "…oato de (metal)", prefixo: "—",
  def: "O hidrogênio da carboxila de um ácido é trocado por um metal, como o sódio. É um composto iônico; muitos livros o estudam com as funções oxigenadas." } };

/* funcoes() do motor, mais o sal: um carbono com dois oxigênios, um deles sem outra ligação nem H (o O⁻), e um metal (Na, K) solto.
   Vale para o desenho 2D (com cargas) e para o 3D (com hidrogênios). Os átomos do sal saem da lista de "fora das funções". */
const METAL = new Set(["Na", "K"]);
export function funcoes(e){
  const met = e.atomos.map((a, i) => METAL.has(a.el) ? i : -1).filter(i => i >= 0);
  if (!met.length) return funcoesBase(e);
  const viz = e.atomos.map(() => []);
  e.ligacoes.forEach(l => { viz[l.a].push(l.b); viz[l.b].push(l.a); });
  const sais = [];
  e.atomos.forEach((a, c) => {
    if (a.el !== "C") return;
    const os = viz[c].filter(j => e.atomos[j].el === "O");
    const solto = os.find(j => viz[j].length === 1);
    if (os.length === 2 && solto !== undefined && os.every(j => viz[j].every(k => k === c)))
      sais.push({ f: "sal", atomos: [c, ...os, ...met], centro: c });
  });
  if (!sais.length) return funcoesBase(e);
  const usados = new Set(sais.flatMap(s => s.atomos));
  return funcoesBase(e).filter(f => f.f || !f.atomos.some(i => usados.has(i))).concat(sais);
}
