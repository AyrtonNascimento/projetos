/* OxiNomes · o nome aberto em partes. partes("propan-2-ol") devolve [["prop", "cad"], ["an", "lig"], ["-", ""], ["2", "pos"], ["-", ""], ["ol", "func"]].
   tocarParte é o exercício de tocar na parte pedida: vale na justificativa da partida, em Aprender e nas fichas. A parte de cálculo não usa DOM. */
export const PAPEL = {
  func: ["Função", "mostra a função"], cad: ["Carbonos", "diz quantos carbonos há em um trecho"], lig: ["Ligações", "“an”: entre os carbonos, só ligações simples. “en”: há uma dupla"],
  pos: ["Posição", "diz em que carbono está o grupo que vem depois"], ramo: ["Ramos", "diz o que está pendurado na cadeia"], anel: ["Anel", "o anel aromático de seis carbonos"] };
const REGRAS = [[/^ácido /, "func"], [/^\d(,\d)*/, "pos"], [/^(met|et|prop|but)(?=ila$)/, "cad"], [/^ila$/, "func"], [/^(met|et)(?=oxi)/, "cad"], [/^oxi/, "func"], [/^(di)?(metil|etil|propil)/, "ramo"], [/^fenol/, "func"], [/^benzeno/, "anel"],
  [/^(met|et|prop|but|pent|hex|hept|oct)(?=an|-)/, "cad"], [/^ano$/, "lig"], [/^(an|en)/, "lig"], [/^(oato|oico|ona|ol|al)/, "func"], [/^( de |-)/, ""]];
export function partes(nome){ const L = []; let r = nome; while (r) { const x = REGRAS.map(([e, p]) => [e.exec(r)?.[0], p]).find(y => y[0]); if (!x) throw new Error(`parte desconhecida: ${r} em ${nome}`); L.push(x); r = r.slice(x[0].length); } return L; }
export const PRE = { met: 1, et: 2, prop: 3, but: 4, pent: 5, hex: 6, hept: 7, oct: 8 };
/* o que no nome mostra cada função */
export const SINAL = {
  alcool: "O final “ol”.", fenol: "A palavra “fenol”.", aldeido: "O final “al”.", cetona: "O final “ona”.",
  acido: "A palavra “ácido” no começo e o final “oico”.", eter: "O “oxi” no meio do nome, como em metoxi e etoxi.", ester: "O final “oato” em uma parte e “ila” na outra." };
export const PEDIDO = { func: "Toque na parte do nome que mostra a função.", cad: "Toque na parte que diz quantos carbonos tem a cadeia principal.", ramo: "Toque na parte que diz o que está pendurado na cadeia.", lig: "Toque na parte que diz o tipo de ligação entre os carbonos." };
/* que perguntas cabem em um nome: a de cadeia não entra em éter e éster, que têm dois trechos, nem em fenol, que tem anel */
export const cabem = (nome, f) => { const P = new Set(partes(nome).map(x => x[1])); return ["func", ...(P.has("cad") && !["eter", "ester"].includes(f) ? ["cad"] : []), ...(P.has("ramo") ? ["ramo"] : []), ...(P.has("lig") && !["eter", "ester"].includes(f) ? ["lig"] : [])]; };
/* desenha o nome em botões. aoAcertar e aoErrar recebem a parte tocada; a primeira tentativa é que conta */
export function tocarParte(el, nome, alvo, { mudo = false, aoTocar } = {}){
  const L = partes(nome); let n = 0;
  el.innerHTML = `<div class="np" role="group" aria-label="Nome ${nome}, em partes">${L.map(([t, p], i) => p ? `<button type="button" data-p="${i}"><b>${t.trim()}</b><small></small></button>${t.endsWith(" ") ? "<i> </i>" : ""}` : `<i>${t}</i>`).join("")}</div>`;
  const B = [...el.querySelectorAll("[data-p]")], abrir = () => B.forEach(b => { const p = L[+b.dataset.p][1]; b.disabled = true; b.classList.toggle("sim", p === alvo); b.querySelector("small").textContent = PAPEL[p][0]; });
  B.forEach(b => { b.onclick = () => { const p = L[+b.dataset.p][1], ok = p === alvo; n++; if (ok || mudo) abrir(); else b.classList.add("nao"); aoTocar(ok, p, n); }; });
  return { abrir };
}
/* a legenda das partes de um nome, sem repetir papel */
export const legenda = nome => { const V = new Map(); for (const [t, p] of partes(nome)) if (p) V.set(p, [...(V.get(p) || []), t.trim()]); return `<dl class="np-l">${[...V].map(([p, T]) => `<div><dt>${T.join(" … ")}</dt><dd><b>${PAPEL[p][0]}:</b> ${PAPEL[p][1]}.</dd></div>`).join("")}</dl>`; };
