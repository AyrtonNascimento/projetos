/* OxiCartas · a parte conceitual: como reconhecer a função e uma unidade para cada uma das sete. Os textos das funções vêm do OrganiLab 3D (../../organica/js/conteudo/oxigenadas.js), para o conteúdo ser o mesmo nos dois. */
import { $, tocar, confete } from "./util.js"; import O from "../../organica/js/conteudo/oxigenadas.js"; import { listaUnidades, montarUnidade } from "../../roletasdonox/js/unidade.js";
import { FUNCOES7, BARALHO } from "./cartas.js"; import { MOL } from "./moleculas.js"; import { embaralhar, motivos } from "./motor.js"; import { cartaSVG, fonte } from "./arte.js"; import { acharGrupo } from "./grupo.js"; import { reagir } from "./mascote.js";
const F = Object.keys(FUNCOES7), K = Object.keys(MOL), cond = f => K.find(k => MOL[k].f === f && !MOL[k].an.length) || K.find(k => MOL[k].f === f);
const perg = (p, certa, erradas, ex) => { const A = embaralhar([certa, ...erradas]); return [p, A, A.indexOf(certa), ex]; };
const CONFUSAO = {
  alcool: "OH não basta para ser álcool. No fenol ele está no anel aromático, e no ácido ele divide o carbono com o C=O.",
  fenol: "Se há um CH₂ entre o anel e o OH, a molécula é um álcool, e não um fenol.",
  aldeido: "A diferença para a cetona é o lugar da carbonila. No aldeído ela fica na ponta, com um H. Na fórmula, escreve-se –CHO.",
  cetona: "Se um dos vizinhos da carbonila é H, é aldeído. Se é OH, é ácido. Se é O ligado a carbono, é éster.",
  acido: "A carboxila é uma função só. Não conte como cetona mais álcool.",
  eter: "No éster também há um O entre dois carbonos, mas um deles é o da carbonila.",
  ester: "Compare com o ácido: onde ele tem OH, o éster tem O ligado a outro carbono." };
const PERTO = { alcool: ["fenol", "acido", "eter"], fenol: ["alcool", "acido", "eter"], aldeido: ["cetona", "acido", "ester"], cetona: ["aldeido", "ester", "acido"], acido: ["ester", "aldeido", "alcool"], eter: ["ester", "alcool", "cetona"], ester: ["acido", "eter", "cetona"] };
const PRIMEIRA = () => ({ t: "Como reconhecer a função", r: "O grupo funcional e duas perguntas que resolvem quase tudo.", obj: "Ao fim, você saberá achar o grupo funcional e dar nome à função de uma estrutura.",
  hip: ["O que faz duas moléculas serem da mesma função?", ["Ter o mesmo número de carbonos", "Ter o mesmo grupo de átomos em volta do oxigênio", "Ter o mesmo cheiro"]],
  txt: [["O grupo funcional", "É o conjunto de átomos que dá à molécula o comportamento típico da função. Nas funções deste jogo, ele sempre tem oxigênio. O resto da cadeia pode crescer ou se ramificar, e a função continua a mesma."],
    ["Primeira pergunta: há C=O?", "O C=O se chama carbonila. Se ela existe, veja o que mais está ligado ao carbono dela. Com H, é aldeído. Com dois carbonos, é cetona. Com OH, é ácido carboxílico. Com O ligado a outro carbono, é éster."],
    ["Segunda pergunta, se não há C=O", "Veja o oxigênio. OH em carbono só com ligações simples é álcool. OH direto no anel aromático é fenol. O entre dois carbonos é éter."]],
  ex: ["Mesmos átomos, funções diferentes", "CH₃–CH₂–CHO e CH₃–CO–CH₃ têm a fórmula C₃H₆O. Na primeira, a carbonila está na ponta: é um aldeído, o propanal. Na segunda, está entre dois carbonos: é uma cetona, a propanona."],
  erro: "No jogo, duas cartas da mesma cor combinam, mas isso não quer dizer que sejam da mesma função.",
  q: [perg("Uma estrutura tem C=O ligado a dois carbonos. Que função é?", "Cetona", ["Aldeído", "Éter", "Éster"], FUNCOES7.cetona.porque), perg("Que par de funções tem OH e não tem C=O?", "Álcool e fenol", ["Ácido e éster", "Aldeído e cetona", "Éter e éster"], "No álcool, o OH está em carbono saturado. No fenol, no anel aromático. O ácido também tem OH, mas com C=O no mesmo carbono."), perg("A cadeia de um álcool ganhou dois carbonos. A função muda?", "Não, o grupo funcional é o mesmo", ["Sim, vira éter", "Sim, vira cetona", "Só se a cadeia ficar aberta"], "O que define a função é o grupo funcional, e não o tamanho da cadeia."), perg("Qual destas fórmulas é de um éster?", "CH₃–CO–O–CH₃", ["CH₃–O–CH₃", "CH₃–CO–CH₃", "CH₃–COOH"], FUNCOES7.ester.porque)] });
const unidade = f => { const u = O[f], G = u.e[0], N = FUNCOES7[f], tx = x => x.charAt(0).toUpperCase() + x.slice(1), certa = MOL[cond(f)].cond;
  return { f, t: N.nome, r: `${G.geral}. ${u.k[0].replace(/ (Sufixo|Nome).*$/, "")}`, obj: `Ao fim, você saberá reconhecer ${N.art} ${N.um} e explicar o que prova a função.`, hip: [u.d.q, u.d.op], txt: [["No dia a dia", u.d.x], ["A resposta da pergunta", tx(u.d.r)], [`O grupo funcional: ${G.geral}`, `${N.porque} ${G.car.join(" ")}`], ["Como ele se comporta", u.i[0].l.filter(([t]) => ["Forças", "Ebulição", "Fusão e ebulição", "Água"].includes(t)).map(([t, x]) => `<b>${t}.</b> ${x}`).join(" ")]], ex: [u.a[0][0], u.a[0][1]], erro: CONFUSAO[f],
    q: [perg(`Qual destas estruturas é ${N.art} ${N.um}?`, certa, PERTO[f].map(g => MOL[cond(g)].cond), N.porque), perg("O que prova a função?", N.porque, motivos(f).filter(g => g !== f).map(g => FUNCOES7[g].porque), `As outras frases descrevem funções parecidas com ${N.art} ${N.um}.`), ...u.q.filter(q => !q.t && !q.m && q.n !== "superior").map(q => perg(q.p, q.op[0], q.op.slice(1), q.ex))] }; };
export async function montar(el, ctx, [n]){
  await fonte; const P = ctx.P, U = [PRIMEIRA(), ...F.map(unidade)], i = +n - 1, feitas = k => Math.min(+P.unid[k + 1] || 0, U[k].q.length), cf = f => BARALHO.find(c => c.tipo === "CF" && c.valor === f);
  if (U[i]) return montarUnidade(el, { U, i, tocar: s => { tocar(s); if (s === "certa" || s === "ainda") reagir(s === "certa"); }, praticar: ["#/jogar", "Praticar com as cartas"],
    figura: cx => { if (U[i].f) acharGrupo(cx, ctx, K.filter(k => MOL[k].f === U[i].f)); else cx.innerHTML = `<div class="sete">${F.map((f, k) => `<a href="#/aprender/${k + 2}" aria-label="${FUNCOES7[f].nome}: abrir a unidade">${cartaSVG({ ...cf(f), cor: ["vm", "am", "vd", "az"][k % 4] })}</a>`).join("")}</div>`; },
    aoFechar(t, max){ if (t > (+P.unid[i + 1] || 0)) { const d = t - (+P.unid[i + 1] || 0); P.unid[i + 1] = t; ctx.ponto("conceito", d); } if (t === max) confete(30); } });
  el.innerHTML = `<div class="cab"><h1>Aprenda as funções</h1><p>Uma unidade para começar e uma para cada função. Leia na ordem ou vá direto à dúvida.</p></div>${listaUnidades(U, feitas)}
    <section class="bloco"><h2>Ache o grupo funcional</h2><p>As 35 estruturas do baralho, uma de cada vez. Cada grupo achado pela primeira vez vale 20 XP.</p><div id="aG"></div></section>
    <section class="bloco texto"><h2>Para ir além</h2><p>O <a href="../organica/">OrganiLab 3D</a> traz as mesmas funções com moléculas em 3D, realidade aumentada e virtual, e o caminho para dar nome a elas.</p></section>`;
  acharGrupo($("#aG", el), ctx, embaralhar(K));
}
