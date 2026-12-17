/* Início: abertura com a cisteína (O, N e S na mesma molécula) e as quatro famílias */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { CATEGORIAS, FUNCOES, funcoes } from "./estrutura.js";
import { svg2D } from "./desenho2d.js";

/* molécula que representa cada função na lista */
const EX = { alcool: "etanol", fenol: "fenol", eter: "eter-dietilico", aldeido: "acetaldeido", cetona: "acetona", acido: "acido-acetico", ester: "acetato-de-etila", enol: "etenol",
  amina: "metilamina", amida: "acetamida", nitrila: "acetonitrila", nitro: "nitrometano", imina: "benzilidenoanilina",
  tiol: "etanotiol", sulfeto: "sulfeto-de-dimetila", dissulfeto: "dissulfeto-de-dimetila", sulfoxido: "dmso", sulfona: "dimetilsulfona", sulfonico: "acido-metanossulfonico" };
const MISTAS = ["etanolamina", "glicina", "benzocaina", "gliceraldeido", "acido-piruvico", "acido-hipurico", "vanilina", "cisteina"];

export function montar(el, ctx){
  const cis = ctx.molecula("cisteina"), fs = funcoes(cis.d2), mix = ctx.D.moleculas.filter(m => m.cat === "mix").length;
  const des = m => svg2D(m.d2, { destaque: funcoes(m.d2).filter(f => f.f), maxEsc: 1 });
  const fam = (c, itens, frase = CATEGORIAS[c].frase) => `<section class="familia cat-${c}"><div><h3>${CATEGORIAS[c].nome}</h3><p>${frase}.</p><a href="#/moleculas/${c}">Ver moléculas ${CATEGORIAS[c].nome.toLowerCase()}</a></div><ul>${itens}</ul></section>`;
  el.innerHTML = `
  <section class="abre">
    <div><h1>Uma molécula, várias funções.</h1>
      <p class="texto">Gire, monte e reconheça compostos orgânicos. São ${ctx.D.moleculas.length} moléculas em 3D e em realidade aumentada e virtual, e um construtor que confere cada ligação que você faz.</p>
      <p class="linha"><a class="btn pri" href="#/aprender">Começar a estudar</a><a class="btn" href="#/construtor">Montar uma molécula</a></p></div>
    <div class="heroi">${svg2D(cis.d2, { destaque: fs, rotulo: "Estrutura da cisteína, com ácido carboxílico, amina e tiol", maxEsc: 4 })}
      <div class="linha" role="group" aria-label="Funções da cisteína">${fs.map(f => `<button type="button" class="fn cat-${FUNCOES[f.f].cat}" data-f="${f.f}" aria-pressed="false">${FUNCOES[f.f].nome}</button>`).join("")}</div>
      <p class="dica" id="inTx" aria-live="polite">Esta é a cisteína, um aminoácido. Ela tem três funções: toque em cada uma para encontrá-la. <a href="#/molecula/cisteina">Ver em 3D</a></p></div>
  </section>
  <section><h2 class="sr">Famílias de funções</h2><div class="familias">
    ${["ox", "n", "s"].map(c => fam(c, CATEGORIAS[c].funcoes.map(f => `<li><a href="#/moleculas/${c}/${f}">${des(ctx.molecula(EX[f]))}<span>${FUNCOES[f].nome}</span></a></li>`).join(""))).join("")}
    ${fam("mix", MISTAS.map(id => ctx.molecula(id)).map(m => `<li><a href="#/molecula/${m.id}">${des(m)}<span>${esc(m.nome)}</span></a></li>`).join(""), `${CATEGORIAS.mix.frase}. São ${mix} exemplos`)}
  </div></section>
  <section class="sec"><h2>O que dá para fazer aqui</h2><ul class="ambientes">
    <li><a href="#/aprender">Aprender</a><p>A Jornada do Carbono: seis mundos guiados por cientistas, com unidades em oito passos, XP, estrelas e medalhas, para o Ensino Médio e o Ensino Superior.</p></li>
    <li><a href="#/investigar">Investigar</a><p>Cinco perguntas sobre mistura, ebulição, volatilidade, grupos e ramificação, com simulações e dados.</p></li>
    <li><a href="#/mundo">Química Orgânica no Mundo Real</a><p>Treze temas, da casa de farinha à usina de cana, com estudos de caso e leitura de rótulos.</p></li>
    <li><a href="#/construtor">Construir</a><p>Monte cadeias, insira grupos e cumpra oito desafios. O construtor explica os erros de valência.</p></li>
    <li><a href="#/comparar">Comparar</a><p>De duas a quatro moléculas lado a lado, com funções, forças, temperaturas e reações típicas.</p></li>
    <li><a href="#/ra">Ver sobre a mesa</a><p>Realidade aumentada com cartão impresso, com rastreamento do ambiente ou com a câmera de fundo.</p></li>
    <li><a href="#/rv">Entrar na molécula</a><p>Realidade virtual em óculos de celular, em visores com navegador ou na tela inteira.</p></li>
    <li><a href="#/cartoes">Imprimir cartões</a><p>Cartões com QR Code e marcador, em PDF, PNG ou folha A4, com o nome da turma e da escola.</p></li>
    <li><a href="#/moleculas">Pesquisar</a><p>Filtre por função, fórmula, nível, dificuldade ou aplicação.</p></li>
  </ul></section>`;
  const original = $("#inTx").innerHTML;
  $$(".heroi .fn", el).forEach(b => b.onclick = () => {
    const on = b.getAttribute("aria-pressed") !== "true", f = FUNCOES[b.dataset.f];
    $$(".heroi .fn", el).forEach(x => x.setAttribute("aria-pressed", String(on && x === b)));
    $$(".heroi .d2-dest", el).forEach(g => g.classList.toggle("on", on && g.dataset.f === b.dataset.f));
    $("#inTx").innerHTML = on ? `<b>${f.nome} (${f.grupo}).</b> ${f.def}` : original;
  });
}
