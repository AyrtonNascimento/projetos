/* Início: cena 3D com a cisteína (O, N e S na mesma molécula), nível do estudante, áreas, famílias de funções e cientistas */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { CATEGORIAS, FUNCOES, funcoes } from "./estrutura.js";
import { svg2D } from "./desenho2d.js";
import { suporta3D } from "./molecula.js";
import { CIENTISTAS } from "./conteudo/cientistas.js";
import { retrato } from "./retrato.js";
import { convidado } from "./mascote.js";
import { no, nivelHTML } from "./mapa.js";
import { preencher } from "./offline.js";

/* molécula que representa cada função na lista */
const EX = { alcool: "etanol", fenol: "fenol", eter: "eter-dietilico", aldeido: "acetaldeido", cetona: "acetona", acido: "acido-acetico", ester: "acetato-de-etila", enol: "etenol",
  amina: "metilamina", amida: "acetamida", nitrila: "acetonitrila", nitro: "nitrometano", imina: "benzilidenoanilina",
  tiol: "etanotiol", sulfeto: "sulfeto-de-dimetila", dissulfeto: "dissulfeto-de-dimetila", sulfoxido: "dmso", sulfona: "dimetilsulfona", sulfonico: "acido-metanossulfonico" };
const MISTAS = ["etanolamina", "glicina", "benzocaina", "gliceraldeido", "acido-piruvico", "acido-hipurico", "vanilina", "cisteina"];
/* endereço, nome, texto, cor e ícone (24 × 24, só traço) */
const AREAS = [
  ["aprender", "Aprender", "A Jornada do Carbono: seis mundos com cientistas, unidades em oito passos, XP, estrelas e medalhas.", "apr", "M3 17 8 9l5 8 5-8 3 4M3 17v.01M8 9v.01M13 17v.01M18 9v.01"],
  ["investigar", "Investigar", "Cinco perguntas sobre mistura, ebulição, volatilidade, grupos e ramificação, com simulações e dados.", "n", "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 21 21"],
  ["mundo", "Mundo Real", "Treze temas, da casa de farinha à usina de cana, com estudos de caso e leitura de rótulos.", "s", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"],
  ["construtor", "Construtor", "Monte cadeias, insira grupos e cumpra oito desafios. Ele explica os erros de valência.", "ox", "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM12 8.5V3M12 15.5V21M8.5 12H3M15.5 12H21"],
  ["moleculas", "Moléculas", "Filtre por função, fórmula, nível, dificuldade ou aplicação, e abra o modelo 3D.", "mix", "M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9ZM12 7l4.3 2.5"],
  ["comparar", "Comparar", "De duas a quatro moléculas lado a lado, com forças, temperaturas e reações típicas.", "fund", "M4 20V10M10 20V4M16 20v-8M21 20H2"],
  ["aovivo", "Aula ao vivo", "Entre com o código da aula: perguntas, enquetes, quadro e moléculas montadas em grupo.", "apr", "M4 5h16v11H4ZM9 20h6M12 16v4M10 8.5v4l3.5-2Z"],
  ["turmas", "Turmas", "Entre na turma, veja as tarefas e o que já fez. Professor: crie turmas e acompanhe cada estudante.", "ox", "M8.5 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM3 19c0-3 2.500-5 5.500-5s5.500 2 5.500 5M16 6a2.500 2.500 0 1 1 0 5M17 14c2.500.3 4 2 4 4.500"],
  ["ra", "Realidade Aumentada", "A molécula sobre a mesa, com cartão impresso, rastreamento ou câmera de fundo.", "n", "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 8l3.5 2v4L12 16l-3.5-2v-4Z"],
  ["rv", "Realidade Virtual", "Entre na molécula com óculos de celular, visor com navegador ou tela inteira.", "mix", "M3 7h18v10h-6l-3-3-3 3H3ZM7.5 11.5h.01M16.5 11.5h.01"],
  ["cartoes", "Cartões", "QR Code e marcador de RA em PDF, PNG ou folha A4, com o nome da turma.", "s", "M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2v2h-2ZM18 18h2v2h-2Z"]
];

export function montar(el, ctx){
  const P = ctx.progresso.dados, cis = ctx.molecula("cisteina"), fs = funcoes(cis.d2), mix = ctx.D.moleculas.filter(m => m.cat === "mix").length, tem3D = suporta3D(); let palco = null, vivo = true, solta = () => {};
  const fam = (c, itens, frase = CATEGORIAS[c].frase) => `<section class="mundo cat-${c}" aria-labelledby="fa-${c}"><header><h2 id="fa-${c}">${CATEGORIAS[c].nome}</h2><p>${frase}. <a href="#/moleculas/${c}">Ver moléculas ${CATEGORIAS[c].nome.toLowerCase()}</a></p></header><ul class="mapa solta">${itens}</ul></section>`;
  el.innerHTML = `<div class="jor">
  <section class="jor-h"><div><h1>Uma molécula, várias funções.</h1>
      <p class="jor-s">Gire, monte e reconheça compostos orgânicos. São ${ctx.D.moleculas.length} moléculas em 3D e em realidade aumentada e virtual, e um construtor que confere cada ligação que você faz.</p>
      ${nivelHTML(P)}
      <p class="linha"><a class="btn pri gr" href="#/aprender">Começar a estudar</a><a class="btn gr" href="#/construtor">Montar uma molécula</a></p>
      <p class="linha" data-instalar hidden></p></div>
    <div class="jor-c"><div class="palco3" id="inP">${tem3D ? "" : `<div class="sem-c heroi">${svg2D(cis.d2, { destaque: fs, rotulo: "Estrutura da cisteína, com ácido carboxílico, amina e tiol", maxEsc: 3 })}</div>`}</div>
      <div class="linha jor-b" role="group" aria-label="Funções da cisteína">${fs.map(f => `<button type="button" class="fn cat-${FUNCOES[f.f].cat}" data-f="${f.f}" aria-pressed="false">${FUNCOES[f.f].nome}</button>`).join("")}</div>
      <p class="heroi-t" id="inTx" aria-live="polite">Esta é a cisteína, um aminoácido. Ela tem três funções: toque em cada uma para encontrá-la. <a href="#/molecula/cisteina">Abrir a ficha</a></p></div></section>
  <section class="jor-p" aria-labelledby="inA"><h2 id="inA">Escolha por onde entrar</h2><ul class="portais">${AREAS.map(([r, t, d, c, p]) => `<li class="cat-${c}"><a href="#/${r}"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${p}"/></svg></i><span><b>${t}</b><small>${d}</small></span></a></li>`).join("")}</ul></section>
  ${["ox", "n", "s"].map(c => fam(c, CATEGORIAS[c].funcoes.map(f => no(`#/moleculas/${c}/${f}`, ctx.molecula(EX[f]), c, FUNCOES[f].nome, 100, FUNCOES[f].grupo, "", f)).join(""))).join("")}
  ${fam("mix", MISTAS.map(id => ctx.molecula(id)).map(m => no(`#/molecula/${m.id}`, m, "mix", esc(m.nome), 100, m.funcoes.map(f => FUNCOES[f].nome).join(", "))).join(""), `${CATEGORIAS.mix.frase}. São ${mix} exemplos`)}
  <section class="mundo quem" aria-labelledby="inC"><h2 id="inC">Dez cientistas, dez histórias</h2><p>Toque em um retrato para ouvir ou ler.</p><div class="turma" role="group" aria-label="Cientistas">${CIENTISTAS.map(c => `<button type="button" data-q="${c.id}" aria-pressed="false">${retrato(c, "peq")}<b>${esc(c.nome)}</b></button>`).join("")}</div><div id="inS" class="visita" hidden></div></section></div>`;

  const original = $("#inTx").innerHTML, M = ctx.modelo(cis);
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
  if (tem3D) import("./palco3d.js").then(({ Palco }) => { if (!vivo) return; palco = new Palco($("#inP"), { rotulo: "Cena 3D: Tetra, o mascote, ao lado da cisteína. Arraste para girar." }); palco.mostrar(M); palco.reagir("acena"); }).catch(e => console.error(e));
  preencher(el.querySelector("[data-instalar]"));
  return { desmontar(){ vivo = false; solta(); if (palco) palco.destruir(); } };
}
