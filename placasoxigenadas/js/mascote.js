/* O formato comum a todas as abas: a Hexa com balão de fala, pontos da área e o cientista convidado. */
import { $ } from "../../geometriamolecular/js/util.js";
import { suporta3D } from "./molecula.js";
import { CIENTISTAS } from "./conteudo/cientistas.js";
import { cartao, ligarCartoes } from "./retrato.js";
import { PONTOS } from "./xp.js";

const BOAS = ["Isso! Quatro ligações em cada carbono, tudo conferido.", "Certo! A numeração começou pela ponta certa.", "Boa leitura do grupo funcional!"], QUASE = ["Quase. Confira se cada carbono tem quatro ligações.", "Essa engana muita gente: veja de que ponta começa a numeração.", "Tudo bem errar aqui: tentar também ensina."];
const sorteia = l => l[Math.floor(Math.random() * l.length)];
const DESENHO = `<svg viewBox="0 0 80 84" aria-hidden="true"><g stroke="#aab6be" stroke-width="6"><path d="M16 42 6 54M64 42 74 54"/></g><circle cx="6" cy="57" r="7" fill="#f2f5f7"/><circle cx="74" cy="57" r="8" fill="#d93a33"/><circle cx="79" cy="65" r="4.5" fill="#f2f5f7"/><path d="M40 8 66 23V53L40 68 14 53V23Z" fill="#a8488f" stroke="#2b1030" stroke-width="3.5"/><g fill="none" stroke="#fff" stroke-width="1.6"><ellipse cx="40" cy="16" rx="8" ry="2.6"/><ellipse cx="40" cy="16" rx="8" ry="2.6" transform="rotate(60 40 16)"/><ellipse cx="40" cy="16" rx="8" ry="2.6" transform="rotate(-60 40 16)"/></g><rect x="17" y="27" width="46" height="14" rx="4" fill="#bfe6ff" opacity=".45" stroke="#2b1030" stroke-width="1.6"/><circle cx="31" cy="34" r="5" fill="#fff"/><circle cx="49" cy="34" r="5" fill="#fff"/><circle cx="31" cy="35" r="2.6" fill="#10161a"/><circle cx="49" cy="35" r="2.6" fill="#10161a"/><path d="M33 49q7 6 14 0" fill="none" stroke="#10161a" stroke-width="2.4" stroke-linecap="round"/><g fill="#3a173f"><ellipse cx="29" cy="73" rx="7" ry="4"/><ellipse cx="51" cy="73" rx="7" ry="4"/></g></svg>`;

/* põe o mascote no fim de "el" e devolve { dizer, desmontar } */
export function mascote(el, fala, aoXp = () => {}){
  const d = document.createElement("div"); d.className = "tetra"; d.innerHTML = `<p class="balao" role="status"></p><div class="tetra-c">${suporta3D() ? "" : DESENHO}</div>`; el.appendChild(d);
  const b = $(".balao", d), c = $(".tetra-c", d), dizer = t => { b.textContent = t; }; let palco = null, vivo = true; dizer(fala);
  const resp = e => { dizer(sorteia(e.detail ? BOAS : QUASE)); if (palco) palco.reagir(e.detail ? "certa" : "errada"); }, ponto = () => { aoXp(); if (palco && !palco.acao) palco.reagir("acena"); };
  document.addEventListener("qo:resposta", resp); document.addEventListener("qo:xp", ponto);
  if (suporta3D()) import("./palco3d.js").then(({ Palco }) => { if (!vivo) return; palco = new Palco(c, { so: true, rotulo: "Hexa, a mediadora: uma placa hexagonal cor de ameixa, com óculos de proteção, o símbolo do átomo em cima e uma hidroxila, O e H, na mão direita" }); palco.reagir("acena"); }).catch(e => { console.error(e); c.innerHTML = DESENHO; });
  return { dizer, desmontar(){ vivo = false; document.removeEventListener("qo:resposta", resp); document.removeEventListener("qo:xp", ponto); if (palco) palco.destruir(); } };
}
/* cartão do cientista, já com os botões e o registro de quem foi ouvido */
export function convidado(el, c, tit, ctx){
  const P = ctx.progresso.dados; el.innerHTML = cartao(c, tit);
  return ligarCartoes(el, id => ctx.progresso.marcar("sab", id));
}

const feitas = (o, f) => Object.values(o).filter(f).length;
const AREAS = {
  jogar: { fala: "Eu sorteio a estrutura e você escolhe as placas. Errou? A dica mostra para onde olhar." },
  placas: { fala: "Eu também sou uma placa! Toque em uma delas para saber o que ela diz e com qual ela combina.", quem: "chevreul", tit: "Quem deu nome à glicerina" },
  moleculas: { fala: "Abra uma, gire e toque nos átomos. Procure o oxigênio vermelho e conte as ligações de cada carbono: são sempre quatro. As que têm número são as estruturas do jogo.", xp: (P, D) => [`Cada molécula explorada vale ${PONTOS.vista} XP`, P.vistas.length, D.moleculas.length, "exploradas"], quem: "hofmann", tit: "Quem levou modelos coloridos para a aula" },
  molecula: { fala: "Toque em um átomo ou em uma ligação: eu conto o que é. Onde está o oxigênio? Ele decide a função." },
  comparar: { fala: "Antes de ler a tabela, aposte: qual delas ferve primeiro? Pense nas ligações de hidrogênio.", quem: "butlerov", tit: "Quem mostrou que a estrutura decide" },
  ra: { fala: "Ponha a molécula na mesa e ande em volta dela.", quem: "williamson", tit: "Quem explicou a estrutura dos éteres" },
  rv: { fala: "Aqui você entra na molécula. Sente-se antes de pôr os óculos.", quem: "liebig", tit: "Quem deu nome aos aldeídos" },
  cartoes: { fala: "Imprima, recorte e aponte a câmera: a molécula sai do papel." },
  sobre: { fala: "Aqui está de onde vem cada informação, e o que ainda falta confirmar." }
};
const faixa = (t, v, n, f) => `<p>${t}. <b>${v} de ${n}</b> ${f}.</p><div class="xpb" aria-hidden="true"><i style="width:${Math.max(2, v / n * 100)}%"></i></div>`;

/* chamada por app.js depois de cada página: completa o cabeçalho e põe o cientista convidado */
export function vestir(el, r, ctx, fundo){
  const A = AREAS[r], cab = $(".cab, .m-cab, .un-h", el); if (!A || !cab || $(".tetra", el)) return () => {};
  const P = ctx.progresso.dados, txt = cab.firstElementChild.matches("h1") ? Object.assign(document.createElement("div"), { className: "cab-t" }) : cab.firstElementChild, fim = [];
  if (txt.parentElement !== cab) { txt.append(...cab.childNodes); cab.append(txt); } cab.classList.add("cab-j");
  let barra = () => {};
  if (A.xp) { const x = document.createElement("div"); x.className = "cab-x"; txt.append(x); barra = () => { x.innerHTML = faixa(...A.xp(P, ctx.D)); }; barra(); }
  const m = mascote(cab, A.fala, barra); fim.push(m.desmontar); ctx.mediador = m; fim.push(() => { if (ctx.mediador === m) ctx.mediador = null; });
  if (A.quem && !fundo) { const d = document.createElement("section"); d.className = "visita"; d.setAttribute("aria-label", "Cientista convidado"); fim.push(convidado(d, CIENTISTAS.find(c => c.id === A.quem), A.tit, ctx)); if (A.logo) cab.after(d); else el.append(d); }
  return () => fim.forEach(f => f());
}
