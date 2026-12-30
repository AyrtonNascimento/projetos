/* Roletas do NOX · Reducery no cabeçalho de cada área, com balão de fala. */
import { $ } from "../../geometriamolecular/js/util.js";
import { suporta3D } from "./festa.js";

const sorteia = l => l[Math.floor(Math.random() * l.length)];
const BOAS = ["Muito bem! A conta fechou.", "Isso! O sinal e o número estão certos.", "Certo! Mais elétrons para o baú."], QUASE = ["Quase. Confira o sinal: quem atrai mais os elétrons fica negativo.", "Refaça a soma: ela precisa dar a carga da substância.", "Tudo bem errar aqui. Leia a resolução e tente a próxima."];
export const DESENHO = `<svg viewBox="0 0 80 84" aria-hidden="true"><path d="M24 46h32l10 36H14Z" fill="#0062b8"/><path d="M13 79h54v4H13Z" fill="#ffd21c"/><circle cx="40" cy="36" r="15" fill="#d9a07a"/><path d="M26 38q14 10 28 0l-6 22-8 8-8-8Z" fill="#f7f9ff"/><g fill="#fff" stroke="#ffd21c" stroke-width="2.4"><circle cx="34" cy="34" r="5"/><circle cx="46" cy="34" r="5"/></g><circle cx="34" cy="34" r="2.2"/><circle cx="46" cy="34" r="2.2"/><path d="M36 45q4 3 8 0" fill="none" stroke="#10161a" stroke-width="2" stroke-linecap="round"/><path d="M40 0 54 25H26Z" fill="#5f00a5"/><path d="M18 24h44v5H18Z" fill="#5f00a5"/><path d="M26 21h28v4H26Z" fill="#ffd21c"/><path d="M69 34v48" stroke="#7a4a22" stroke-width="3"/><circle cx="69" cy="29" r="5" fill="#ff4a3d"/><ellipse cx="69" cy="29" rx="10" ry="3.6" fill="none" stroke="#0099f0" stroke-width="1.6"/></svg>`;
const ROTULO = "Reducery, o mago da química: túnica azul, barba branca, óculos de proteção, chapéu roxo com a letra e e o sinal de menos, e um cajado com um átomo na ponta";

export function mascote(el, fala){
  const d = document.createElement("div"); d.className = "tetra"; d.innerHTML = `<p class="balao" role="status"></p><div class="tetra-c">${suporta3D() ? "" : DESENHO}</div>`; el.appendChild(d);
  const b = $(".balao", d), c = $(".tetra-c", d), dizer = t => { b.textContent = t; }; let cena = null, vivo = true; dizer(fala);
  const resp = e => { dizer(sorteia(e.detail ? BOAS : QUASE)); if (cena) cena.reagir(e.detail ? "certa" : "errada"); }; document.addEventListener("nox:resposta", resp);
  const reage = e => { dizer(e.detail ? sorteia(["Isso mesmo!", "Muito bem observado.", "Certo! Você seguiu os elétrons."]) : sorteia(["Quase. Siga os elétrons: quem perde se oxida.", "Tudo bem errar aqui. Veja a explicação."])); if (cena) cena.reagir(e.detail ? "certa" : "errada"); }; document.addEventListener("nox:reagir", reage);
  if (suporta3D()) import("./cena3d.js").then(({ Cena }) => { if (!vivo) return; cena = new Cena(c, { quem: "mago", rotulo: ROTULO }); cena.reagir("acena"); }).catch(e => { console.error(e); c.innerHTML = DESENHO; });
  return { dizer, desmontar(){ vivo = false; document.removeEventListener("nox:resposta", resp); document.removeEventListener("nox:reagir", reage); if (cena) cena.destruir(); } };
}
const FALAS = {
  aprender: "Primeiro a ideia, depois a conta. Leia com calma, eu espero.",
  jogar: "Oi, eu sou Reducery! Está pronto para os novos desafios? Vem comigo!",
  laboratorio: "Dê o seu palpite antes de ver o resultado. É assim que se faz ciência!",
  cotidiano: "O NOX está em toda parte. Olhe para quem perde elétrons.",
  cartas: "Aqui ficam todas as cartas do jogo. Pense na resposta antes de virar.",
  calcular: "Escreva uma fórmula. Vamos fazer a conta juntos, um passo de cada vez.",
  tabela: "Toque em um elemento para ver os NOX mais comuns dele.",
  simulado: "Sem pressa. Leia, faça a conta e só então marque.",
  enem: "Primeiro ache a pergunta, depois volte ao texto. O NOX quase sempre mostra o caminho.",
  diario: "Todo cientista anota o que deu errado. É daí que vêm as descobertas!",
  manual: "Do preparo da aula à validação: está tudo aqui, passo a passo.",
  sala: "A turma toda na mesma roda! Digite o código e venha.",
  turmas: "Uma turma, um código. Assim todo mundo se encontra.",
  professor: "Colega, a turma é sua: monte a roleta do seu jeito!",
  sobre: "Aqui está de onde vem cada informação, e o que ainda falta confirmar."
};
/* chamada por app.js depois de cada página: põe o mago ao lado do título */
export function vestir(el, r, ctx){
  const cab = $(".cab", el); if (!FALAS[r] || !cab) return () => {};
  const t = document.createElement("div"); t.className = "cab-t"; t.append(...cab.childNodes); cab.append(t); cab.classList.add("cab-j");
  const m = ctx.mago = mascote(cab, FALAS[r]); return () => { m.desmontar(); if (ctx.mago === m) ctx.mago = null; };
}
