/* Roletas do NOX · ponte: abre uma área das Roletas (laboratório, dia a dia, tabela, calculadora, simulado, ENEM, diário, professor) dentro de outro jogo de NOX.
   O jogo anfitrião guarda o progresso da área em P.rn. O que ele não tem (sala, turmas, roletas) abre nas Roletas do NOX. */
import { lerProva, porId } from "./nox/banco.js"; import { lerDiario } from "./nox/diario.js"; import { LAB } from "./nox/bancada.js"; import { COISAS } from "./nox/mundo.js"; import { ENEM } from "./nox/enem.js"; import { somDaCasa } from "./festa.js"; import { marcar } from "./cap.js";
export { LAB, COISAS, ENEM };
export const AREAS = { laboratorio: "Laboratório de Eletroquímica", cotidiano: "Onde está o NOX?", calcular: "Calcular o NOX", tabela: "Tabela do NOX", simulado: "Simulado", enem: "Questões do ENEM", diario: "Diário de bordo", professor: "Professor" };
const lista = x => Array.isArray(x) ? x : [];
/* o que veio da conta, conferido: chave que não existe mais sai */
export function lerRn(d){
  d = d && typeof d === "object" && !Array.isArray(d) ? d : {}; const so = (x, L) => [...new Set(lista(x))].filter(k => L.includes(k));
  return { cartas: [], extras: [], partidas: { j: 0, c: 0, e: 0 }, niveis: [], melhor: 0, unidades: {}, minhas: [], lab: so(d.lab, LAB), achados: so(d.achados, COISAS.map(c => c.id)), enem: so(d.enem, ENEM.map(x => x.id)), simulados: Math.max(0, Math.floor(+d.simulados) || 0), provas: lista(d.provas).slice(0, 12).flatMap(g => { try { return [[lerProva(g[1]).nome, String(g[1])]]; } catch (e) { return []; } }), diario: lerDiario(d.diario, k => porId.has(k)) };
}
export const guardarRn = P => ({ lab: P.lab, achados: P.achados, enem: P.enem, simulados: P.simulados, provas: P.provas, diario: P.diario });
let estilo = null;
function vestirCss(){ return estilo = estilo || new Promise(ok => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = new URL("../css/ponte.css?v=1", import.meta.url); l.onload = l.onerror = ok; document.head.append(l); }); }

/* op: { P: progresso da área (lerRn), salvar(), som(): ligado?, nome, rotas: rotas do anfitrião, troca: { rota das Roletas: rota da casa }, mago, casa: { sub, aula: [html] } } */
export async function abrirArea(area, el, par, op){
  const [m] = await Promise.all([import(`./${area}.js`), vestirCss()]), d = document.createElement("div"); d.className = "rn"; el.append(d); somDaCasa(op.som()); marcar(op.nome);
  const ligar = n => (n.querySelectorAll ? [n, ...n.querySelectorAll("a[href^='#/']")] : []).forEach(a => { const h = a.getAttribute?.("href"); if (!h || !h.startsWith("#/")) return; const [r, ...resto] = h.slice(2).split("/"), t = op.troca?.[r]; if (t) a.setAttribute("href", ["#", t, ...resto].join("/")); else if (!op.rotas.includes(r) || (r === "jogar" && resto.length)) { a.setAttribute("href", "../roletasdonox/" + h); if (!/Roletas/.test(a.textContent)) a.insertAdjacentHTML("beforeend", ' <span class="fora">(nas Roletas do NOX)</span>'); } });
  const olho = new MutationObserver(L => L.forEach(x => x.addedNodes.forEach(n => { if (n.nodeType === 1) ligar(n); }))); olho.observe(d, { childList: true, subtree: true });
  const folha = new MutationObserver(L => L.forEach(x => x.addedNodes.forEach(n => { if (n.nodeType === 1 && /\b(im-d|xr-ov|rv-ov|db-j)\b/.test(n.className)) n.classList.add("rn"); }))); folha.observe(document.body, { childList: true }); // janelas que as áreas abrem fora da página
  const ctx = { mago: op.mago || null, casa: op.casa || null, progresso: { dados: op.P, veio: true, salvar: op.salvar } }, t = m.montar(d, ctx, par) || null; ligar(d);
  const muda = () => somDaCasa(op.som()); if (op.evento) document.addEventListener(op.evento, muda);
  return { ctx, desmontar(){ if (op.evento) document.removeEventListener(op.evento, muda); olho.disconnect(); folha.disconnect(); t?.desmontar?.(); } };
}
