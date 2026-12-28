/* RoletasLab 3D · início: o Nitrogeninho ao lado do paracetamol (questão 2 do capítulo), nível, áreas, as quatro roletas, famílias e cientistas */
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

/* moléculas que representam cada família */
const FAM = {
  amina: ["metanamina", "dimetilamina", "trimetilamina", "anilina"], amida: ["acetamida", "propanamida", "ureia", "dmf"],
  nitrila: ["acetonitrila", "propanonitrila", "acrilonitrila", "benzonitrila"], nitro: ["nitrometano", "1-nitropropano", "4-metil-1-nitropentano", "nitrobenzeno"],
  mista: ["fenilefrina", "paracetamol", "perindopril", "dmt", "nicotina", "cafeina"]
};
/* endereço, nome, texto, cor e ícone (24 × 24, só traço). Só o que já existe. */
const AREAS = [
  ["aprender", "Jornada do Nitrogênio", "Seis mundos e 15 unidades em oito passos: da cadeia de carbonos às aminas, amidas, nitrilas, nitrocompostos e funções mistas.", "fund", "M4 19V6l8-3 8 3v13l-8 3ZM12 3v18M4 6l8 3 8-3"],
  ["roletas", "Roletas", "Gire as quatro roletas do capítulo, monte a molécula e dê o nome: o jogo confere tudo e mostra em 3D.", "n", "M12 3a9 9 0 1 0 .01 0ZM12 3v9l6.4 6.4M12 12H3"],
  ["moleculas", "Moléculas", "Filtre por grupo, função, fórmula, nível ou aplicação, e abra o modelo 3D com a ficha e os cuidados.", "mix", "M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9ZM12 7l4.3 2.5"],
  ["comparar", "Comparar", "De duas a quatro moléculas lado a lado: amina, amida, nitrila e nitro com o mesmo número de carbonos.", "fund", "M4 20V10M10 20V4M16 20v-8M21 20H2"],
  ["ra", "Realidade Aumentada", "A molécula sobre a mesa, com cartão impresso, rastreamento ou câmera de fundo.", "n", "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 8l3.5 2v4L12 16l-3.5-2v-4Z"],
  ["rv", "Realidade Virtual", "Entre na molécula com óculos de celular, visor com navegador ou tela inteira.", "mix", "M3 7h18v10h-6l-3-3-3 3H3ZM7.5 11.5h.01M16.5 11.5h.01"],
  ["cartoes", "Cartões", "QR Code e marcador de RA em PDF, PNG ou folha A4, com o nome da turma.", "s", "M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2v2h-2ZM18 18h2v2h-2Z"]
];
/* as quatro roletas do Capítulo 13 (figuras 01, 03, 05 e 06) */
const ROLETAS = [
  ["01", "Prefixo", "1C a 8C: quantos carbonos tem a cadeia principal.", ["#f4d20c", "#16a34a", "#ec4d6b", "#f08a24", "#3b3f9e", "#e23b3b", "#8e4f9f", "#1793d1"]],
  ["02", "Infixo", "an (simples), en (dupla), in (tripla) e GIRE NOVAMENTE.", ["#1793d1", "#2b2b2b", "#16a34a", "#ec4d6b", "#f08a24", "#2b2b2b", "#e23b3b", "#8e4f9f"]],
  ["03", "Radicais", "01 ou 02 radicais na cadeia principal; quem escolhe a posição é o jogador.", ["#f08a24", "#3b3f9e", "#f08a24", "#3b3f9e", "#f08a24", "#3b3f9e", "#f08a24", "#3b3f9e"]],
  ["04", "Grupo funcional", "Amina, amida, nitrila ou nitrocomposto.", ["#f4d20c", "#e23b3b", "#16a34a", "#1793d1", "#f4d20c", "#e23b3b", "#16a34a", "#1793d1"]]
];
const disco = cores => `<svg viewBox="-1 -1 2 2" aria-hidden="true">${cores.map((c, i) => { const a = i * Math.PI / 4 - Math.PI / 2, b = a + Math.PI / 4; return `<path d="M0 0L${Math.cos(a).toFixed(3)} ${Math.sin(a).toFixed(3)}A1 1 0 0 1 ${Math.cos(b).toFixed(3)} ${Math.sin(b).toFixed(3)}Z" fill="${c}" stroke="#0b1b44" stroke-width=".03"/>`; }).join("")}<circle r=".16" fill="#fff"/></svg>`;

export function montar(el, ctx){
  const P = ctx.progresso.dados, par = ctx.molecula("paracetamol"), fs = funcoes(par.d2).filter(f => f.f), tem3D = suporta3D(); let palco = null, vivo = true, solta = () => {};
  const conta = g => ctx.D.moleculas.filter(m => m.grupo === g).length;
  const fam = g => `<section class="mundo cat-${GRUPOS[g].cor}" aria-labelledby="fa-${g}"><header><h2 id="fa-${g}">${GRUPOS[g].nome} <small>${GRUPOS[g].grupo}</small></h2><p>${conta(g)} moléculas no catálogo. <a href="#/moleculas/${g}">Ver todas</a></p></header><ul class="mapa solta">${FAM[g].map(id => ctx.molecula(id)).map(m => no(`#/molecula/${m.id}`, m, GRUPOS[g].cor, esc(m.nome), 100, esc(m.iupac.length > 34 ? m.formula : m.iupac))).join("")}</ul></section>`;
  el.innerHTML = `<div class="jor">
  <section class="jor-h"><div><h1>Grupo funcional, estrutura e nome: as nitrogenadas em 3D.</h1>
      <p class="jor-s">Gire, compare e reconheça aminas, amidas, nitrilas e nitrocompostos. São ${ctx.D.moleculas.length} moléculas em 3D, em realidade aumentada e virtual, com ficha, cuidados de segurança e cartões para imprimir. A plataforma nasce do jogo das quatro roletas do Capítulo 13.</p>
      ${nivelHTML(P)}
      <p class="linha"><a class="btn pri gr" href="#/moleculas">Explorar as moléculas</a><a class="btn gr" href="#/comparar">Comparar as quatro funções</a></p>
      <p class="linha" data-instalar hidden></p></div>
    <div class="jor-c"><div class="palco3" id="inP">${tem3D ? "" : `<div class="sem-c heroi">${svg2D(par.d2, { destaque: fs, rotulo: "Estrutura do paracetamol, com fenol e amida", maxEsc: 3 })}</div>`}</div>
      <div class="linha jor-b" role="group" aria-label="Funções do paracetamol">${fs.map(f => `<button type="button" class="fn cat-${FUNCOES[f.f].cat}" data-f="${f.f}" aria-pressed="false">${FUNCOES[f.f].nome}</button>`).join("")}</div>
      <p class="heroi-t" id="inTx" aria-live="polite">O Nitrogeninho apresenta o paracetamol, da questão 2 do capítulo. Ele tem duas funções: toque em cada uma para encontrá-la. <a href="#/molecula/paracetamol">Abrir a ficha</a></p></div></section>
  <section class="jor-p" aria-labelledby="inA"><h2 id="inA">Escolha por onde entrar</h2><ul class="portais">${AREAS.map(([r, t, d, c, p]) => `<li class="cat-${c}"><a href="#/${r}"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${p}"/></svg></i><span><b>${t}</b><small>${d}</small></span></a></li>`).join("")}</ul></section>
  <section class="mundo roletas4" aria-labelledby="inR"><header><h2 id="inR">As quatro roletas do jogo</h2><p>No jogo do livro, cada grupo gira as roletas e monta a estrutura em três etapas: cadeia, cadeia com radicais e, por fim, o grupo funcional. No simulador, o jogo confere cada montagem e mostra a molécula em 3D.</p><p class="linha"><a class="btn pri gr" href="#/roletas">🎯 Jogar as roletas</a><a class="btn gr" href="#/roletas/desafios">🏅 Os 8 desafios</a><a class="btn gr" href="#/roletas/imprimir">🖨️ Rodas para imprimir</a></p></header>
    <ul class="r4">${ROLETAS.map(([n, t, d, c]) => `<li>${disco(c)}<b>Roleta ${n} · ${t}</b><small>${d}</small></li>`).join("")}</ul></section>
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
  return { desmontar(){ vivo = false; solta(); if (palco) palco.destruir(); } };
}
