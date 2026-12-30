/* O formato comum a todas as abas: o Nitrogeninho com balão de fala, pontos da área e o cientista convidado. */
import { $ } from "../../geometriamolecular/js/util.js";
import { suporta3D } from "./molecula.js";
import { CIENTISTAS } from "./conteudo/cientistas.js";
import { cartao, ligarCartoes } from "./retrato.js";
import { PONTOS, invFeita, temaFeito } from "./xp.js";
import { INVESTIGACOES } from "./conteudo/investigacoes.js";
import { TEMAS } from "./conteudo/mundo.js";

const BOAS = ["Isso! Contou os carbonos certinho.", "Certo! Está pegando o jeito.", "Boa leitura do grupo funcional!"], QUASE = ["Quase. Conte de novo os carbonos, inclusive o do grupo.", "Essa engana muita gente. Leia o porquê.", "Tudo bem errar aqui: tentar também ensina."];
const sorteia = l => l[Math.floor(Math.random() * l.length)];
const DESENHO = `<svg viewBox="0 0 80 84" aria-hidden="true"><ellipse cx="40" cy="12" rx="7" ry="9" fill="#ffd166" opacity=".7"/><circle cx="37" cy="13" r="2" fill="#b07400"/><circle cx="43" cy="13" r="2" fill="#b07400"/><g stroke="#aab6be" stroke-width="6"><path d="M40 48 12 54M40 48 68 54"/></g><g fill="#f2f5f7"><circle cx="12" cy="56" r="9"/><circle cx="68" cy="56" r="9"/></g><circle cx="40" cy="44" r="22" fill="#2f5bd8"/><path d="M24 54q16 14 32 0v14H24Z" fill="#f7f9fc"/><path d="M40 52 34 66M40 52l6 14" stroke="#cbd5e1" stroke-width="2"/><rect x="21" y="33" width="38" height="12" rx="6" fill="#bfe6ff" fill-opacity=".55" stroke="#6d28d9" stroke-width="2.5"/><circle cx="33" cy="39" r="3.5" fill="#fff"/><circle cx="47" cy="39" r="3.5" fill="#fff"/><path d="M34 50q6 5 12 0" stroke="#fff" stroke-width="3" fill="none"/><path d="M30 66v10M50 66v10" stroke="#1b2340" stroke-width="6" stroke-linecap="round"/></svg>`;

/* põe o mascote no fim de "el" e devolve { dizer, desmontar } */
export function mascote(el, fala, aoXp = () => {}){
  const d = document.createElement("div"); d.className = "tetra"; d.innerHTML = `<p class="balao" role="status"></p><div class="tetra-c">${suporta3D() ? "" : DESENHO}</div>`; el.appendChild(d);
  const b = $(".balao", d), c = $(".tetra-c", d), dizer = t => { b.textContent = t; }; let palco = null, vivo = true; dizer(fala);
  const resp = e => { dizer(sorteia(e.detail ? BOAS : QUASE)); if (palco) palco.reagir(e.detail ? "certa" : "errada"); }, ponto = () => { aoXp(); if (palco && !palco.acao) palco.reagir("acena"); };
  document.addEventListener("qo:resposta", resp); document.addEventListener("qo:xp", ponto);
  if (suporta3D()) import("./palco3d.js").then(({ Palco }) => { if (!vivo) return; palco = new Palco(c, { so: true, rotulo: "Nitrogeninho, o mediador: um átomo de nitrogênio azul de jaleco e óculos de proteção, com dois hidrogênios nas mãos e o par de elétrons livre sobre a cabeça" }); palco.reagir("acena"); }).catch(e => { console.error(e); c.innerHTML = DESENHO; });
  return { dizer, desmontar(){ vivo = false; document.removeEventListener("qo:resposta", resp); document.removeEventListener("qo:xp", ponto); if (palco) palco.destruir(); } };
}
/* cartão do cientista, já com os botões e o registro de quem foi ouvido */
export function convidado(el, c, tit, ctx){
  const P = ctx.progresso.dados; el.innerHTML = cartao(c, tit);
  return ligarCartoes(el, id => ctx.progresso.marcar("sab", id));
}

const feitas = (o, f) => Object.values(o).filter(f).length;
const AREAS = {
  investigar: { fala: "Primeiro o palpite, depois o teste. Comece pelo limão no peixe: o culpado do cheiro sou eu!", xp: P => [`Cada investigação vale ${PONTOS.inv} XP`, feitas(P.investigacoes, invFeita), INVESTIGACOES.length, "concluídas"], quem: "dobereiner", logo: true, tit: "Quem investigou o nitrogênio do solo" },
  mundo: { fala: "Olhe em volta: tem nitrogênio no remédio, no café, na roupa e na roça.", xp: P => [`Cada tema vale ${PONTOS.tema} XP`, feitas(P.mundo, temaFeito), TEMAS.length, "concluídos"], quem: "ferreira", logo: true, tit: "Química que chegou às pessoas" },
  moleculas: { fala: "Abra uma, gire e toque nos átomos. Conte os carbonos da cadeia: o do –C≡N e o do –CONH₂ também valem!", xp: (P, D) => [`Cada molécula explorada vale ${PONTOS.vista} XP`, P.vistas.length, D.moleculas.length, "exploradas"], quem: "hofmann", tit: "Quem separou as aminas em três tipos" },
  dados: { fala: "Jogue um dado por vez. Quando o 01 cair 1, o próximo é o 02; quando cair 2, o 03. Na 3ª etapa entra o dado 06: o carbono do –C≡N e do –CONH₂ conta na cadeia!", xp: P => ["Cada rodada certa vale 10 XP", Math.min(30, +(P.rodadas || {}).c || 0), 30, "rodadas certas"], quem: "hofmann", tit: "Quem classificou as aminas" },
  molecula: { fala: "Toque em um átomo ou em uma ligação: eu conto o que é. Procure o nitrogênio azul." },
  comparar: { fala: "Antes de ler a tabela, aposte: qual delas ferve primeiro?", quem: "pasteur", tit: "Quem comparou cristais quase iguais" },
  ra: { fala: "Ponha a molécula na mesa e ande em volta dela.", quem: "wohler", tit: "Quem fez ureia no laboratório" },
  rv: { fala: "Aqui você entra na molécula. Sente-se antes de pôr os óculos.", quem: "hofmann", tit: "Quem levou modelos para a aula" },
  cartoes: { fala: "Imprima, recorte e aponte a câmera: a molécula sai do papel." },
  sobre: { fala: "Aqui está de onde vem cada informação, e o que eu corrigi no livro." }
};
const faixa = (t, v, n, f) => `<p>${t}. <b>${v} de ${n}</b> ${f}.</p><div class="xpb" aria-hidden="true"><i style="width:${Math.max(2, v / n * 100)}%"></i></div>`;

/* chamada por app.js depois de cada página: completa o cabeçalho e põe o cientista convidado */
export function vestir(el, r, ctx, fundo){
  const A = AREAS[r], cab = $(".cab, .m-cab, .un-h", el); if (!A || !cab || $(".tetra", el)) return () => {};
  const P = ctx.progresso.dados, txt = cab.firstElementChild.matches("h1") ? Object.assign(document.createElement("div"), { className: "cab-t" }) : cab.firstElementChild, fim = [];
  if (txt.parentElement !== cab) { txt.append(...cab.childNodes); cab.append(txt); } cab.classList.add("cab-j");
  let barra = () => {};
  if (A.xp) { const x = document.createElement("div"); x.className = "cab-x"; txt.append(x); barra = () => { x.innerHTML = faixa(...A.xp(P, ctx.D)); }; barra(); }
  const m = mascote(cab, A.fala, barra); fim.push(m.desmontar); ctx.mediador = m; fim.push(() => { if (ctx.mediador === m) ctx.mediador = null; }); // a rodada dos dados fala por ele
  if (A.quem && !fundo) { const d = document.createElement("section"); d.className = "visita"; d.setAttribute("aria-label", "Cientista convidado"); fim.push(convidado(d, CIENTISTAS.find(c => c.id === A.quem), A.tit, ctx)); if (A.logo) cab.after(d); else el.append(d); }
  return () => fim.forEach(f => f());
}
