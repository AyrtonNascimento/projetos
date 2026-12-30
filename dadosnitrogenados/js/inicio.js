/* NitrogenoDados 3D · início: o Nitrogeninho ao lado do paracetamol (questão 2 do capítulo), nível, áreas, os seis dados, famílias e cientistas */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { FUNCOES, funcoes } from "../../organica/js/estrutura.js";
import { svg2D } from "../../organica/js/desenho2d.js";
import { suporta3D } from "./molecula.js";
import { GRUPOS } from "./biblioteca.js";
import { CIENTISTAS } from "./conteudo/cientistas.js";
import { retrato } from "./retrato.js";
import { convidado } from "./mascote.js";
import { no, nivelHTML } from "./mapa.js";
import { preencher } from "./offline.js";
import { DADOS as D6, vitrine } from "./dados/dado.js";
import { faceSVG, tinta } from "./dados/faces.js";

/* moléculas que representam cada família */
const FAM = {
  amina: ["metanamina", "dimetilamina", "trimetilamina", "anilina"], amida: ["acetamida", "propanamida", "ureia", "dmf"],
  nitrila: ["acetonitrila", "propanonitrila", "acrilonitrila", "benzonitrila"], nitro: ["nitrometano", "1-nitropropano", "4-metil-1-nitropentano", "nitrobenzeno"],
  mista: ["fenilefrina", "paracetamol", "perindopril", "dmt", "nicotina", "cafeina"]
};
/* endereço, nome, texto, cor e ícone (24 × 24, só traço). Só o que já existe. */
const AREAS = [
  ["aprender", "Jornada do Nitrogênio", "Seis mundos e 15 unidades em oito passos: da cadeia de carbonos às aminas, amidas, nitrilas, nitrocompostos e funções mistas.", "fund", "M4 19V6l8-3 8 3v13l-8 3ZM12 3v18M4 6l8 3 8-3"],
  ["dados", "Jogar os dados", "Os seis dados rolando em 3D: monte a molécula, dê o nome e veja em 3D, RA e RV. Com 8 desafios.", "n", "M5 5h14v14H5ZM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01"],
  ["investigar", "Investigar", "Cinco perguntas: o limão no peixe, a classe das aminas, a troca do grupo, os cheiros e a conta do adubo.", "n", "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 21 21"],
  ["mundo", "Mundo Real", "Onze temas, da casa de farinha ao consultório, com estudos de caso e tarefas para fazer fora da tela.", "s", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"],
  ["moleculas", "Moléculas", "Filtre por grupo, função, fórmula, nível ou aplicação, e abra o modelo 3D com a ficha e os cuidados.", "mix", "M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9ZM12 7l4.3 2.5"],
  ["comparar", "Comparar", "De duas a quatro moléculas lado a lado: amina, amida, nitrila e nitro com o mesmo número de carbonos.", "fund", "M4 20V10M10 20V4M16 20v-8M21 20H2"],
  ["ra", "Realidade Aumentada", "A molécula sobre a mesa, com cartão impresso, rastreamento ou câmera de fundo.", "n", "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 8l3.5 2v4L12 16l-3.5-2v-4Z"],
  ["rv", "Realidade Virtual", "Entre na molécula com óculos de celular, visor com navegador ou tela inteira.", "mix", "M3 7h18v10h-6l-3-3-3 3H3ZM7.5 11.5h.01M16.5 11.5h.01"],
  ["cartoes", "Cartões", "QR Code e marcador de RA em PDF, PNG ou folha A4, com o nome da turma.", "s", "M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2v2h-2ZM18 18h2v2h-2Z"]
];
/* os seis dados. Na tela eles aparecem em 3D (vitrine); sem WebGL, as faces aparecem desenhadas. */
const DADOS = [
  ["01", "Indicador", "1 manda jogar o dado 02; 2, o dado 03."],
  ["02", "Prefixo de 1C a 4C", "met, et, prop e but. A face Escolha deixa o grupo decidir."],
  ["03", "Prefixo de 5C a 8C", "pent, hex, hept e oct, também com duas faces Escolha."],
  ["04", "Infixo", "an (simples), en (dupla) e in (tripla), duas faces de cada."],
  ["05", "Radicais", "Quantos radicais entram na cadeia principal: 1, 2 ou 3."],
  ["06", "Função nitrogenada", "Aminas, amidas, nitrocompostos e nitrilas, mais duas faces Escolha."]
];
const dado = n => `<svg viewBox="0 0 306 204" aria-hidden="true">${D6["d" + n].faces.map((f, i) => faceSVG(f, 1 + (i % 3) * 102, 1 + Math.floor(i / 3) * 102)).join("")}</svg>`;

export function montar(el, ctx){
  const P = ctx.progresso.dados, par = ctx.molecula("paracetamol"), fs = funcoes(par.d2).filter(f => f.f), tem3D = suporta3D(); let palco = null, vivo = true, solta = () => {};
  const conta = g => ctx.D.moleculas.filter(m => m.grupo === g).length;
  const fam = g => `<section class="mundo cat-${GRUPOS[g].cor}" aria-labelledby="fa-${g}"><header><h2 id="fa-${g}">${GRUPOS[g].nome} <small>${GRUPOS[g].grupo}</small></h2><p>${conta(g)} moléculas no catálogo. <a href="#/moleculas/${g}">Ver todas</a></p></header><ul class="mapa solta">${FAM[g].map(id => ctx.molecula(id)).map(m => no(`#/molecula/${m.id}`, m, GRUPOS[g].cor, esc(m.nome), 100, esc(m.iupac.length > 34 ? m.formula : m.iupac))).join("")}</ul></section>`;
  el.innerHTML = `<div class="jor">
  <section class="jor-h"><div><h1>Grupo funcional, estrutura e nome: as nitrogenadas em 3D.</h1>
      <p class="jor-s">Gire, compare e reconheça aminas, amidas, nitrilas e nitrocompostos. São ${ctx.D.moleculas.length} moléculas em 3D, em realidade aumentada e virtual, com ficha, cuidados de segurança e cartões para imprimir. A plataforma nasce do jogo dos dados das funções nitrogenadas e aproveita os conteúdos do RoletasLab 3D.</p>
      ${nivelHTML(P)}
      <p class="linha"><a class="btn pri gr" href="#/moleculas">Explorar as moléculas</a><a class="btn gr" href="#/comparar">Comparar as quatro funções</a></p>
      <p class="linha" data-instalar hidden></p></div>
    <div class="jor-c"><div class="palco3" id="inP">${tem3D ? "" : `<div class="sem-c heroi">${svg2D(par.d2, { destaque: fs, rotulo: "Estrutura do paracetamol, com fenol e amida", maxEsc: 3 })}</div>`}</div>
      <div class="linha jor-b" role="group" aria-label="Funções do paracetamol">${fs.map(f => `<button type="button" class="fn cat-${FUNCOES[f.f].cat}" data-f="${f.f}" aria-pressed="false">${FUNCOES[f.f].nome}</button>`).join("")}</div>
      <p class="heroi-t" id="inTx" aria-live="polite">O Nitrogeninho apresenta o paracetamol, da questão 2 do capítulo. Ele tem duas funções: toque em cada uma para encontrá-la. <a href="#/molecula/paracetamol">Abrir a ficha</a></p></div></section>
  <section class="jor-p" aria-labelledby="inA"><h2 id="inA">Escolha por onde entrar</h2><ul class="portais">${AREAS.map(([r, t, d, c, p]) => `<li class="cat-${c}"><a href="#/${r}"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${p}"/></svg></i><span><b>${t}</b><small>${d}</small></span></a></li>`).join("")}</ul></section>
  <section class="mundo roletas4" aria-labelledby="inR"><header><h2 id="inR">Os seis dados do jogo</h2><p>Cada grupo joga os dados e monta a estrutura em três etapas: cadeia, cadeia com radicais e, por fim, o grupo funcional. Os dados abaixo giram para mostrar as faces. No simulador, eles rolam na mesa, o jogo confere cada montagem e mostra a molécula em 3D, RA e RV.</p><p><a class="btn pri" href="#/dados">🎲 Jogar os dados</a> <a class="btn" href="#/dados/imprimir">🖨️ Imprimir as planificações</a></p></header>
    <ul class="r4">${DADOS.map(([n, t, d]) => `<li><div class="r4-d">${tem3D ? `<canvas data-dado="d${n}" aria-hidden="true"></canvas>` : dado(n)}</div><div class="r4-t"><b>Dado ${n} · ${t}</b><small>${d}</small><span class="r4-f"><span class="sr">Faces: </span>${[...new Map(D6["d" + n].faces.map(x => [x.r, x])).values()].map(x => `<i style="--cor:${x.cor};color:${tinta(x.cor)}">${esc(x.r)}</i>`).join(" ")}</span></div></li>`).join("")}</ul>
    <p class="dica">São os dados do jogo original, com as mesmas faces e cores. <a href="#/sobre">Saiba de onde vem cada parte</a>.</p></section>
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
  if (tem3D) import("./palco3d.js").then(({ Palco }) => { if (!vivo) return; palco = new Palco($("#inP"), { rotulo: "Cena 3D: o Nitrogeninho, de jaleco e óculos de proteção, ao lado do paracetamol. Arraste para girar." }); palco.mostrar(M); palco.reagir("acena"); }).catch(e => console.error(e));
  preencher(el.querySelector("[data-instalar]"));
  const parar = tem3D ? vitrine($$("[data-dado]", el).map(c => [c, D6[c.dataset.dado]]), () => $$("[data-dado]", el).forEach(c => { const x = DADOS.find(d => "d" + d[0] === c.dataset.dado); c.outerHTML = dado(x[0]); })) : () => {};
  return { desmontar(){ vivo = false; solta(); parar(); if (palco) palco.destruir(); } };
}
