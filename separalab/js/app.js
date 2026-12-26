/* SeparaLab 360° · rotas, nível de ensino e progresso */
import { $, $$, esc, P, aplicarProgresso, salvar, NIVEIS, NIVEL_CURTO, xpTotal, nivelXp, atualizarChip, medalhas } from "./util.js?v=20261226r";
import { vestir } from "./mascote.js?v=20261226r";
import { ligarFesta, zerar } from "./festa.js?v=20261226r";
import { ligarTutor } from "./tutor.js?v=20261226r";
import { atualizarPesosTurma } from "./pesosturma.js?v=20261226r";
import { capturaAuto } from "./captura.js?v=20261226r";
import * as OFF from "./offline.js?v=20261226r";
ligarTutor(); capturaAuto();
atualizarPesosTurma();
document.addEventListener("geptec:login", () => atualizarPesosTurma(true));
ligarFesta({ xpTotal, nivelXp, medalhas });

const ROTAS = {
  inicio: ["inicio", "Início"], aprender: ["aprender", "Aprender"], materia: ["materia", "Matéria e suas transformações"], substancias: ["substancias", "Substâncias puras e misturas"],
  fases: ["fases", "Fases e Componentes"], propriedades: ["propriedades", "Propriedades físicas aplicadas à separação"], mixbuilder: ["mixbuilder", "MixBuilder"],
  simular: ["simular", "Simular"], transformacoes: ["transformacoes", "Simulador de transformação das fases"], curvas: ["curvas", "Curvas de aquecimento e resfriamento"],
  processos: ["processos", "Processos de separação"], processo: ["processo", "Processo"], comparador: ["comparador", "Comparador de métodos"],
  destilacao: ["destilacao", "Destilação simples guiada"], separaflow: ["separaflow", "SeparaFlow"], missoes: ["separaflow", "Missões científicas"],
  laboratorios: ["laboratorios", "Laboratórios temáticos"], vidrarias: ["vidrarias", "Vidrarias e equipamentos"], quiz: ["quiz", "Quiz"], painel: ["painel", "Painel de aprendizagem"], turmas: ["turmas", "Turmas"], aovivo: ["aovivo", "Aula ao vivo"], cartoes: ["cartoes", "Cartões com QR Code"], diagnostico: ["diagnostico", "Diagnóstico do servidor"], sobre: ["sobre", "Autoria, revisão e requisitos"]
};
/* módulos já publicados; os demais mostram, com honestidade, que ainda estão em preparação */
const PRONTOS = new Set(["cartoes", "diagnostico", "inicio", "aprender", "fases", "mixbuilder", "vidrarias", "sobre", "processos", "processo", "destilacao", "materia", "substancias", "propriedades", "simular", "transformacoes", "curvas", "comparador", "separaflow", "laboratorios", "quiz", "painel", "turmas", "aovivo"]);
let atual = null, pedido = 0, jaAbriu = false, aqui = "", tirar = null;

async function rota(){
  const [nome, ...params] = location.hash.replace(/^#\/?/, "").split("/").map(s => { try { return decodeURIComponent(s) || undefined; } catch (e) { return undefined; } });
  const r = aqui = ROTAS[nome] ? nome : "inicio", n = ++pedido, el = $("#conteudo");
  if (tirar) { tirar(); tirar = null; } if (atual && atual.desmontar) atual.desmontar(); atual = null;
  $("#abas").classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false");
  $$("#abas a").forEach(a => a.dataset.r.split(" ").includes(r) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  document.title = `${ROTAS[r][1]} · SeparaLab 360°`;
  if (OFF.barrar(el, r)) return;
  if (!PRONTOS.has(ROTAS[r][0])) { el.innerHTML = `<h1>${esc(ROTAS[r][1])}</h1><div class="feedback info" role="status">🚧 Esta área ainda está em preparação e será publicada nas próximas etapas do SeparaLab 360°. Nada aqui é simulado ou fictício: quando estiver pronta, ela aparece funcionando.</div><p><a class="bt" href="#/aprender">Ir para o que já está pronto</a></p>`; scrollTo(0, 0); return; }
  try {
    const mod = await import(`./${ROTAS[r][0]}.js?v=20261226r`); if (n !== pedido) return;
    el.innerHTML = ""; scrollTo(0, 0);
    const t = await mod.montar(el, params, r);
    if (n !== pedido) { if (t && t.desmontar) t.desmontar(); return; }
    atual = t || null; if (r !== "inicio") tirar = vestir(el, r);
    if (!P.vistos.includes(r)) { P.vistos.push(r); salvar(); }
    if (jaAbriu) el.focus({ preventScroll: true }); jaAbriu = true;
  } catch (e) { console.error(e); if (n === pedido) el.innerHTML = `<p class="vazio">Não foi possível abrir esta página: ${esc(e.message)}<br><a href="#/inicio">Voltar ao início</a></p>`; }
}
document.addEventListener("sl:trocarNivel", e => trocarNivel(e.detail));
function trocarNivel(n){ if (!NIVEIS[n]) return; P.nivel = n; salvar(); mostrarNivel(); document.dispatchEvent(new Event("sl:nivel")); rota(); }
function mostrarNivel(){ $("#nivelBt").textContent = "🎓 " + NIVEL_CURTO[P.nivel]; $("#nivelBt").setAttribute("aria-label", "Nível de ensino: " + NIVEIS[P.nivel] + ". Trocar."); }
$("#nivelBt").onclick = () => { const ks = Object.keys(NIVEIS), i = ks.indexOf(P.nivel); trocarNivel(ks[(i + 1) % ks.length]); };
$("#menuBt").onclick = () => { const a = $("#abas").classList.toggle("aberto"); $("#menuBt").setAttribute("aria-expanded", String(a)); };
/* tema claro/escuro (respeita o sistema até a pessoa escolher) */
const raiz = document.documentElement, temaSalvo = localStorage.getItem("sl_tema");
if (temaSalvo) raiz.classList.add(temaSalvo);
$("#temaBt").onclick = () => { const escuro = raiz.classList.contains("escuro") || (!raiz.classList.contains("claro") && matchMedia("(prefers-color-scheme: dark)").matches); raiz.classList.remove("escuro", "claro"); const novo = escuro ? "claro" : "escuro"; raiz.classList.add(novo); localStorage.setItem("sl_tema", novo); document.dispatchEvent(new Event("sl:tema")); };

window.SL_STATS = () => { const x = xpTotal(), n = nivelXp(x); const a = Object.keys(P.ativ); return [["Nível de ensino", NIVEIS[P.nivel]], ["XP", String(x)], ["Nível", `${n.n} (${n.nome})`], ["Medalhas", `${medalhas().filter(m => m[3]).length} de 10`], ["FaseChecks feitos", String(a.filter(k => k.startsWith("fasecheck:") || k.startsWith("sistema:")).length)], ["Processos concluídos", String(a.filter(k => k.startsWith("processo:") && P.ativ[k].p >= 60).length)], ["Missões resolvidas", String(a.filter(k => k.startsWith("missao:")).length) + " de 10"]]; };

/* progresso: primeiro o deste aparelho; quando a conta responde, vale o da conta */
try { const l = JSON.parse(localStorage.getItem("sl_local") || "null"); if (l) aplicarProgresso(l); else P.nivel = localStorage.getItem("sl_nivel") || "medio"; } catch (e) {}
mostrarNivel(); atualizarChip(); zerar();
if (window.GEPTEC_AUTH) GEPTEC_AUTH.progresso("separalab", { obter: () => P, aplicar: d => { if (d) { aplicarProgresso(d); zerar(); mostrarNivel(); atualizarChip(); if (["painel", "inicio", "processo", "separaflow", "missoes"].includes(aqui)) rota(); } } });
OFF.iniciar($("#offAviso"));
window.addEventListener("hashchange", rota); rota();
