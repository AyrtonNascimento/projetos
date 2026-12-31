/* OxigenoDados 3D · início: o Ox ao lado do ácido lático (duas funções), nível, áreas, os sete dados do capítulo, famílias e cientistas */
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
import { DADOS as D7, vitrine } from "./dados/dado.js";

/* moléculas que representam cada família */
const FAM = {
  alcool: ["metanol", "etanol", "propan-2-ol", "5-metil-heptan-2-ol"], fenol: ["fenol", "2-metilfenol", "timol"], eter: ["metoximetano", "etoxietano", "metoxibenzeno", "mtbe"],
  aldeido: ["metanal", "etanal", "propanal", "benzaldeido"], cetona: ["propanona", "butanona", "pentan-2-ona", "cicloexanona"],
  acido: ["acido-metanoico", "acido-etanoico", "acido-butanoico", "acido-benzoico"], ester: ["etanoato-de-etila", "etanoato-de-pentila", "butanoato-de-etila", "etanoato-de-octila"],
  sal: ["etanoato-de-sodio", "metanoato-de-sodio", "benzoato-de-sodio", "octadecanoato-de-sodio"], mista: ["acido-latico", "salicilato-de-metila"],
  ref: ["propeno", "hexano", "4-etil-2-metil-heptano", "tolueno"]
};
/* endereço, nome, texto, cor e ícone (24 × 24, só traço). Só o que já existe. */
const AREAS = [
  ["aprender", "Jornada do Oxigênio", "Seis mundos e 16 unidades em oito passos: da cadeia de carbonos aos álcoois, carbonilas, ácidos, ésteres e funções mistas.", "fund", "M4 19V6l8-3 8 3v13l-8 3ZM12 3v18M4 6l8 3 8-3"],
  ["dados", "Jogar os dados", "Os sete dados do capítulo rolando em 3D: monte a molécula, dê o nome e veja em 3D, RA e RV. Com 8 desafios.", "ox", "M5 5h14v14H5ZM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01"],
  ["investigar", "Investigar", "Cinco perguntas: o etanol na água, quem ferve primeiro, os cheiros que somem, o grupo que decide e os ramos da cadeia.", "ox", "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 21 21"],
  ["mundo", "Mundo Real", "Treze temas, da cozinha à usina de etanol, com estudos de caso e tarefas para fazer fora da tela.", "s", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"],
  ["aovivo", "Aula ao vivo", "Entre com o código da aula: perguntas, enquetes, quadro e moléculas montadas em grupo.", "ox", "M4 5h16v11H4ZM9 20h6M12 16v4M10 8.5v4l3.5-2Z"],
  ["turmas", "Turmas", "Entre na turma, veja as tarefas e o que já fez. Professor: crie turmas e acompanhe cada estudante.", "n", "M8.5 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM3 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5M16 6a2.5 2.5 0 1 1 0 5M17 14c2.5.3 4 2.2 4 5"],
  ["moleculas", "Moléculas", "Filtre por grupo, função, fórmula, nível ou aplicação, e abra o modelo 3D com a ficha e os cuidados.", "mix", "M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9ZM12 7l4.3 2.5"],
  ["comparar", "Comparar", "De duas a quatro moléculas lado a lado: álcool, éter, aldeído e ácido com dois carbonos, e quem ferve primeiro.", "fund", "M4 20V10M10 20V4M16 20v-8M21 20H2"],
  ["ra", "Realidade Aumentada", "A molécula sobre a mesa, com cartão impresso, rastreamento ou câmera de fundo.", "ox", "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 8l3.5 2v4L12 16l-3.5-2v-4Z"],
  ["rv", "Realidade Virtual", "Entre na molécula com óculos de celular, visor com navegador ou tela inteira.", "mix", "M3 7h18v10h-6l-3-3-3 3H3ZM7.5 11.5h.01M16.5 11.5h.01"],
  ["cartoes", "Cartões", "QR Code e marcador de RA em PDF, PNG ou folha A4, com o nome da turma.", "s", "M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2v2h-2ZM18 18h2v2h-2Z"]
];
/* os sete dados do Capítulo 11, com as faces das planificações (Apêndices A a G). "↔" = face Escolha.
   Na tela eles aparecem em 3D (vitrine); as faces desta lista desenham a planificação quando não há WebGL. */
const DADOS = [
  ["01", "Indicador", "1 manda jogar o dado 02; 2, o dado 03. Na 3ª etapa: 1 → dado 06, 2 → dado 07.", ["1", "1", "1", "2", "2", "2"], "#5fb7b8"],
  ["02", "Prefixo de 1C a 4C", "met, et, prop e but. A face Escolha deixa o grupo decidir.", ["1C", "2C", "3C", "4C", "↔", "↔"], "#9bc54f"],
  ["03", "Prefixo de 5C a 8C", "pent, hex, hept e oct, também com duas faces Escolha.", ["5C", "6C", "7C", "8C", "↔", "↔"], "#9bc54f"],
  ["04", "Infixo", "an (simples), en (dupla) e in (tripla), duas faces de cada.", ["an", "an", "en", "en", "in", "in"], "#f08a3c"],
  ["05", "Radicais", "Quantos radicais entram na cadeia principal: 1, 2 ou 3.", ["1", "1", "2", "2", "3", "3"], "#e0453c"],
  ["06", "Funções (planificação F)", "Fenóis, aldeídos, ácidos carboxílicos e cetonas, mais duas faces Escolha.", ["Fen", "Ald", "Ác", "Cet", "↔", "↔"], "#e0453c"],
  ["07", "Funções (planificação G)", "Álcool, ésteres, éteres e sais de ácido carboxílico, mais duas faces Escolha.", ["Álc", "Ést", "Éte", "Sal", "↔", "↔"], "#e0453c"]
];
const dado = (faces, cor) => `<svg viewBox="0 0 66 44" aria-hidden="true">${faces.map((f, i) => { const x = 1 + (i % 3) * 22, y = 1 + Math.floor(i / 3) * 22, e = f === "↔"; return `<rect x="${x}" y="${y}" width="20" height="20" rx="4" fill="${e ? "#1b1b1b" : cor}"/><text x="${x + 10}" y="${y + 13.6}" text-anchor="middle" font-size="${f.length > 2 ? 7 : 9.5}" font-weight="800" fill="${e ? "#ff6b6b" : "#fff"}" font-family="Archivo,sans-serif">${f}</text>`; }).join("")}</svg>`;

export function montar(el, ctx){
  const P = ctx.progresso.dados, par = ctx.molecula("acido-latico"), fs = funcoes(par.d2).filter(f => f.f), tem3D = suporta3D(); let palco = null, vivo = true, solta = () => {};
  const conta = g => ctx.D.moleculas.filter(m => m.grupo === g).length;
  const fam = g => `<section class="mundo cat-${GRUPOS[g].cor}" aria-labelledby="fa-${g}"><header><h2 id="fa-${g}">${GRUPOS[g].nome} <small>${GRUPOS[g].grupo}</small></h2><p>${conta(g)} moléculas no catálogo. <a href="#/moleculas/${g}">Ver todas</a></p></header><ul class="mapa solta">${FAM[g].map(id => ctx.molecula(id)).map(m => no(`#/molecula/${m.id}`, m, GRUPOS[g].cor, esc(m.nome), 100, esc(m.iupac.length > 34 ? m.formula : m.iupac))).join("")}</ul></section>`;
  el.innerHTML = `<div class="jor">
  <section class="jor-h"><div><h1>Grupo funcional, estrutura e nomenclatura em jogo.</h1>
      <p class="jor-s">Gire, compare e reconheça álcoois, fenóis, éteres, aldeídos, cetonas, ácidos carboxílicos, ésteres e sais. São ${ctx.D.moleculas.length} moléculas em 3D, em realidade aumentada e virtual, com ficha, cuidados de segurança e cartões para imprimir. A plataforma nasce do jogo dos dados do Capítulo 11.</p>
      ${nivelHTML(P)}
      <p class="linha"><a class="btn pri gr" href="#/moleculas">Explorar as moléculas</a><a class="btn gr" href="#/comparar">Comparar quem ferve primeiro</a></p>
      <p class="linha" data-instalar hidden></p></div>
    <div class="jor-c"><div class="palco3" id="inP">${tem3D ? "" : `<div class="sem-c heroi">${svg2D(par.d2, { destaque: fs, rotulo: "Estrutura do ácido lático, com álcool e ácido carboxílico", maxEsc: 3 })}</div>`}</div>
      <div class="linha jor-b" role="group" aria-label="Funções do ácido lático">${fs.map(f => `<button type="button" class="fn cat-${FUNCOES[f.f].cat}" data-f="${f.f}" aria-pressed="false">${FUNCOES[f.f].nome}</button>`).join("")}</div>
      <p class="heroi-t" id="inTx" aria-live="polite">O Ox apresenta o ácido lático, do iogurte e dos músculos cansados. Ele tem duas funções: toque em cada uma para encontrá-la. <a href="#/molecula/acido-latico">Abrir a ficha</a></p></div></section>
  <section class="jor-p" aria-labelledby="inA"><h2 id="inA">Escolha por onde entrar</h2><ul class="portais">${AREAS.map(([r, t, d, c, p]) => `<li class="cat-${c}"><a href="#/${r}"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${p}"/></svg></i><span><b>${t}</b><small>${d}</small></span></a></li>`).join("")}</ul></section>
  <section class="mundo roletas4" aria-labelledby="inR"><header><h2 id="inR">Os sete dados do jogo</h2><p>No jogo do livro, cada grupo joga os dados e monta a estrutura em três etapas: cadeia, cadeia com radicais e, por fim, o grupo funcional. Os dados abaixo giram para mostrar as faces, que são as das planificações do capítulo. No simulador, eles rolam na mesa, o jogo confere cada montagem e mostra a molécula em 3D, RA e RV.</p><p><a class="btn pri" href="#/dados">🎲 Jogar os dados</a> <a class="btn" href="#/dados/imprimir">🖨️ Imprimir as planificações</a></p></header>
    <ul class="r4">${DADOS.map(([n, t, d, f, c]) => `<li><div class="r4-d">${tem3D ? `<canvas data-dado="d${n}" aria-hidden="true"></canvas>` : dado(f, c)}</div><div class="r4-t"><b>Dado ${n} · ${t}</b><small>${d}</small><span class="r4-f" style="--cor:${c}"><span class="sr">Faces: </span>${[...new Map(D7["d" + n].faces.map(x => [x.r, x])).values()].map(x => `<i${x.escolha ? ' class="esc"' : ""}>${esc(x.r)}</i>`).join(" ")}</span></div></li>`).join("")}</ul>
    <p class="dica">O texto do capítulo fala em 8 dados e divide as funções entre os dados 06 e 07 de outro jeito; as planificações mostram 7. <a href="#/sobre">Veja as correções do capítulo</a>.</p></section>
  ${Object.keys(FAM).map(fam).join("")}
  <section class="mundo quem" aria-labelledby="inC"><h2 id="inC">Quem abriu o caminho</h2><p>Toque em um retrato para ouvir ou ler. A linha do tempo completa está na <a href="#/aprender">Jornada</a>.</p><div class="turma" role="group" aria-label="Cientistas">${CIENTISTAS.map(c => `<button type="button" data-q="${c.id}" aria-pressed="false">${retrato(c, "peq")}<b>${esc(c.nome)}</b></button>`).join("")}</div><div id="inS" class="visita" hidden></div></section></div>`;

  const original = $("#inTx").innerHTML, M = ctx.modelo(par);
  $$(".jor-b .fn", el).forEach(b => b.onclick = () => {
    const on = b.getAttribute("aria-pressed") !== "true", f = FUNCOES[b.dataset.f];
    $$(".jor-b .fn", el).forEach(x => x.setAttribute("aria-pressed", String(on && x === b)));
    $$(".heroi .d2-dest", el).forEach(g => g.classList.toggle("on", on && g.dataset.f === b.dataset.f));
    if (palco) { const y = palco.pivo.rotation.y; palco.mostrar(on ? { ...M, funcoes: M.funcoes.filter(x => x.f === b.dataset.f) } : M, on); palco.pivo.rotation.y = y; palco.reagir("acena"); }
    $("#inTx").innerHTML = on ? `<b>${f.nome} (${f.grupo}).</b> ${f.def}` : original;
  });
  $$("[data-q]", el).forEach(b => b.onclick = () => {
    $$("[data-q]", el).forEach(x => x.setAttribute("aria-pressed", String(x === b))); solta();
    const s = $("#inS"); s.hidden = false; solta = convidado(s, CIENTISTAS.find(c => c.id === b.dataset.q), "", ctx); s.scrollIntoView({ block: "nearest" });
  });
  if (tem3D) import("./palco3d.js").then(({ Palco }) => { if (!vivo) return; palco = new Palco($("#inP"), { rotulo: "Cena 3D: o Ox, um dado verde-azulado de óculos de proteção, ao lado do ácido lático. Arraste para girar." }); palco.mostrar(M); palco.reagir("acena"); }).catch(e => console.error(e));
  preencher(el.querySelector("[data-instalar]"));
  const parar = tem3D ? vitrine($$("[data-dado]", el).map(c => [c, D7[c.dataset.dado]]), () => $$("[data-dado]", el).forEach(c => { const x = DADOS.find(d => "d" + d[0] === c.dataset.dado); c.outerHTML = dado(x[3], x[4]); })) : () => {};
  return { desmontar(){ vivo = false; solta(); parar(); if (palco) palco.destruir(); } };
}
