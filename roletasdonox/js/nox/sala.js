/* Roletas do NOX · de onde vêm as perguntas da sala ao vivo: uma roleta (1 a 4, um tema, t.CODIGO do professor) ou uma prova (p.CODIGO). Sem DOM.
   Na sala todos respondem juntos, então a roda só tem as divisões com pergunta: Passa a vez, Gire novamente e BOOM ficam para a partida. */
import { TODAS_ROLETAS, sortear } from "./roletas.js";
import { lerCodigo, montarRoda, cartaPropria } from "./oficina.js";
import { filtrar, porId, lerProva, daPropria } from "./banco.js";

const VALE = { verde: 1, vermelho: 1, azul: 2, roxo: 3 };
export function fonte(origem){
  origem = String(origem); if (origem.startsWith("p.")) return daProva(lerProva(origem.slice(2)));
  const M = origem.startsWith("t.") ? lerCodigo(origem.slice(2)) : null, R0 = M ? montarRoda(M) : TODAS_ROLETAS[origem]; if (!R0) throw new Error("Esta roleta não existe.");
  let setores = R0.setores.filter(s => s.baralho); while (setores.length < 5) setores = [...setores, ...setores]; // uma roda com poucas divisões fica repetida
  const R = { ...R0, setores }, minhas = M ? M.proprias.map(p => daPropria(cartaPropria(p))) : [], proprias = new Map(minhas.map(x => [x.id, x])), assuntos = M ? M.assuntos : [Number.isInteger(R0.id) ? "jogo" : R0.id];
  const monte = v => [...filtrar(assuntos, [v]), ...minhas.filter(x => x.mult === v)], item = ref => proprias.get(ref) || porId.get(ref) || null;
  return { tipo: "roleta", nome: R0.nome, R, item,
    /* sorteia a divisão e a pergunta, sem repetir. null: todas já saíram */
    proxima(usadas){
      const L = { 1: 0, 2: 0, 3: 0 }; for (const v of [1, 2, 3]) L[v] = monte(v).filter(x => !usadas.includes(x.id)); const pode = setores.flatMap((s, i) => L[VALE[s.tipo]].length ? [i] : []); if (!pode.length) return null;
      const setor = pode[sortear(pode.length)], T = L[VALE[setores[setor].tipo]]; return pronta(T[sortear(T.length)], setor);
    },
    restam: usadas => [...new Set(setores.map(s => VALE[s.tipo]))].reduce((n, v) => n + monte(v).filter(x => !usadas.includes(x.id)).length, 0) };
}
const pronta = (x, setor) => ({ ref: x.id, mult: x.mult, certa: x.certa, alternativas: x.A.length, setor });
function daProva({ nome, questoes }){
  return { tipo: "prova", nome, R: null, item: ref => porId.get(ref) || null, proxima: usadas => { const x = questoes.find(y => !usadas.includes(y.id)); return x ? pronta(x, -1) : null; }, restam: usadas => questoes.filter(x => !usadas.includes(x.id)).length };
}

/* a planilha de quem conduz: uma linha por pessoa, uma coluna por pergunta. O apóstrofo impede que a planilha leia um nome como conta */
const semMarca = t => String(t).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(), celula = t => { t = String(t); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
export function planilha(D, F, grupo){
  const Q = D.perguntas.map(q => { const x = F.item(q.ref); return { ...q, t: x ? semMarca(x.curto || `${x.q} ${x.corpo}`) : q.ref }; }), P = new Map(), l = i => "abcdefgh"[i];
  D.respostas.forEach((r, i) => { const k = r.usuario_id ?? r.nome; if (!P.has(k)) P.set(k, { nome: r.nome, grupo: r.grupo, R: new Map() }); P.get(k).R.set(r.n, r); });
  const G = D.modo === "grupos", linhas = [["Nome", ...(G ? ["Grupo"] : []), "Acertos", "Respondidas", ...Q.map(q => `${q.n}. ${q.t} (certa: ${l(q.certa)})`)]];
  for (const p of P.values()) linhas.push([p.nome, ...(G ? [grupo(p.grupo)] : []), Q.filter(q => p.R.get(q.n)?.resposta === q.certa).length, p.R.size, ...Q.map(q => { const r = p.R.get(q.n); return !r ? "" : `${r.primeira !== null && r.primeira !== r.resposta ? `${l(r.primeira)}, depois ` : ""}${l(r.resposta)}${r.resposta === q.certa ? " (certa)" : ""}`; })]);
  return "\ufeff" + linhas.map(x => x.map(celula).join(";")).join("\r\n");
}
