/* Roletas do NOX · as roletas criadas pelo professor. A roleta inteira cabe em um código, que vai no link (#/jogar/t.CODIGO): não passa pelo servidor.
   O código pode vir de qualquer pessoa, então tudo é conferido na leitura, e o NOX das fórmulas próprias é sempre recalculado. Sem DOM. */
import { resolver, sinal, nomeDe } from "./quimica.js";
import { monte, escrito } from "./extras.js";
import { divisao, corDaDivisao, NIVEIS, TEMATICAS } from "./roletas.js";

export const cifrar = x => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(x)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const decifrar = t => JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(String(t).replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))));
/* o nome aparece em várias telas de quem recebe o link: sem marcação e com tamanho limitado */
export const limpo = (t, max = 40) => String(t ?? "").replace(/&/g, "e").replace(/['`]/g, "’").replace(/[<>"\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim().slice(0, max);

/* tipo da divisão, letra no código, nome na tela e quanto vale (0: sem pergunta) */
export const TIPOS = [["verde", "v", "Pergunta 1x, verde", 1], ["vermelho", "e", "Pergunta 1x, vermelha", 1], ["azul", "a", "Pergunta 2x, azul", 2], ["roxo", "r", "Pergunta 3x, roxa", 3], ["passa", "p", "Passa a vez", 0], ["gire", "g", "Gire novamente", 0], ["boom", "b", "BOOM", 0]];
export const ASSUNTOS = [["jogo", "Cartas do jogo original"], ...NIVEIS.map(R => [R.id, R.nome]), ...TEMATICAS.map(R => [R.id, R.nome])];
export const MIN = 5, MAX = 8, MAX_PROPRIAS = 20, COR = { 1: "verde", 2: "azul", 3: "roxo" };
export const corDe = corDaDivisao;
const vale = t => TIPOS.find(x => x[0] === t)[3];

/* uma pergunta escrita pelo professor: o programa calcula a resposta, ou recusa a fórmula com uma explicação */
export function elementosDe(f, q = 0){ return [...resolver(f, q).nox].map(([el, v]) => ({ el, v, serve: Number.isInteger(v) && Math.abs(v) <= 7 })); }
export function cartaPropria({ f, el, q = 0, v = 1 }){
  f = String(f || "").replace(/\s/g, ""); if (!Number.isInteger(q) || Math.abs(q) > 4) throw new Error("A carga vai de −4 a +4."); if (!COR[v]) throw new Error("A pergunta vale 1x, 2x ou 3x.");
  const r = resolver(f, q), certa = r.nox.get(el); f = r.f; if (certa === undefined) throw new Error("Escolha um elemento que esteja na fórmula."); if (!Number.isInteger(certa) || Math.abs(certa) > 7) throw new Error(`O NOX daria ${sinal(certa)}, que não está entre os botões do jogo (de −7 a +7, sem frações).`);
  let marcado = r.partes.length < 2; const corpo = f.replace(/([A-Z][a-z]?)(\d*)|([()])(\d*)/g, (_, e, n, p, m) => { const t = (e || p) + (n || m ? `<sub>${n || m}</sub>` : ""); if (e === el && !marcado) { marcado = true; return `<mark>${t}</mark>`; } return t; }) + (q ? `<sup>${Math.abs(q) > 1 ? Math.abs(q) : ""}${q > 0 ? "+" : "−"}</sup>` : "");
  const id = `prof.${f}.${q}.${el}`, { partes, conta, passos, regras, nota, incognita } = r;
  return { id, chave: id, propria: true, cor: COR[v], mult: v, partes, alvo: partes.findIndex(p => p[0] === el), carga: q, el, certa, corpo, texto: escrito(f, q), fala: `${f.replace(/\(/g, " abre parêntese ").replace(/\)/g, " fecha parêntese ").replace(/([A-Z][a-z]?|\d+)/g, "$1 ").replace(/\s+/g, " ").trim()}${q ? `, carga ${Math.abs(q)} ${q > 0 ? "positiva" : "negativa"}` : ""}`, conta: { nox: r.nox, conta, regras, nota, incognita, passos: partes.length > 1 && incognita !== el ? [...passos, `A pergunta é sobre ${el === "Ag" ? "a" : "o"} ${nomeDe(el)}: o NOX é ${sinal(certa)}.`] : passos } };
}

/* as cartas de cada valor. Verde e vermelha do jogo original trazem as mesmas perguntas: entra só a verde */
export function montesDe(M){ const L = {}; for (const v of [1, 2, 3]) L[COR[v]] = [...M.assuntos.flatMap(a => monte(a === "jogo" ? COR[v] : `${a}:${v}`)), ...M.proprias.filter(p => p.v === v).map(cartaPropria)]; return L; }
/* o que falta para a roleta funcionar; lista vazia quer dizer pronta */
export function problemas(M){
  const E = []; if (!limpo(M.nome)) E.push("Dê um nome à roleta."); if (M.setores.length < MIN || M.setores.length > MAX) E.push(`A roda precisa ter de ${MIN} a ${MAX} divisões.`); if (!M.setores.some(vale)) E.push("Ponha pelo menos uma divisão com pergunta.");
  if (!M.assuntos.length && !M.proprias.length) E.push("Escolha um assunto ou escreva uma fórmula sua."); else { const L = montesDe(M); for (const v of [1, 2, 3]) if (M.setores.some(t => vale(t) === v) && !L[COR[v]].length) E.push(`A roda tem divisão ${v}x, mas não há pergunta que valha ${v}x. Escreva uma fórmula ${v}x, escolha um assunto ou troque a divisão.`); }
  return E;
}
export const codigoDe = M => cifrar([1, limpo(M.nome), M.setores.map(t => TIPOS.find(x => x[0] === t)[1]).join(""), M.assuntos, M.proprias.map(p => [p.f, p.el, p.q, p.v])]);
export function lerCodigo(codigo){
  let d; try { if (String(codigo).length > 3000) throw 0; d = decifrar(codigo); } catch (e) { throw new Error("O link desta roleta está incompleto ou foi alterado."); }
  if (!Array.isArray(d) || d[0] !== 1 || typeof d[2] !== "string" || !Array.isArray(d[3]) || !Array.isArray(d[4])) throw new Error("O link desta roleta não é válido.");
  const setores = [...d[2]].map(c => (TIPOS.find(x => x[1] === c) || [])[0]), ids = ASSUNTOS.map(a => a[0]); if (setores.includes(undefined) || d[4].length > MAX_PROPRIAS) throw new Error("O link desta roleta não é válido.");
  const M = { nome: limpo(d[1]), setores, assuntos: ids.filter(a => d[3].includes(a)), proprias: d[4].map(p => { const [f, el, q, v] = Array.isArray(p) ? p : [], c = cartaPropria({ f, el, q, v }); return { f: c.id.split(".")[1], el, q, v }; }) };
  const E = problemas(M); if (E.length) throw new Error(E[0]); return M;
}
/* a roleta no formato que a partida usa */
export function montarRoda(M){
  const nomes = M.assuntos.map(a => ASSUNTOS.find(x => x[0] === a)[1]); if (M.proprias.length) nomes.push(M.proprias.length === 1 ? "uma fórmula do professor" : `${M.proprias.length} fórmulas do professor`);
  return { id: "t." + codigoDe(M), nome: limpo(M.nome), sub: "Roleta do professor", quem: `${nomes.length > 3 ? `${nomes.slice(0, 2).join(", ")} e mais ${nomes.length - 2} assuntos` : nomes.join(", ")}.`, cor: "#ffe100", propria: true, montes: montesDe(M), setores: M.setores.map(t => ({ ...divisao(t), baralho: vale(t) ? COR[vale(t)] : null })) };
}
export const rodaDoCodigo = id => montarRoda(lerCodigo(String(id).replace(/^t\./, "")));
