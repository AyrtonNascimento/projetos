/* Roletas do NOX · rotas e progresso. Etapas 1 a 8: Início, Aprender, Jogar, Simulado, ENEM, Diário de bordo, Sala ao vivo, Turmas, Laboratório, Onde está o NOX?, Cartas, Calcular, Tabela, Professor e Sobre. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { conferir, zerar, conquistas, DISTINTAS, botaoSom, trilha } from "./festa.js";
import { TODAS_ROLETAS } from "./nox/roletas.js";
import { TODAS } from "./nox/extras.js";
import { LAB } from "./nox/bancada.js";
import { COISAS } from "./nox/mundo.js";
import { lerCodigo } from "./nox/oficina.js";
import { lerProva, porId } from "./nox/banco.js";
import { ENEM } from "./nox/enem.js";
import { lerDiario } from "./nox/diario.js";
import { vestir } from "./mascote.js";
import * as OFF from "./offline.js";

export const ID = "roletas_nox", NOME = "Roletas do NOX";
const TITULOS = { inicio: "Início", aprender: "Aprender", jogar: "Jogar", laboratorio: "Laboratório de Eletroquímica", cotidiano: "Onde está o NOX?", cartas: "Cartas", calcular: "Calcular NOX", tabela: "Tabela do NOX", simulado: "Simulado", enem: "Questões do ENEM", diario: "Diário de bordo", manual: "Manual", sala: "Sala ao vivo", turmas: "Turmas", professor: "Professor", sobre: "Sobre e fontes" };
let aqui = "", atual = null, despir = () => {}, pedido = 0, jaAbriu = false;

/* progresso do estudante, salvo na conta: perguntas diferentes já acertadas, partidas, roletas terminadas e o maior baú */
const P = { cartas: [], extras: [], partidas: { j: 0, c: 0, e: 0 }, niveis: [], melhor: 0, unidades: {}, lab: [], achados: [], minhas: [], provas: [], simulados: 0, enem: [], diario: [] };
const lista = x => Array.isArray(x) ? x : [], inteiro = x => Math.max(0, Math.floor(+x) || 0);
const guardadas = (x, ler) => lista(x).slice(0, 12).flatMap(g => { try { return [[ler(g[1]).nome, String(g[1])]]; } catch (e) { return []; } }); // [nome, código], conferidos
/* cópia do progresso nesta aba, para nada se perder: (1) o que foi feito antes de a conta responder (u: 0) se junta ao progresso quando ele chega;
   (2) ao recarregar logo depois de uma mudança, o navegador pode descartar o último envio: por 20 s, a cópia da mesma pessoa vale mais que a do servidor */
const SOLTAS = "roletas_nox_soltas"; const copia = () => { try { return JSON.parse(sessionStorage.getItem(SOLTAS)) || {}; } catch (e) { return {}; } }; { const c = copia(), s = c.u === 0 && c.p || {}; P.diario = lerDiario(s.diario, k => porId.has(k)); P.enem = lista(s.enem).filter(k => ENEM.some(x => x.id === k)); }
const ctx = { mago: null, progresso: { dados: P, veio: false, salvar(){ conferir(P); try { sessionStorage.setItem(SOLTAS, JSON.stringify({ u: this.veio ? GEPTEC_AUTH.usuario.id : 0, t: Date.now(), p: P })); } catch (e) {} if (window.GEPTEC_AUTH) GEPTEC_AUTH.salvarProgresso(ID); } } };

async function rota(){
  const [nome, ...params] = location.hash.replace(/^#\/?/, "").split("/").map(s => { try { return decodeURIComponent(s) || undefined; } catch (e) { return undefined; } });
  const r = aqui = TITULOS[nome] ? nome : "inicio", n = ++pedido, el = $("#conteudo");
  if (atual && atual.desmontar) atual.desmontar(); trilha(r === "inicio" || r === "jogar" ? "menu" : ""); // nas páginas de estudo não há música
  atual = null; despir(); despir = () => {};
  $("#abas").classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false");
  $$("#abas a").forEach(a => a.dataset.r === r ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  document.title = `${TITULOS[r]} · ${NOME}`;
  try {
    const mod = await import(`./${r}.js`); if (n !== pedido) return;
    el.innerHTML = ""; scrollTo(0, 0);
    atual = mod.montar(el, ctx, params) || null; despir = vestir(el, r, ctx);
    if (jaAbriu) el.focus({ preventScroll: true }); jaAbriu = true;
  } catch (e) { console.error(e); if (n === pedido) el.innerHTML = `<p class="vazio">Não foi possível abrir esta página: ${esc(e.message)} <br><a href="#/inicio">Voltar ao início</a></p>`; }
}

$("#menuBt").onclick = () => { const a = $("#abas").classList.toggle("aberto"); $("#menuBt").setAttribute("aria-expanded", String(a)); };
window.NOX_STATS = () => [["Perguntas diferentes acertadas", `${P.cartas.length} de ${DISTINTAS.length}`], ["Perguntas dos temas e dos níveis 4 e 5 acertadas", String(P.extras.length)], ["Partidas terminadas", String(P.partidas.j)], ["Respostas certas", String(P.partidas.c)], ["Respostas erradas", String(P.partidas.e)], ["Maior baú de elétrons", String(P.melhor)], ["Desafios do laboratório", `${P.lab.length} de ${LAB.length}`], ["Situações do dia a dia descobertas", `${P.achados.length} de ${COISAS.length}`], ["Simulados entregues", String(P.simulados)], ["Questões do ENEM acertadas", `${P.enem.length} de ${ENEM.length}`], ["Anotações no diário", String(P.diario.length)], ["Conquistas", `${conquistas(P).filter(m => m.ok).length} de ${conquistas(P).length}`]];
botaoSom($("#somBt")); zerar(P); OFF.iniciar($("#offAviso"));
if (window.GEPTEC_AUTH) GEPTEC_AUTH.progresso(ID, { obter: () => P, aplicar: d => {
  const c = copia(), recente = !ctx.progresso.veio && c.u && c.u === GEPTEC_AUTH.usuario.id && Date.now() - c.t < 20000; if (recente) d = c.p;
  d = d && typeof d === "object" ? d : {}; const q = d.partidas && typeof d.partidas === "object" ? d.partidas : {};
  P.cartas = lista(d.cartas).filter(k => DISTINTAS.includes(k)); P.partidas = { j: inteiro(q.j), c: inteiro(q.c), e: inteiro(q.e) }; P.niveis = lista(d.niveis).filter(x => TODAS_ROLETAS[x]); P.extras = lista(d.extras).filter(k => TODAS.has(k)); P.melhor = inteiro(d.melhor); P.lab = lista(d.lab).filter(k => LAB.includes(k)); P.achados = lista(d.achados).filter(k => COISAS.some(c => c.id === k)); P.minhas = guardadas(d.minhas, lerCodigo); P.provas = guardadas(d.provas, lerProva); P.simulados = inteiro(d.simulados); const antes = ctx.progresso.veio ? { diario: [], enem: [] } : { diario: P.diario, enem: P.enem }; P.enem = [...new Set([...lista(d.enem), ...antes.enem])].filter(k => ENEM.some(x => x.id === k)); P.diario = lerDiario([...antes.diario, ...lista(d.diario)], k => porId.has(k)); ctx.progresso.veio = true; if (recente || antes.diario.length + antes.enem.length) { GEPTEC_AUTH.salvarProgresso(ID); if (!recente) try { sessionStorage.removeItem(SOLTAS); } catch (e) {} } // o que foi escrito antes de a conta chegar se junta ao que já havia
  P.unidades = {}; [1, 2, 3, 4, 5].forEach(k => { const v = Math.min(3, inteiro((d.unidades || {})[k])); if (v) P.unidades[k] = v; }); zerar(P);
  if (aqui === "inicio" || aqui === "professor" || aqui === "diario" || (aqui === "enem" && $("#enS")) || (aqui === "jogar" && P.minhas.length && $("#pjF0")) || (aqui === "sala" && $("#slE") && P.minhas.length + P.provas.length)) rota(); // a conta chegou depois da página: desenha de novo com o progresso certo
} });
window.addEventListener("hashchange", rota); rota();
