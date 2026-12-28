/* PlacasLab 3D · início: a Hexa ao lado do etanoato de etila (estrutura 13 do jogo), nível, áreas, as placas que dão o nome, famílias e cientistas */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { FUNCOES, funcoes } from "./funcoes.js";
import { svg2D } from "../../organica/js/desenho2d.js";
import { suporta3D } from "./molecula.js";
import { GRUPOS } from "./biblioteca.js";
import { CIENTISTAS } from "./conteudo/cientistas.js";
import { retrato } from "./retrato.js";
import { convidado } from "./mascote.js";
import { no, nivelHTML } from "./mapa.js";
import { preencher } from "./offline.js";
import { PLACAS, TIPOS, placaPorId, placaSVG } from "./placas/desenho.js";

/* endereço, nome, texto, cor e ícone (24 × 24, só traço). Só o que já existe. */
const AREAS = [
  ["jogar", "Jogar com as placas", "Uma estrutura é sorteada e você escolhe as placas do nome. Sozinho, com a turma toda ou em até dez grupos.", "acido", "M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5ZM10 8.5l5.5 3.5L10 15.5Z"],
  ["placas", "As placas do jogo", "Toque em cada placa para saber o que ela diz, com qual ela combina e em que moléculas aparece.", "eter", "M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5ZM8 9h8M8 13h5"],
  ["placas/kit", "Imprimir o jogo", "Kit de 48 placas em oito folhas A4, pôster, as 18 estruturas, placas dos grupos e tabela de respostas.", "cetona", "M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7Z"],
  ["moleculas", "Moléculas", "As 18 estruturas do jogo e 12 exemplos do Aprender do OrganiLab, com modelo 3D, ficha e cuidados.", "aldeido", "M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9ZM12 7l4.3 2.5"],
  ["comparar", "Comparar", "De duas a quatro moléculas lado a lado: álcool, aldeído e ácido com dois carbonos, e quem ferve primeiro.", "fenol", "M4 20V10M10 20V4M16 20v-8M21 20H2"],
  ["ra", "Realidade Aumentada", "A molécula sobre a mesa, com cartão impresso, rastreamento ou câmera de fundo.", "alcool", "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 8l3.5 2v4L12 16l-3.5-2v-4Z"],
  ["rv", "Realidade Virtual", "Entre na molécula com óculos de celular, visor com navegador ou tela inteira.", "ester", "M3 7h18v10h-6l-3-3-3 3H3ZM7.5 11.5h.01M16.5 11.5h.01"],
  ["cartoes", "Cartões", "QR Code e marcador de RA em PDF, PNG ou folha A4, com o nome da turma.", "sal", "M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2v2h-2ZM18 18h2v2h-2Z"]
];
/* o nome da estrutura 13 (etanoato de etila), placa por placa */
const NOME = [["p-et", "ET", "dois carbonos do lado do C=O"], ["i-an", "AN", "só ligações simples"], ["t-oato", "OATO DE … ILA", "terminação do éster"], ["p-et", "ET", "dois carbonos do lado do oxigênio"]];
const VITRINE = { funcao: ["f-alcool", "f-acido", "f-ester"], carbono: ["c-1", "c-4", "c-10"], prefixo: ["p-met", "p-but", "p-dec"], infixo: ["i-an", "i-en", "i-in"], final: ["t-ol", "t-ona", "t-al"] };

export function montar(el, ctx){
  const P = ctx.progresso.dados, par = ctx.molecula("etanoato-de-etila"), fs = funcoes(par.d2).filter(f => f.f), tem3D = suporta3D(); let palco = null, vivo = true, solta = () => {};
  const doGrupo = g => ctx.D.moleculas.filter(m => m.grupo === g), kit = ctx.D.moleculas.filter(m => m.est).length;
  const fam = g => { const L = doGrupo(g); return L.length ? `<section class="mundo cat-${GRUPOS[g].cor}" aria-labelledby="fa-${g}"><header><h2 id="fa-${g}">${GRUPOS[g].nome} <span class="fam-t">${GRUPOS[g].grupo}</span></h2><p>${L.length} ${L.length > 1 ? "moléculas" : "molécula"} no catálogo. <a href="#/moleculas/${g}">Ver na biblioteca</a></p></header><ul class="mapa solta">${L.slice(0, 4).map(m => no(`#/molecula/${m.id}`, m, GRUPOS[g].cor, esc(m.nome), 100, m.est ? `estrutura ${m.est} do jogo` : m.formula)).join("")}</ul></section>` : ""; };
  el.innerHTML = `<div class="jor">
  <section class="jor-h"><div><h1>Junte as placas e dê nome à molécula.</h1>
      <p class="jor-s">Carbonos, prefixos, infixos e terminações: cada placa é um pedaço do nome. Conheça as ${PLACAS.filter(p => p.tipo !== "vazia").length} placas do Jogo de Placas das Funções Oxigenadas, imprima o jogo para a turma e gire as ${ctx.D.moleculas.length} moléculas em 3D, em realidade aumentada e virtual.</p>
      ${nivelHTML(P)}
      <p class="linha"><a class="btn pri gr" href="#/jogar">Jogar</a><a class="btn gr" href="#/placas">Conhecer as placas</a><a class="btn gr" href="#/placas/kit">Imprimir o jogo</a></p>
      <p class="linha" data-instalar hidden></p></div>
    <div class="jor-c"><div class="palco3" id="inP">${tem3D ? "" : `<div class="sem-c heroi">${svg2D(par.d2, { destaque: fs, rotulo: "Estrutura do etanoato de etila, um éster", maxEsc: 3 })}</div>`}</div>
      <div class="linha jor-b" role="group" aria-label="Função do etanoato de etila">${fs.map(f => `<button type="button" class="fn cat-${f.f}" data-f="${f.f}" aria-pressed="false">Onde está o ${FUNCOES[f.f].nome.toLowerCase()}?</button>`).join("")}</div>
      <p class="heroi-t" id="inTx" aria-live="polite">A Hexa apresenta o etanoato de etila, do removedor de esmalte. É a estrutura 13 do jogo. <a href="#/molecula/etanoato-de-etila">Abrir a ficha</a></p></div></section>
  <section class="mundo cat-eter" aria-labelledby="inN"><header><h2 id="inN">Como as placas viram um nome</h2><p>O etanoato de etila, placa por placa. A placa OATO leva duas partes: uma para cada lado do oxigênio.</p></header>
    <ol class="nome-pl">${NOME.map(([id, t, d]) => `<li>${placaSVG(placaPorId(id))}<b>${t}</b>${d}</li>`).join("")}</ol><p class="heroi-t" style="min-height:0"><b>ET + AN + OATO DE ET + ILA = etanoato de etila</b></p></section>
  <section class="jor-p" aria-labelledby="inA"><h2 id="inA">Escolha por onde entrar</h2><ul class="portais">${AREAS.map(([r, t, d, c, p]) => `<li class="cat-${c}"><a href="#/${r}"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${p}"/></svg></i><span><b>${t}</b><small>${d}</small></span></a></li>`).join("")}</ul></section>
  <section class="mundo" aria-labelledby="inR"><header><h2 id="inR">Os cinco tipos de placa</h2><p>Toque em uma placa para ver o que ela diz.</p></header>
    ${Object.entries(TIPOS).map(([k, [t, d]]) => `<div class="pl-tipo"><p><b>${t}</b><small>${d}</small></p><ul class="pl-g">${VITRINE[k].map(id => `<li><a href="#/placas/${id}">${placaSVG(placaPorId(id))}</a></li>`).join("")}</ul></div>`).join("")}
    <p class="jor-nota">O jogo tem ${kit} estruturas para nomear. <a href="#/jogar">Jogue na tela</a> ou com as <a href="#/placas/kit">placas impressas</a>.</p></section>
  ${Object.keys(GRUPOS).map(fam).join("")}
  <section class="mundo quem" aria-labelledby="inC"><h2 id="inC">Quem abriu o caminho</h2><p>Toque em um retrato para ouvir ou ler.</p><div class="turma" role="group" aria-label="Cientistas">${CIENTISTAS.map(c => `<button type="button" data-q="${c.id}" aria-pressed="false">${retrato(c, "peq")}<b>${esc(c.nome)}</b></button>`).join("")}</div><div id="inS" class="visita" hidden></div></section></div>`;

  const original = $("#inTx").innerHTML, M = ctx.modelo(par);
  $$(".jor-b .fn", el).forEach(b => b.onclick = () => {
    const on = b.getAttribute("aria-pressed") !== "true", f = FUNCOES[b.dataset.f];
    b.setAttribute("aria-pressed", String(on)); $$(".heroi .d2-dest", el).forEach(g => g.classList.toggle("on", on && g.dataset.f === b.dataset.f));
    if (palco) { const y = palco.pivo.rotation.y; palco.mostrar(M, on); palco.pivo.rotation.y = y; palco.reagir("acena"); }
    $("#inTx").innerHTML = on ? `<b>${f.nome} (${f.grupo}).</b> ${f.def}` : original;
  });
  $$("[data-q]", el).forEach(b => b.onclick = () => {
    $$("[data-q]", el).forEach(x => x.setAttribute("aria-pressed", String(x === b))); solta();
    const s = $("#inS"); s.hidden = false; solta = convidado(s, CIENTISTAS.find(c => c.id === b.dataset.q), "", ctx); s.scrollIntoView({ block: "nearest" });
  });
  if (tem3D) import("./palco3d.js").then(({ Palco }) => { if (!vivo) return; palco = new Palco($("#inP"), { rotulo: "Cena 3D: a Hexa, uma placa hexagonal cor de ameixa de óculos de proteção, ao lado do etanoato de etila. Arraste para girar." }); palco.mostrar(M); palco.reagir("acena"); }).catch(e => console.error(e));
  preencher(el.querySelector("[data-instalar]"));
  return { desmontar(){ vivo = false; solta(); if (palco) palco.destruir(); } };
}
