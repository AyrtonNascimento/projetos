/* OxiCartas · o formato comum às áreas do laboratório: o Oxi com balão de fala, os pontos da área e o cientista convidado. */
import { $ } from "../../../geometriamolecular/js/util.js"; import { suporta3D } from "./molecula.js"; import { CIENTISTAS } from "./conteudo/cientistas.js"; import { cartao, ligarCartoes } from "./retrato.js"; import { PONTOS } from "./xp.js"; import { calmo } from "./festa.js"; import { desenho } from "../../../mascote/mascote.js";
const BOAS = ["Isso! Você olhou para os vizinhos do oxigênio.", "Certo! Quatro ligações em cada carbono, tudo conferido.", "Boa leitura do grupo funcional!"], QUASE = ["Quase. Veja quem está ligado ao oxigênio.", "Essa engana muita gente: procure primeiro a carbonila.", "Tudo bem errar aqui: tentar também ensina."], sorteia = l => l[Math.floor(Math.random() * l.length)];
/* põe o mascote no fim de "el" e devolve { dizer, desmontar } */
export function mascote(el, fala, aoXp = () => {}){
  const d = document.createElement("div"); d.className = "tetra"; d.innerHTML = `<p class="balao" role="status"></p><div class="tetra-c">${suporta3D() ? "" : desenho("oxi")}</div>`; el.appendChild(d);
  const b = $(".balao", d), c = $(".tetra-c", d), dizer = t => { b.textContent = t; }; let palco = null, vivo = true; dizer(fala);
  const resp = e => { dizer(sorteia(e.detail ? BOAS : QUASE)); palco?.reagir(e.detail ? "certa" : "errada"); }, ponto = () => { aoXp(); if (palco && !palco.acao) palco.reagir("acena"); };
  document.addEventListener("qo:resposta", resp); document.addEventListener("qo:xp", ponto);
  if (suporta3D()) import("../../../mascote/palco.js").then(({ Palco }) => { if (!vivo) return; palco = new Palco(c, "oxi", calmo); palco.reagir("acena"); }).catch(e => { console.error(e); c.innerHTML = desenho("oxi"); });
  return { dizer, desmontar(){ vivo = false; document.removeEventListener("qo:resposta", resp); document.removeEventListener("qo:xp", ponto); palco?.destruir(); } };
}
/* cartão do cientista, já com os botões e o registro de quem foi ouvido */
export function convidado(el, c, tit, ctx){ el.innerHTML = cartao(c, tit); return ligarCartoes(el, id => ctx.progresso.marcar("sab", id)); }
const AREAS = {
  moleculas: { fala: "Abra uma, gire e toque nos átomos. Procure o oxigênio vermelho e conte as ligações de cada carbono: são sempre quatro.", xp: (P, D) => [`Cada molécula explorada vale ${PONTOS.vista} XP`, P.vistas.length, D.moleculas.length, "exploradas"], quem: "hofmann", tit: "Quem levou modelos coloridos para a aula" },
  molecula: { fala: "Toque em um átomo ou em uma ligação: eu conto o que é. Onde está o oxigênio? Ele decide a função." },
  comparar: { fala: "Antes de ler a tabela, aposte: qual delas ferve primeiro? Pense nas ligações de hidrogênio.", quem: "butlerov", tit: "Quem mostrou que a estrutura decide" },
  ra: { fala: "Ponha a molécula na mesa e ande em volta dela.", quem: "williamson", tit: "Quem explicou a estrutura dos éteres" },
  rv: { fala: "Aqui você entra na molécula. Sente-se antes de pôr os óculos.", quem: "liebig", tit: "Quem deu nome aos aldeídos" },
  cartoes: { fala: "Imprima, recorte e aponte a câmera: a molécula sai do papel." }
};
/* chamada por app.js depois de cada página: completa o cabeçalho e põe o cientista convidado */
export function vestir(el, r, ctx){
  const A = AREAS[r], cab = $(".cab, .m-cab, .un-h", el); if (!A || !cab || $(".tetra", el)) return () => {};
  const P = ctx.progresso.dados, txt = cab.firstElementChild.matches("h1") ? Object.assign(document.createElement("div"), { className: "cab-t" }) : cab.firstElementChild, fim = [];
  if (txt.parentElement !== cab) { txt.append(...cab.childNodes); cab.append(txt); } cab.classList.add("cab-j"); let barra = () => {};
  if (A.xp) { const x = document.createElement("div"); x.className = "cab-x"; txt.append(x); barra = () => { const [t, v, n, f] = A.xp(P, ctx.D); x.innerHTML = `<p>${t}. <b>${v} de ${n}</b> ${f}.</p><div class="xpb" aria-hidden="true"><i style="width:${Math.max(2, v / n * 100)}%"></i></div>`; }; barra(); }
  const m = mascote(cab, A.fala, barra); fim.push(m.desmontar); ctx.mediador = m; fim.push(() => { if (ctx.mediador === m) ctx.mediador = null; });
  if (A.quem) { const d = document.createElement("section"); d.className = "visita"; d.setAttribute("aria-label", "Cientista convidado"); fim.push(convidado(d, CIENTISTAS.find(c => c.id === A.quem), A.tit, ctx)); el.append(d); }
  return () => fim.forEach(f => f());
}
