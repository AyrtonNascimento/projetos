/* AzoCartas · Desafios: os quatro selos do Feiticeiro Químico (sozinho ou em equipe) e cinco treinos curtos. #/desafios ou #/desafios/<id>
   Sem tempo, sem vidas e sem multa. O que foi errado volta no próprio treino e fica guardado em "Rever o que errei". */
import { $, $$, tocar, confete, guardado, guardar } from "./util.js"; import { BARALHO, FUNCOES, func, falaCarta } from "./cartas.js"; import { bt3d } from "./ver3d.js"; import { MOL } from "./moleculas.js"; import { embaralhar } from "./motor.js"; import { desafio, NIVEL, PERTO } from "./desafio.js"; import { cartaSVG, versoSVG, fonte } from "./arte.js"; import { perguntar } from "./pergunta.js"; import { reagir, vestir } from "./mascote.js";
const F = Object.keys(FUNCOES), K = Object.keys(MOL), sai = L => L[Math.floor(Math.random() * L.length)], daF = f => K.filter(k => MOL[k].f === f), um = f => `${FUNCOES[f].art} ${FUNCOES[f].um}`, unid = f => `<a href="#/aprender/${F.indexOf(f) + 2}">${FUNCOES[f].nome}</a>`;
const cf = f => sai(BARALHO.filter(c => c.tipo === "CF" && c.valor === f)), ce = f => sai(BARALHO.filter(c => c.tipo === "CE" && func(c) === f));
const TREINOS = [["identificar", "Que função é esta?", "Dez estruturas. Diga a função de cada uma."], ["pares", "Ligue os pares", "Quatro funções e quatro estruturas misturadas."], ["memoria", "Memória das funções", "Doze cartas viradas. Junte cada função com a sua estrutura."], ["aprendiz", "O aprendiz acertou?", "Ele dá uma função e um motivo. Você confere."], ["rever", "Rever o que errei", "As estruturas que você errou nas partidas e nos treinos."]];

export async function montar(el, ctx, [id]){
  await fonte; let vivo = true, pronto = false; const P = ctx.P, bastao = () => ctx.forma() === "bastao", volta = `<a class="bt" href="#/desafios">Todos os desafios</a>`;
  const T = TREINOS.find(t => t[0] === id), cab = (t, d) => { el.innerHTML = `<div class="cab"><h1>${t}</h1><p>${d}</p></div><div id="dA"></div>`; if (pronto) vestir(el, "desafios"); return $("#dA", el); };
  const acabou = k => { P.treino[k] = (P.treino[k] || 0) + 1; ctx.salvar(); }, fecho = (A, h, corpo, de) => { tocar("festa"); A.innerHTML = `<section class="rel"><h2 tabindex="-1">${h}</h2>${corpo}<div class="linha"><button type="button" class="bt pri" data-de>Fazer de novo</button>${volta}</div></section>`; $("[data-de]", A).onclick = de; $("h2", A).focus({ preventScroll: true }); scrollTo(0, 0); };
  /* no celular, a explicação empurra a tela para baixo: a próxima pergunta começa de novo no alto */
  const subir = A => { if (A.getBoundingClientRect().top < 60) A.scrollIntoView({ block: "start" }); };
  const reverLinha = L => { const U = [...new Set(L)]; return U.length ? `<p>Vale rever: ${U.map(unid).join(", ")}.</p>` : "<p>Você acertou tudo de primeira.</p>"; };

  function inicio(){
    const c = { nivel: 1, n: 1, ...guardado("selos", {}) }, dif = P.rever.length;
    el.innerHTML = `<div class="cab"><h1>Desafios</h1><p>Aqui não há sorte, tempo nem multa. Só a Química das cartas.</p></div>
      <section class="selos-c"><div class="sc-f" aria-hidden="true">${cartaSVG({ tipo: "feiticeiro", cor: null })}</div><div><h2>Os quatro selos do Feiticeiro Químico</h2><p class="texto">Cada função guarda um selo. Acerte o desafio dela para abrir. Se errar, o selo volta no fim da fila, com outra pergunta.</p><form><fieldset class="sc-n"><legend>Nível</legend>${[1, 2, 3].map(k => `<label class="op-r"><input type="radio" name="nivel" value="${k}" ${k === +c.nivel ? "checked" : ""}><span><b>${NIVEL[k][0]}</b><span>${NIVEL[k][1]}.${P.selos[k] ? ` Você já abriu ${P.selos[k]} ${P.selos[k] === 1 ? "vez" : "vezes"}.` : ""}</span></span></label>`).join("")}</fieldset><div class="linha"><label class="campo">Quem joga<select name="n"><option value="1">Uma pessoa</option>${[2, 3, 4, 5, 6, 7, 8, 9].map(k => `<option value="${k}" ${k === +c.n ? "selected" : ""}>Equipe de ${k} grupos</option>`).join("")}</select></label><button class="bt pri grande">Abrir os selos</button></div><p class="mini">Em equipe, os grupos respondem um de cada vez, no mesmo aparelho, e ganham juntos.</p></form></div></section>
      <section class="bloco"><h2>Treinos curtos</h2><ul class="uns">${TREINOS.map(([k, t, d]) => `<li><a href="#/desafios/${k}"><span><b>${t}</b>${d}</span><small>${k === "rever" ? (dif ? `${dif} ${dif === 1 ? "estrutura" : "estruturas"}` : "nada para rever") : P.treino[k] ? `✓ feito ${P.treino[k]} ${P.treino[k] === 1 ? "vez" : "vezes"}` : "ainda não feito"}</small></a></li>`).join("")}</ul></section>`;
    const f = $("form", el); f.onsubmit = e => { e.preventDefault(); const o = { nivel: +f.nivel.value, n: +f.n.value }; guardar("selos", o); location.hash = "#/desafios/selos"; };
  }

  async function selos(){
    const c = { nivel: 1, n: 1, ...guardado("selos", {}) }, nv = NIVEL[c.nivel] ? +c.nivel : 1, N = Math.min(9, Math.max(1, +c.n || 1)), fila = embaralhar(F), aberto = [], errou = []; let i = 0;
    const A = cab("Os quatro selos", `Nível ${NIVEL[nv][0]}${N > 1 ? `, em equipe de ${N} grupos` : ""}.`); A.innerHTML = `<ul class="selos" aria-label="Selos"></ul><p class="guia-j" id="dV" role="status"></p><div id="dQ"></div>`;
    const mostra = () => { $(".selos", A).innerHTML = F.map((f, k) => aberto.includes(f) ? `<li class="ab">${FUNCOES[f].nome}</li>` : `<li><span class="sr">Selo ${k + 1}, </span>fechado</li>`).join(""); $("#dV", A).innerHTML = `${aberto.length} de 4 selos abertos.${N > 1 ? ` <b>Grupo ${i % N + 1}</b> responde, e os outros podem ajudar.` : ""}`; };
    while (fila.length) { const alvo = fila.shift(); const d = desafio([alvo], Math.random, nv); mostra();
      subir(A); const r = await perguntar($("#dQ", A), { ...d, sub: "" }, { bastao: bastao() || d.bastao, voltar: "Sair dos selos", segue: fila.length ? "Próximo selo" : "Continuar", aoResponder: reagir }); if (!vivo) return; if (r.voltou) { location.hash = "#/desafios"; return; }
      ctx.resposta(d.f, r.ok, "feiticeiro", d.mol); if (r.ok) aberto.push(alvo); else { errou.push(d.f); fila.push(alvo); } i++; }
    P.selos[nv] = (P.selos[nv] || 0) + 1; ctx.salvar(); confete(); fecho(A, N > 1 ? "A equipe abriu os quatro selos!" : "Você abriu os quatro selos!", `<p>Foram ${i} desafios no nível ${NIVEL[nv][0]}.${nv < 3 ? ` O próximo nível é ${NIVEL[nv + 1][0]}.` : ""}</p>${reverLinha(errou)}`, selos);
  }

  /* sequência de perguntas com histórico; cada erro volta uma vez no fim */
  async function serie(k, L, fazer, q){
    const A = $("#dA", el), errou = []; let certas = 0, total = 0; A.innerHTML = `<p class="guia-j" id="dV" role="status"></p><div id="dQ"></div>`;
    for (let i = 0; i < L.length; i++) { const x = L[i]; $("#dV", A).textContent = `${i + 1} de ${L.length}`; subir(A); const r = await perguntar($("#dQ", A), fazer(x), { bastao: bastao(), segue: i + 1 < L.length ? "Próxima" : "Ver o resultado", aoResponder: reagir }); if (!vivo) return null; total++; ctx.resposta(x.f, r.ok, q, x.mol); if (r.ok) certas++; else { errou.push(x.f); if (!x.de) L.push({ ...x, de: true }); } }
    return { certas, total, errou };
  }
  const perguntaFuncao = x => ({ t: "Que função é esta?", mostra: [x.mol], op: F.map(k => ({ t: FUNCOES[k].nome, ok: k === x.f })), ex: `É ${um(x.f)}: ${MOL[x.mol].nome}. ${FUNCOES[x.f].porque}` });
  async function identificar(){ /* as quatro funções duas vezes e mais duas, com preferência para as que têm mais erros */
    cab(T[1], T[2]); const fr = [...F].sort((a, b) => taxa(a) - taxa(b)).slice(0, 3), usa = new Set(), L = embaralhar([...F, ...F, ...fr.slice(0, 2)]).map(f => { const mol = sai(daF(f).filter(k => !usa.has(k))); usa.add(mol); return { f, mol }; });
    const r = await serie("identificar", L, perguntaFuncao, "associa"); if (!r) return; acabou("identificar"); fecho($("#dA", el), "Treino concluído", `<p>${r.certas} respostas certas em ${r.total}.</p>${reverLinha(r.errou)}`, identificar); }
  const taxa = f => { const [c, t] = P.top[f] || [0, 0]; return t ? c / t : 0.5; };
  async function aprendiz(){
    cab(T[1], T[2]); const S = embaralhar([true, true, true, true, false, false, false, false]), L = embaralhar([...F, sai(F)]).map((f, i) => ({ f, mol: sai(daF(f)), diz: S[i] ? f : sai(PERTO[f]) }));
    const r = await serie("aprendiz", L, x => ({ t: `“É ${um(x.diz)}. ${FUNCOES[x.diz].porque}”`, sub: "O aprendiz está certo?", mostra: [x.mol], op: [{ t: "Sim, está certo", ok: x.diz === x.f }, { t: "Não, ele errou", ok: x.diz !== x.f }], ex: `É ${um(x.f)}. ${FUNCOES[x.f].porque}` }), "justifica"); if (!r) return; acabou("aprendiz"); fecho($("#dA", el), "Treino concluído", `<p>${r.certas} respostas certas em ${r.total}.</p>${reverLinha(r.errou)}`, aprendiz); }
  async function rever(){
    const A = cab(T[1], T[2]); if (!P.rever.length) { A.innerHTML = `<p>Nenhuma estrutura para rever agora. Quando você errar uma, ela aparece aqui.</p><p class="linha">${volta}</p>`; return; }
    const r = await serie("rever", embaralhar(P.rever).slice(0, 10).map(mol => ({ mol, f: MOL[mol].f })), perguntaFuncao, "associa"); if (!r) return; fecho($("#dA", el), "Revisão concluída", `<p>${P.rever.length ? `Ainda ${P.rever.length === 1 ? "falta uma estrutura" : `faltam ${P.rever.length} estruturas`}.` : "Você acertou todas as que tinha errado."}</p>`, rever); }

  function pares(){
    const A = cab(T[1], "Toque em uma estrutura e depois na função dela. Também vale começar pela função."), f4 = embaralhar(F).slice(0, 4), E = embaralhar(f4).map(ce), C = embaralhar(f4).map(cf), errou = new Set(), feito = new Set(); let s = null;
    A.innerHTML = `<p class="guia-j" id="dV" role="status">Escolha uma carta.</p><div class="pares"><div role="group" aria-label="Estruturas">${E.map((c, i) => bt(c, "e" + i)).join("")}</div><div role="group" aria-label="Funções">${C.map((c, i) => bt(c, "c" + i)).join("")}</div></div><div id="dR"></div>`; const V = $("#dV", A), de = k => (k[0] === "e" ? E : C)[+k[1]];
    $$("[data-k]", A).forEach(b => { b.onclick = () => { const k = b.dataset.k; if (feito.has(k)) return; if (!s || s[0] === k[0]) { s = s === k ? null : k; $$("[data-k]", A).forEach(x => x.setAttribute("aria-pressed", String(x.dataset.k === s))); V.textContent = s ? (s[0] === "e" ? "Agora escolha a função." : "Agora escolha a estrutura.") : "Escolha uma carta."; return; }
      const e = k[0] === "e" ? k : s, c = k[0] === "e" ? s : k, f = func(de(e)), ok = f === func(de(c)); reagir(ok); tocar(ok ? "certa" : "ainda"); if (!errou.has(e)) ctx.resposta(f, ok, "associa", de(e).valor); s = null; $$("[data-k]", A).forEach(x => x.setAttribute("aria-pressed", "false"));
      if (!ok) { errou.add(e); V.innerHTML = `<b>Não combinam.</b> A carta diz ${FUNCOES[func(de(c))].nome.toLowerCase()}: ${FUNCOES[func(de(c))].porque}`; return; }
      feito.add(e).add(c); [e, c].forEach(x => { const y = $(`[data-k="${x}"]`, A); y.classList.add("ok"); y.setAttribute("aria-label", `${falaCarta(de(x))}. Ligada: ${FUNCOES[f].nome}`); y.insertAdjacentHTML("beforeend", `<span>✓ ${FUNCOES[f].nome}</span>`); }); V.innerHTML = `<b>Combinam.</b> É ${um(f)}. ${FUNCOES[f].porque}`;
      if (feito.size === 8) { acabou("pares"); $("#dR", A).innerHTML = `<p><b>Pares completos.</b></p>${reverLinha([...errou].map(x => func(de(x))))}<div class="linha"><button type="button" class="bt pri" data-de>Outros pares</button>${bt3d(E.map(c => c.valor), "Ver as quatro em 3D, RA e RV")}${volta}</div>`; tocar("festa"); const d = $("[data-de]", A); d.onclick = pares; d.focus(); } }; });
  }
  const bt = (c, k) => `<button type="button" class="carta" data-k="${k}" aria-pressed="false" aria-label="${falaCarta(c)}">${cartaSVG(c, { bastao: bastao() })}</button>`;

  function memoria(){ /* as cartas erradas ficam à mostra até o próximo toque: não é preciso decorar com pressa */
    const A = cab(T[1], "Vire duas cartas. Uma função e uma estrutura dela formam um par. As que não combinam ficam à mostra até você tocar em outra."), L = embaralhar(embaralhar(F).slice(0, 6).flatMap(f => [cf(f), ce(f)])), ok = new Set(); let v = [], tent = 0;
    A.innerHTML = `<p class="guia-j" id="dV" role="status">Vire a primeira carta.</p><div class="memo" role="group" aria-label="Doze cartas">${L.map((_, i) => `<button type="button" class="carta" data-m="${i}"></button>`).join("")}</div><div id="dR"></div>`; const V = $("#dV", A), B = $$("[data-m]", A);
    const pinta = i => { const a = ok.has(i) || v.includes(i); B[i].innerHTML = a ? cartaSVG(L[i], { bastao: bastao(), grupo: ok.has(i) }) : versoSVG(); B[i].classList.toggle("ok", ok.has(i)); B[i].setAttribute("aria-label", `Carta ${i + 1}: ${a ? falaCarta(L[i]) + (ok.has(i) ? ", par formado" : "") : "virada para baixo"}`); }; B.forEach((_, i) => pinta(i));
    B.forEach((b, i) => { b.onclick = () => { if (ok.has(i) || v.length === 1 && v[0] === i) return; if (v.length === 2) { const a = v; v = []; a.forEach(pinta); } v.push(i); pinta(i); tocar("tique"); if (v.length < 2) { V.innerHTML = `${falaCarta(L[i])}. Vire outra.`; return; }
      tent++; const [x, y] = v.map(k => L[k]), f = func(x); if (f !== func(y)) { V.innerHTML = x.tipo === y.tipo ? (x.tipo === "CF" ? "São duas funções. Procure uma estrutura." : "São duas estruturas de funções diferentes.") : `<b>Não combinam.</b> A estrutura não é ${um(func(x.tipo === "CF" ? x : y))}.`; return; }
      v.forEach(k => ok.add(k)); const a = v; v = []; a.forEach(pinta); tocar("certa"); reagir(true); ctx.ponto("associa"); V.innerHTML = `<b>Par formado.</b> ${FUNCOES[f].porque}`;
      if (ok.size === 12) { acabou("memoria"); confete(); tocar("festa"); $("#dR", A).innerHTML = `<p><b>Seis pares em ${tent} tentativas.</b></p><div class="linha"><button type="button" class="bt pri" data-de>Jogar de novo</button>${bt3d(L.filter(c => c.tipo === "CE").map(c => c.valor), "Ver as seis em 3D, RA e RV")}${volta}</div>`; const d = $("[data-de]", A); d.onclick = memoria; d.focus(); } }; });
  }
  ({ selos, identificar, pares, memoria, aprendiz, rever }[id] || inicio)(); pronto = true; return { desmontar(){ vivo = false; } };
}
