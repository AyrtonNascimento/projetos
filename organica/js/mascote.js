/* O formato comum a todas as abas: Tetra com balão de fala, pontos da área e o cientista convidado. */
import { $ } from "../../geometriamolecular/js/util.js";
import { suporta3D } from "./molecula.js";
import { CIENTISTAS } from "./conteudo/cientistas.js";
import { cartao, ligarCartoes } from "./retrato.js";
import { PONTOS, invFeita, temaFeito } from "./xp.js";

const BOAS = ["Isso! Ligação firme.", "Certo! Está pegando o jeito.", "Boa leitura da estrutura!"], QUASE = ["Quase. A explicação mostra o caminho.", "Essa engana muita gente. Leia o porquê.", "Tudo bem errar aqui. Siga em frente."];
const sorteia = l => l[Math.floor(Math.random() * l.length)];
const DESENHO = `<svg viewBox="0 0 80 80" aria-hidden="true"><g stroke="#aab6be" stroke-width="6"><path d="M40 40 12 24M40 40 68 24M40 40 24 70M40 40 56 70"/></g><g fill="#f2f5f7"><circle cx="12" cy="24" r="9"/><circle cx="68" cy="24" r="9"/><circle cx="24" cy="70" r="9"/><circle cx="56" cy="70" r="9"/></g><circle cx="40" cy="40" r="22" fill="#56636d"/><circle cx="33" cy="36" r="4" fill="#fff"/><circle cx="47" cy="36" r="4" fill="#fff"/><path d="M33 46q7 7 14 0" stroke="#fff" stroke-width="3" fill="none"/></svg>`;

/* põe o mascote no fim de "el" e devolve { dizer, desmontar } */
export function mascote(el, fala, aoXp = () => {}){
  const d = document.createElement("div"); d.className = "tetra"; d.innerHTML = `<p class="balao" role="status"></p><div class="tetra-c">${suporta3D() ? "" : DESENHO}</div>`; el.appendChild(d);
  const b = $(".balao", d), c = $(".tetra-c", d), dizer = t => { b.textContent = t; }; let palco = null, vivo = true; dizer(fala);
  const resp = e => { dizer(sorteia(e.detail ? BOAS : QUASE)); if (palco) palco.reagir(e.detail ? "certa" : "errada"); }, ponto = () => { aoXp(); if (palco && !palco.acao) palco.reagir("acena"); };
  document.addEventListener("qo:resposta", resp); document.addEventListener("qo:xp", ponto);
  if (suporta3D()) import("./palco3d.js").then(({ Palco }) => { if (!vivo) return; palco = new Palco(c, { so: true, rotulo: "Tetra, o mascote: uma molécula de metano com olhos, braços e pernas" }); palco.reagir("acena"); }).catch(e => { console.error(e); c.innerHTML = DESENHO; });
  return { dizer, desmontar(){ vivo = false; document.removeEventListener("qo:resposta", resp); document.removeEventListener("qo:xp", ponto); if (palco) palco.destruir(); } };
}
/* cartão do cientista, já com os botões e o registro de quem foi ouvido */
export function convidado(el, c, tit, ctx){
  const P = ctx.progresso.dados; el.innerHTML = cartao(c, tit);
  return ligarCartoes(el, id => ctx.progresso.marcar("sab", id));
}

const feitas = (o, f) => Object.values(o).filter(f).length;
const AREAS = {
  investigar: { fala: "Primeiro o palpite, depois o teste. É assim que a ciência anda.", xp: P => [`Cada investigação vale ${PONTOS.inv} XP`, feitas(P.investigacoes, invFeita), 5, "concluídas"], quem: "williamson", logo: true, tit: "Quem aprendeu com um erro" },
  mundo: { fala: "Olhe em volta: tem carbono na cozinha, no posto e na farmácia.", xp: P => [`Cada tema vale ${PONTOS.tema} XP`, feitas(P.mundo, temaFeito), 13, "concluídos"], quem: "ball", logo: true, tit: "Química que chegou às pessoas" },
  moleculas: { fala: "Abra uma, gire e toque nos átomos. Cada molécula nova conta.", xp: (P, D) => [`Cada molécula explorada vale ${PONTOS.vista} XP`, P.vistas.length, D.moleculas.length, "exploradas"], quem: "fischer", tit: "Quem lia as moléculas pelos grupos" },
  molecula: { fala: "Toque em um átomo ou em uma ligação: eu conto o que é." },
  comparar: { fala: "Antes de ler a tabela, aposte: qual delas ferve primeiro?", quem: "pasteur", tit: "Quem comparou cristais quase iguais" },
  construtor: { fala: "Eu faço quatro ligações. O oxigênio, duas. Vamos montar?", xp: P => [`Cada desafio vale ${PONTOS.desafio} XP`, P.desafios.length, 8, "concluídos"], quem: "kekule", tit: "Quem desenhou as primeiras cadeias" },
  ra: { fala: "Ponha a molécula na mesa e ande em volta dela.", quem: "vanthoff", tit: "Quem viu o carbono no espaço" },
  rv: { fala: "Aqui você entra na molécula. Sente-se antes de pôr os óculos.", quem: "hofmann", tit: "Quem levou modelos para a aula" },
  cartoes: { fala: "Imprima, recorte e aponte a câmera: a molécula sai do papel." },
  turmas: { fala: "Sozinho eu ligo quatro átomos. Em turma, a cadeia vai longe." },
  aovivo: { fala: "Peça o código de seis letras a quem dá a aula e entre por aqui.", xp: P => ["Cada atividade em aula vale 5 XP, e cada acerto, mais 10", Math.min(3, feitas(P.salas || {}, r => r && r.r)), 3, "aulas para a medalha Boa equipe"], quem: "hofmann", tit: "Quem fez da aula um espetáculo" },
  sobre: { fala: "Aqui está de onde vem cada informação." }
};
const faixa = (t, v, n, f) => `<p>${t}. <b>${v} de ${n}</b> ${f}.</p><div class="xpb" aria-hidden="true"><i style="width:${Math.max(2, v / n * 100)}%"></i></div>`;

/* chamada por app.js depois de cada página: completa o cabeçalho e põe o cientista convidado */
export function vestir(el, r, ctx, fundo){
  const A = AREAS[r], cab = $(".cab, .m-cab, .un-h", el); if (!A || !cab || $(".tetra", el)) return () => {};
  const P = ctx.progresso.dados, txt = cab.firstElementChild.matches("h1") ? Object.assign(document.createElement("div"), { className: "cab-t" }) : cab.firstElementChild, fim = [];
  if (txt.parentElement !== cab) { txt.append(...cab.childNodes); cab.append(txt); } cab.classList.add("cab-j");
  let barra = () => {};
  if (A.xp) { const x = document.createElement("div"); x.className = "cab-x"; txt.append(x); barra = () => { x.innerHTML = faixa(...A.xp(P, ctx.D)); }; barra(); }
  const m = mascote(cab, A.fala, barra); fim.push(m.desmontar);
  if (A.quem && !fundo) { const d = document.createElement("section"); d.className = "visita"; d.setAttribute("aria-label", "Cientista convidado"); fim.push(convidado(d, CIENTISTAS.find(c => c.id === A.quem), A.tit, ctx)); if (A.logo) cab.after(d); else el.append(d); }
  return () => fim.forEach(f => f());
}
