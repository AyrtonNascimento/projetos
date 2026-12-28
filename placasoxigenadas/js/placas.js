/* PlacasLab 3D · página Placas. #/placas (conhecer), #/placas/<id da placa>, #/placas/kit, poster, estruturas, grupos e tabela (imprimir).
   A partida (montar o nome com as placas) é a Etapa 2: aqui ainda não há jogo, e a página diz isso. */
import { $, $$, esc, toast, msgErro } from "../../geometriamolecular/js/util.js";
import { baixar } from "../../zip.js?v=1";
import { PLACAS, TIPOS, placaPorId, placaSVG, rotulo } from "./placas/desenho.js";
import * as F from "./placas/folhas.js";

const ABAS = { conhecer: "Conhecer", kit: "Kit completo", poster: "Pôster", estruturas: "Estruturas", grupos: "Grupos", tabela: "Tabela" };
const FOLHAS = {
  kit: [D => F.kit(), "As 45 placas do jogo e 3 em branco, em oito folhas A4 com seis placas cada. Cada lado do hexágono tem 4,7 cm. Imprima em papel grosso, em tamanho real (100%), e recorte pela borda."],
  poster: [D => F.poster(), "As placas principais numa folha só, na proporção 3:4, para o mural ou para o slide. Baixe em PDF, em imagem (PNG) ou em vetor (SVG), que aumenta sem perder qualidade."],
  estruturas: [D => F.estruturas(D), "As 18 estruturas que os grupos vão nomear, sem o nome. A numeração é a do arquivo do jogo."],
  grupos: [D => F.grupos(), "Uma placa para identificar cada grupo, de A a J, com as cores do material do jogo."],
  tabela: [D => F.tabela(), "Cada linha é uma estrutura. O grupo escreve o prefixo, o infixo, o sufixo, o radical, o nome e a função."]
};
/* moléculas do catálogo que servem de exemplo para a placa */
function exemplos(p, D){
  const M = D.moleculas, por = f => M.filter(f).slice(0, 6);
  if (p.f) return por(m => m.funcoes.includes(p.f));
  if (p.n) return por(m => m.nC === p.n);
  if (p.tipo === "infixo") { const o = { AN: 1, EN: 2 }[p.t]; return o ? por(m => { const C = m.d2.ligacoes.filter(l => m.d2.atomos[l.a].el === "C" && m.d2.atomos[l.b].el === "C"), d = C.some(l => l.ordem === 2); return m.cadeia[0] === "aberta" && C.length && (o === 2 ? d : !d); }) : []; }
  return [];
}
const PAR = { carbono: "prefixo", prefixo: "carbono" };
function explica(p, D){
  const ex = exemplos(p, D), par = PAR[p.tipo] && PLACAS.find(x => x.tipo === PAR[p.tipo] && x.n === p.n), irma = p.f && PLACAS.find(x => x.f === p.f && x !== p);
  const t = p.tipo === "carbono" ? `A cadeia principal tem ${p.n} ${p.n > 1 ? "carbonos" : "carbono"}. O nome começa com o prefixo ${PLACAS.find(x => x.tipo === "prefixo" && x.n === p.n).t}.` : p.tipo === "prefixo" ? `${p.t} quer dizer ${p.n} ${p.n > 1 ? "carbonos" : "carbono"} na cadeia principal.${p.n > 10 ? " O kit não tem a placa de carbono correspondente: ela vai só até 10C." : ""}` : p.x;
  const lado = par || irma;
  return `<div class="pl-ver">${placaSVG(p, "gde")}<div><h3>${esc(p.t)}</h3><p>${t}</p>${lado ? `<p>Combina com: <button type="button" class="btn peq" data-pl="${lado.id}">${esc(lado.t)}</button></p>` : ""}${ex.length ? `<p class="pl-ex"><b>Exemplos em 3D:</b> ${ex.map(m => `<a class="btn peq" href="#/molecula/${m.id}">${esc(m.nome)}</a>`).join(" ")}</p>` : `<p class="dica">O catálogo ainda não tem molécula com esta placa.</p>`}</div></div>`;
}

export function montar(el, ctx, [qual = "conhecer"]){
  const D = ctx.D, placa = placaPorId(qual), aba = placa ? "conhecer" : ABAS[qual] ? qual : "conhecer"; let vivo = true; const urls = [];
  el.innerHTML = `<div class="cab"><h1>As placas do jogo</h1><p>São nove funções, dez placas de carbonos, doze prefixos, cinco infixos e nove terminações. Conheça cada uma e imprima o jogo para a turma.</p></div>
  <nav class="cats" aria-label="Partes do jogo de placas">${Object.entries(ABAS).map(([k, t]) => `<a class="fn pl-aba" href="#/placas${k === "conhecer" ? "" : "/" + k}" ${k === aba ? `aria-current="page"` : ""}>${t}</a>`).join("")}</nav><div id="plC"></div>`;
  const C = $("#plC");
  if (aba === "conhecer") {
    C.innerHTML = `<div class="painel" id="plV" role="region" aria-live="polite" aria-label="Placa escolhida" tabindex="-1">${explica(placa || placaPorId("f-alcool"), D)}</div>
    ${Object.entries(TIPOS).map(([k, [t, d]]) => `<section class="pl-sec" aria-labelledby="pt-${k}"><h2 id="pt-${k}">${t}</h2><p>${d}</p><ul class="pl-g">${PLACAS.filter(p => p.tipo === k).map(p => `<li><button type="button" data-pl="${p.id}" aria-label="${esc(rotulo(p))}. Ver explicação">${placaSVG(p)}</button></li>`).join("")}</ul></section>`).join("")}
    <p class="jor-nota">Aqui você conhece e imprime as placas. A partida na tela, com conferência do nome, ainda não existe: é a próxima etapa.</p>`;
    const marca = id => $$(".pl-g [data-pl]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.pl === id))); marca((placa || placaPorId("f-alcool")).id);
    el.addEventListener("click", clique);
    function clique(e){ const b = e.target.closest("[data-pl]"); if (!b) return; const v = $("#plV"); v.innerHTML = explica(placaPorId(b.dataset.pl), D); marca(b.dataset.pl); if (!b.closest("#plV")) { v.focus({ preventScroll: true }); v.scrollIntoView({ block: "center", behavior: document.documentElement.classList.contains("qo-calmo") ? "auto" : "smooth" }); } else v.focus({ preventScroll: true }); }
    return { desmontar(){ vivo = false; el.removeEventListener("click", clique); } };
  }
  const [gerar, desc] = FOLHAS[aba], L = gerar(D), arq = `placaslab-${aba}`;
  C.innerHTML = `<section class="painel"><p>${desc}</p><p class="linha"><button type="button" class="btn pri" data-a="pdf">Baixar PDF</button><button type="button" class="btn" data-a="imp">Imprimir</button>${aba === "poster" ? `<button type="button" class="btn" data-a="png">Baixar PNG</button><button type="button" class="btn" data-a="svg">Baixar SVG</button>` : ""}</p><p class="dica" role="status" id="plM"></p></section>
  <div class="folhas${aba === "poster" || aba === "tabela" ? " uma" : ""}">${L.map(f => `<figure>${f.svg}<figcaption>${esc(f.nome)}</figcaption></figure>`).join("")}</div>`;
  const msg = t => { if (vivo) $("#plM").textContent = t; }, fazPDF = () => F.pdf(L, (i, n) => msg(`Preparando a folha ${i} de ${n}…`));
  const A = {
    async pdf(){ baixar(await fazPDF(), arq + ".pdf"); },
    async imp(){ const j = window.open("", "_blank"); if (!j) return toast("O navegador bloqueou a janela de impressão. Baixe o PDF e imprima por ele.", "erro"); j.document.write("<p>Preparando a impressão…</p>"); try { const u = URL.createObjectURL(await fazPDF()); urls.push(u); j.location.href = u; } catch (e) { j.close(); throw e; } },
    async png(){ baixar((await F.rasterizar(L[0], 300, "image/png")).blob, arq + ".png"); },
    async svg(){ baixar(new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n`, L[0].svg], { type: "image/svg+xml" }), arq + ".svg"); }
  };
  $$("[data-a]", el).forEach(b => b.onclick = async () => { b.disabled = true; try { await A[b.dataset.a](); msg("Pronto. Na impressão, escolha tamanho real (100%)."); } catch (e) { msg(""); msgErro(e); } b.disabled = false; });
  return { desmontar(){ vivo = false; setTimeout(() => urls.forEach(u => URL.revokeObjectURL(u)), 60000); } };
}
