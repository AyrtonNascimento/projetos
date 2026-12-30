/* OxiNomes · auditoria: a carta impressa e a carta corrigida, com a decisão do autor, e o equilíbrio das partidas */
import { $, esc } from "./util.js"; import { CARTAS, BARALHO, FUNCOES7, CORES, func } from "./cartas.js"; import { MOL } from "./moleculas.js"; import * as M from "./motor.js"; import { cartaSVG, fonte } from "./arte.js"; import { bt3d } from "./ver3d.js";
const CN = CARTAS.filter(c => c.tipo === "CN"), F = Object.keys(FUNCOES7);
const GRUPOS = [
  ["contagem", "A contagem começou pela ponta errada", "O grupo funcional deve ficar com o menor número possível. Lendo a cadeia pela outra ponta, o número diminui. O composto é o mesmo."],
  ["posicao", "Faltava o número da posição", "Sem o número, o nome serve para mais de um composto. O autor confirmou qual é cada um."],
  ["acido", "Faltava a palavra “ácido”", "Todo nome de ácido carboxílico começa com ela."],
  ["fenol", "Fenóis com o nome de benzeno", "Quando a hidroxila é o grupo principal, o nome termina em “fenol”, que já mostra a função. O carbono da hidroxila é o 1, e os ramos entram em ordem alfabética."],
  ["repetida", "Uma carta repetida que virou outra", "O 1-hidróxi-4-metil-benzeno aparecia em duas cartas, uma vermelha e uma azul. A vermelha ficou. A azul virou 2-metilfenol."],
  ["grafia", "Só a escrita", "Mudam hifens, acentos e o lugar do número. O composto é o mesmo."] ];
const fig = (c, o, t) => `<figure>${cartaSVG(c, o)}<figcaption>${t}</figcaption></figure>`;
const par = c => `<li>${fig(c, {}, "Carta do jogo")}${fig(c, { estrutura: true, grupo: true }, "Estrutura")}<div><p>No papel: <s>${esc(c.papel)}</s></p><p>Agora: <b>${MOL[c.valor].nome}</b>${c.usual ? ` ou ${c.usual}` : ""}</p><p>${MOL[c.valor].nota}</p>${bt3d([c.valor], "Ver em 3D", "bt sutil")}</div></li>`;
export async function montar(el){
  await fonte; const iguais = CN.filter(c => c.tipoAj === "igual"), n = (L, t, f) => L.filter(c => c.tipo === t && func(c) === f).length;
  el.innerHTML = `<div class="cab"><h1>Auditoria das cartas</h1><p>Lemos as 17 pranchas do jogo de papel, com ${CARTAS.length} cartas, e conferimos cada nome com a estrutura. As mudanças abaixo foram aprovadas pelo autor em 30/12/2026.</p></div>
    <section class="aud"><h2>As cartas de cada função</h2><p class="texto">As cartas de número, as especiais e as de função são as mesmas do <a href="../oxicartas/">OxiCartas</a>. Mudam as ${CN.length} cartas de nome. Os ácidos carboxílicos tinham doze cartas de função, e as outras, oito: as quatro repetidas saíram, e o baralho ficou com ${BARALHO.length} cartas.</p>
      <div class="rolavel"><table class="freq"><caption>Cartas de cada função</caption><thead><tr><th scope="col">Função</th><th scope="col">Função (CF) no papel</th><th scope="col">Função (CF) agora</th><th scope="col">Nome (CN)</th></tr></thead><tbody>${F.map(f => `<tr><th scope="row">${FUNCOES7[f].nome}</th><td>${n(CARTAS, "CF", f)}</td><td>${n(BARALHO, "CF", f)}</td><td>${n(CARTAS, "CN", f)}</td></tr>`).join("")}</tbody></table></div></section>
    ${GRUPOS.map(([k, t, p]) => `<section class="aud"><h2>${t}</h2><p class="texto">${p}</p><ul class="par">${CN.filter(c => c.tipoAj === k).map(par).join("")}</ul></section>`).join("")}
    <section class="aud"><h2>Estas não mudaram</h2><p class="texto">Os nomes já estavam certos. Só saiu a letra maiúscula do começo, para todas as cartas ficarem iguais.</p><div class="lote">${iguais.map(c => fig(c, {}, `${MOL[c.valor].formula}, ${CORES[c.cor].nome}`)).join("")}</div></section>
    <section class="aud"><h2>Imprimir as cartas corrigidas</h2><p class="texto">Quem já tem o baralho de papel pode imprimir só os nomes que mudaram. No <a href="#/cartas">Baralho</a>, escolha “Só os nomes que mudaram”.</p></section>
    <section class="aud"><h2>Como conferimos</h2><p class="texto">Cada nome impresso foi transformado em estrutura. O motor de nomenclatura do <a href="../organica/">OrganiLab 3D</a> leu a estrutura e escreveu o nome de volta, sem ver a carta. Ele também disse a função.</p></section>
    <section class="aud"><h2>As partidas são equilibradas?</h2><p class="texto">O botão faz 1.000 partidas entre computadores de mesmo nível, neste aparelho, e mostra quantas cada um venceu.</p><div class="linha"><label class="campo">Jogadores<select id="aN"><option>2</option><option>3</option><option>4</option></select></label><button type="button" class="bt" id="aB">Simular 1.000 partidas</button></div><p id="aR" role="status"></p></section>`;
  $("#aB").onclick = () => { const n = +$("#aN").value, R = $("#aR"); R.textContent = "Jogando…"; setTimeout(() => { const s = M.simular(1000, { n }); R.innerHTML = `Vitórias: ${s.venceu.map((v, i) => `jogador ${i + 1}, <b>${v}</b>`).join("; ")}. Em média, ${s.jogadas} vezes por partida.`; }, 30); };
}
