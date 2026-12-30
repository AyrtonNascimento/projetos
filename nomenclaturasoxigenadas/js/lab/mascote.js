/* OxiNomes · o Nomi com balão de fala em cada área da página das moléculas. O desenho e a cena são comuns (../../../mascote/). */
import { $ } from "../../../geometriamolecular/js/util.js"; import { suporta3D } from "./molecula.js"; import { PONTOS } from "../xp.js"; import { calmo } from "./festa.js"; import { desenho } from "../../../mascote/mascote.js";
const AREAS = {
  moleculas: { fala: "Abra uma molécula, gire e compare com o nome: onde está cada parte dele?", xp: (P, D) => [`Cada molécula explorada vale ${PONTOS.vista} XP`, P.vistas.length, D.moleculas.length, "exploradas"] },
  molecula: { fala: "Toque em um átomo ou em uma ligação: eu conto o que é. Depois confira os carbonos com o prefixo do nome." },
  comparar: { fala: "Mude só uma parte do nome e veja o que muda na molécula." }, ra: { fala: "Ponha a molécula na mesa e ande em volta dela." },
  rv: { fala: "Aqui você entra na molécula. Sente-se antes de pôr os óculos." }, cartoes: { fala: "Imprima, recorte e aponte a câmera: a molécula sai do papel." } };
function mascote(el, fala, aoXp){
  const d = document.createElement("div"); d.className = "tetra"; d.innerHTML = `<p class="balao" role="status"></p><div class="tetra-c">${suporta3D() ? "" : desenho("nomi")}</div>`; el.appendChild(d); $(".balao", d).textContent = fala;
  const c = $(".tetra-c", d); let palco = null, vivo = true; const ponto = () => { aoXp(); if (palco && !palco.acao) palco.reagir("acena"); }; document.addEventListener("qo:xp", ponto);
  if (suporta3D()) import("../../../mascote/palco.js").then(({ Palco }) => { if (!vivo) return; palco = new Palco(c, "nomi", calmo); palco.reagir("acena"); }).catch(e => { console.error(e); c.innerHTML = desenho("nomi"); });
  return () => { vivo = false; document.removeEventListener("qo:xp", ponto); palco?.destruir(); };
}
/* chamada por app.js depois de cada página: completa o cabeçalho e devolve como desmontar */
export function vestir(el, r, ctx){
  const A = AREAS[r], cab = $(".cab, .m-cab", el); if (!A || !cab || $(".tetra", el)) return () => {};
  const txt = cab.firstElementChild.matches("h1") ? Object.assign(document.createElement("div"), { className: "cab-t" }) : cab.firstElementChild; if (txt.parentElement !== cab) { txt.append(...cab.childNodes); cab.append(txt); } cab.classList.add("cab-j"); let barra = () => {};
  if (A.xp) { const x = document.createElement("div"); x.className = "cab-x"; txt.append(x); barra = () => { const [t, v, n, f] = A.xp(ctx.progresso.dados, ctx.D); x.innerHTML = `<p>${t}. <b>${v} de ${n}</b> ${f}.</p><div class="xpb" aria-hidden="true"><i style="width:${Math.max(2, v / n * 100)}%"></i></div>`; }; barra(); }
  return mascote(cab, A.fala, barra);
}
