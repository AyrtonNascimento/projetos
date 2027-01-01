/* RadioLab 3D · as atividades da aula ao vivo (V9.0, seção 33), como aparecem na tela. Cada uma devolve { atualizar(estado), desmontar }.
   Pergunta, enquete e quadro vêm do OxigenoDados 3D (dadosoxigenados/js/sala-pecas.js); núcleo em 3D, série e cartas são do RadioLab.
   S = { ctx, codigo, host, mandar(acao, corpo), agora(), E (último estado), privado (só quem conduz: ver parcial) } */
import { $, $$, esc, toast, msgErro } from "../../geometriamolecular/js/util.js";
import { simbolo, nomeElemento } from "./elementos.js";
import { baralho, ROT } from "./baralho.js";
import { carta } from "./cartaui.js";
import { UNIDADES, MUNDOS } from "./jornada/indice.js";
import { EXPERIMENTOS } from "./lab/experimentos.js";
import { INVESTIGACOES } from "./lab/investigacoes.js";
import { MUNDO } from "./lab/mundoreal.js";

export const COR_G = ["#4ecca3", "#93b2ff", "#f2c84b", "#ff9a92", "#cda6f5", "#7ee0ff", "#b6f36b", "#ffb86b"];
export const etq = g => g ? `<span class="gr-t" style="--g:${COR_G[g - 1]}">Grupo ${g}</span>` : "";
const nada = { atualizar(){}, desmontar(){} };
const sup = n => String(n).replace(/\d/g, c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]), sub = n => String(n).replace(/\d/g, c => "₀₁₂₃₄₅₆₇₈₉"[c]);
export const notaZA = (z, a) => `${sup(a)}${sub(z)}${simbolo(z) || "?"}`;

/* ---------- desafios de série: os mesmos de api/radiolab-sala.php (o servidor corrige; o teste no Node confere que as listas batem) ---------- */
export const DESAFIOS = [
  { id: "u238-pb206", pai: ["u-238", 92, 238], fim: ["pb-206", 82, 206], t: "Série do urânio-238: do U-238 ao Pb-206" },
  { id: "u235-pb207", pai: ["u-235", 92, 235], fim: ["pb-207", 82, 207], t: "Série do urânio-235: do U-235 ao Pb-207" },
  { id: "th232-pb208", pai: ["th-232", 90, 232], fim: ["pb-208", 82, 208], t: "Série do tório-232: do Th-232 ao Pb-208" },
  { id: "np237-bi209", pai: ["np-237", 93, 237], fim: ["bi-209", 83, 209], t: "Série do neptúnio-237: do Np-237 ao Bi-209" },
  { id: "ra226-pb206", pai: ["ra-226", 88, 226], fim: ["pb-206", 82, 206], t: "Trecho: do Ra-226 ao Pb-206" },
  { id: "rn222-pb206", pai: ["rn-222", 86, 222], fim: ["pb-206", 82, 206], t: "Trecho: do Rn-222 ao Pb-206" },
  { id: "u238-ra226", pai: ["u-238", 92, 238], fim: ["ra-226", 88, 226], t: "Trecho: do U-238 ao Ra-226" },
  { id: "th234-u234", pai: ["th-234", 90, 234], fim: ["u-234", 92, 234], t: "Trecho: do Th-234 ao U-234" }
];
/* cada emissão muda (Z, A) — as mesmas regras do servidor */
export const EMISSAO = { alfa: [-2, -4, "α"], betaMenos: [1, 0, "β⁻"], betaMais: [-1, 0, "β⁺"], captura: [-1, 0, "CE"], gama: [0, 0, "γ"] };
export function aplicar(d, passos){ let [, z, a] = d.pai; const L = [[z, a]]; for (const e of passos) { z += EMISSAO[e][0]; a += EMISSAO[e][1]; L.push([z, a]); } return L; }
export const chegou = (d, passos) => { const L = aplicar(d, passos), [z, a] = L[L.length - 1]; return passos.length > 0 && z === d.fim[1] && a === d.fim[2]; };

/* ---------- núcleo em 3D, o mesmo para todos; quem conduz escolhe a emissão em destaque ---------- */
async function modelo(el, S, a){
  const D = S.ctx.D, n = D.porId.get(a.dados.id); if (!n) { el.innerHTML = `<p class="vazio">Este nuclídeo não está na base.</p>`; return nada; }
  const [C, { montarCena }] = await Promise.all([import("./cenas3d.js"), import("./palco3d.js")]), modos = C.decaiveisDe(D, n); let f = null, palco = null;
  el.innerHTML = `<h2>${esc(n.nome)}</h2><p class="dica">${n.Z} prótons e ${n.N} nêutrons (A = ${n.A}). Gire e aproxime: cada pessoa move o próprio modelo. Dá para abrir em RA e RV pelos botões da cena.</p><div data-fx></div><div class="c3d-slot" data-3d></div>`;
  const item = x => { const m = modos.find(y => y.tipo === x); return m ? [{ rot: `${m.rotulo}: transformação`, f: C.cTransformacao, a: { D, id: n.id, tipo: m.tipo } }] : [{ rot: n.nome, f: C.cNucleo, a: { D, id: n.id, estilo: "bolas" } }]; };
  const pintar = x => {
    f = modos.some(y => y.tipo === x) ? x : ""; const m = modos.find(y => y.tipo === f), p = m && C.produtoDe(D, n, m);
    $("[data-fx]", el).innerHTML = (S.host && modos.length ? `<p class="dica">Mostrar para todos:</p><div class="linha"><button type="button" class="btn peq" data-d="" aria-pressed="${!f}">Só o núcleo</button>${modos.map(y => `<button type="button" class="btn peq" data-d="${y.tipo}" aria-pressed="${y.tipo === f}">${esc(y.rotulo)}</button>`).join("")}</div>` : "")
      + (m ? `<p style="margin-top:10px"><b>${esc(m.rotulo)}:</b> ${esc(n.nome)} → ${p ? esc(p.nome) : "produto fora da base"}.</p>` : S.host ? "" : `<p class="dica">Que emissão este núcleo pode fazer? Observe Z e A.</p>`);
    $$("[data-d]", el).forEach(b => b.onclick = () => S.mandar("destacar", { f: b.dataset.d }));
    if (palco) palco.trocar(item(f)); else palco = montarCena($("[data-3d]", el), { titulo: "Núcleo em 3D da aula", itens: item(f) });
  };
  pintar(a.dados.f);
  return { atualizar(x){ if ((x.dados.f || "") !== f) pintar(x.dados.f || ""); }, desmontar(){ if (palco) palco.destruir(); } };
}

/* ---------- uma página do RadioLab ---------- */
export const ROTULO_C = { unidade: "Unidade da Jornada", jornada: "Mundo da Jornada", investigar: "Investigação", mundoreal: "Mundo Real", laboratorio: "Experimento", nuclideo: "Nuclídeo",
  construtor: "Construtor Nuclear", series: "Mapa das séries", meiavida: "Simulador de meia-vida", cartas: "As cartas", regras: "Regras do jogo", universo: "Universo Nuclear VR" };
export const tituloDe = (rota, D) => { const [t, id] = String(rota).split("/"), L = { unidade: UNIDADES, investigar: INVESTIGACOES, mundoreal: MUNDO, laboratorio: EXPERIMENTOS }[t];
  if (t === "jornada") { const m = MUNDOS.find(x => String(x.n) === id); return m ? `Mundo ${m.n}: ${m.t}` : "Jornada"; }
  if (t === "nuclideo") { const n = D && D.porId.get(id); return n ? n.nome : "Nuclídeo"; }
  const x = L && L.find(y => y.id === id); return x ? x.t : ROTULO_C[t] || "Conteúdo"; };
function conteudo(el, S, a){
  const [t] = a.dados.rota.split("/");
  el.innerHTML = `<p class="q-n">${ROTULO_C[t] || "Conteúdo"}</p><h2>${esc(tituloDe(a.dados.rota, S.ctx.D))}</h2>${a.dados.p ? `<p class="q-p">${esc(a.dados.p)}</p>` : ""}<p>Abre em outra aba. A aula continua nesta.</p><a class="btn pri" href="#/${esc(a.dados.rota)}" target="_blank" rel="noopener">Abrir o conteúdo</a>`;
  return nada;
}

/* ---------- pergunta e enquete ---------- */
async function perguntar(el, S, a){
  const d = a.dados, M = d.m && S.ctx.D.porId.get(d.m); let minha = null, fase = null;
  const tela = x => {
    const rev = x.fase === "revelada", perg = x.tipo === "perg", tot = (x.dist || []).reduce((s, n) => s + n, 0), ver = x.dist && (rev || (S.host && S.privado)), certa = rev ? x.dados.certa : S.host && S.privado ? x.dados.certa : -1;
    if (x.minha !== undefined) minha = x.minha;
    el.innerHTML = `<p class="q-p">${esc(d.p)}</p>${M ? `<p class="dica">Núcleo: <b>${esc(M.nome)}</b> (Z = ${M.Z}, A = ${M.A})</p>` : ""}
      <div class="ops">${d.op.map((o, i) => { const e = null, n = ver ? x.dist[i] : 0, pc = tot ? Math.round(n / tot * 100) : 0;
        return `<button type="button" class="op ${perg && certa === i ? "certa" : ""} ${perg && rev && minha === i && certa !== i ? "errada" : ""}" data-o="${i}" aria-pressed="${minha === i}" ${S.host || x.fase !== "aberta" ? "disabled" : ""}><span>${esc(o)}</span>${ver ? `<span class="parc"><i style="width:${pc}%"></i><b>${n} (${pc}%)</b></span>` : ""}</button>`; }).join("")}</div>
      <div role="status" data-r>${rev ? perg ? `${S.host || minha === null ? "" : `<div class="estado ${x.acertei ? "" : "erro"}"><b>${x.acertei ? "Você acertou." : "Desta vez, não."}</b></div>`}${x.dados.ex ? `<div class="estado neutro">${esc(x.dados.ex)}</div>` : ""}` : `<p class="dica">Enquete encerrada. Não há resposta certa: é o retrato da turma.</p>`
        : S.host ? "" : minha !== null ? `<p class="dica">Resposta enviada. Você pode mudar até ela ser mostrada.</p>` : `<p class="dica">Toque em uma alternativa.</p>`}</div>`;
    $$("[data-o]", el).forEach(b => b.onclick = async () => { const i = +b.dataset.o, antes = minha; minha = i; $$("[data-o]", el).forEach(y => y.setAttribute("aria-pressed", String(y === b))); if (!await S.mandar("responder", { n: a.n, tipo: a.tipo, resposta: i })) { minha = antes; $$("[data-o]", el).forEach(y => y.setAttribute("aria-pressed", String(+y.dataset.o === antes))); } else if ($("[data-r]", el)) $("[data-r]", el).innerHTML = `<p class="dica">Resposta enviada. Você pode mudar até ela ser mostrada.</p>`; });
    if (rev && fase === "aberta" && perg && x.acertei !== undefined) document.dispatchEvent(new CustomEvent("qo:resposta", { detail: x.acertei }));
    fase = x.fase;
  };
  tela(a); let chave = "";
  return { atualizar(x){ const k = x.fase + (S.host && S.privado ? JSON.stringify(x.dist) : ""); if (k !== chave) { chave = k; tela(x); } }, desmontar(){} };
}

/* ---------- construir a série, cada um ou em grupo (com caneta) ---------- */
function desenhoSerie(d, passos){
  const L = aplicar(d, passos);
  return `<ol class="sr-c">${L.map(([z, a], i) => `<li>${i ? `<span class="sr-e" aria-label="emissão ${EMISSAO[passos[i - 1]][2]}">${EMISSAO[passos[i - 1]][2]} →</span>` : ""}<b>${notaZA(z, a)}</b></li>`).join("")}</ol>`;
}
function serie(el, S, a){
  const d = DESAFIOS.find(x => x.id === a.dados.d), cada = a.modo === "cada";
  if (!d) { el.innerHTML = `<p class="vazio">Desafio desconhecido.</p>`; return nada; }
  const alvo = `<p class="q-p">${esc(a.dados.p || d.t)}</p><p>Do <b>${notaZA(d.pai[1], d.pai[2])}</b> (${esc(nomeElemento(d.pai[1]))}) até o <b>${notaZA(d.fim[1], d.fim[2])}</b> (${esc(nomeElemento(d.fim[1]))}), uma emissão por vez.</p>`;
  if (S.host) {
    el.innerHTML = alvo + `<div class="trab" data-t></div>`; let ult = "";
    return { atualizar(x){
      const rev = x.fase === "revelada", ver = rev || S.privado, k = JSON.stringify([x.trabalhos, ver, S.nomes, x.fase]); if (k === ult) return; ult = k;
      const L = x.trabalhos || []; $("[data-t]", el).innerHTML = L.length ? L.map((w, i) => { const p = (w.dados && w.dados.passos) || [], bom = chegou(d, p), pronto = cada || w.entregue;
        return `<article class="tr-c"><header><b>${w.grupo ? etq(w.grupo) : S.nomes ? esc(w.nome) : `Trabalho ${i + 1}`}</b><small>${pronto ? "entregue" : w.caneta ? `${esc(w.caneta)} está escrevendo` : "escrevendo"}</small></header>${p.length ? desenhoSerie(d, p) : `<span class="dica">Lousa vazia</span>`}${ver ? `<p class="${bom ? "re-s" : ""}">${bom ? "✓ chega ao núcleo final" : "✗ não chega ao núcleo final"} · ${p.filter(e => e === "alfa").length} α, ${p.filter(e => e === "betaMenos").length} β⁻</p>` : ""}</article>`; }).join("") : `<p class="dica">${cada ? "As séries entregues aparecem aqui." : "As lousas dos grupos aparecem aqui, ao vivo."}</p>`;
    }, desmontar(){} };
  }
  if (!cada && !S.E.eu.grupo) { el.innerHTML = alvo + `<p class="vazio">Você ainda não está em um grupo. Levante a mão: quem conduz a aula coloca você em um.</p>`; return nada; }
  el.innerHTML = alvo + `<p class="caneta" data-cn role="status" hidden></p><div data-ct><div class="linha sr-b" role="group" aria-label="Acrescentar emissão">${Object.entries(EMISSAO).map(([k, e]) => `<button type="button" class="btn" data-em="${k}">${e[2]}</button>`).join("")}<button type="button" class="btn" data-des>↶ Desfazer</button><button type="button" class="btn" data-lim>Limpar</button></div><div data-s aria-live="polite"></div><p class="dica" data-z></p></div>
    <div class="painel" style="margin-top:14px"><div data-cr></div><p class="linha" style="margin:0"><button type="button" class="btn pri" data-ent>${cada ? "Entregar" : "Entregar pelo grupo"}</button><button type="button" class="btn" data-pas hidden>Passar a caneta</button></p></div>`;
  let L = a.lousa || { rev: 0, caneta: "", caneta_minha: false, caneta_ate: 0, entregue: false }, passos = (a.lousa && a.lousa.rev ? a.lousa.dados.passos : a.minha && a.minha.passos) || [], entregue = cada ? !!(a.minha && a.minha.passos) : L.entregue, enviando = false, pend = null, espera = null, ultimoA = a;
  const trava = () => L.caneta && !L.caneta_minha && S.agora() < L.caneta_ate;
  const mostra = () => { const Z = aplicar(d, passos), [z, aa] = Z[Z.length - 1]; $("[data-s]", el).innerHTML = desenhoSerie(d, passos); $("[data-z]", el).textContent = `Agora: Z = ${z} (${nomeElemento(z) || "?"}), A = ${aa}. ${passos.length} ${passos.length === 1 ? "emissão" : "emissões"}.`; };
  const pinta = () => {
    const x = $("[data-cn]", el), area = $("[data-ct]", el); if (!area) return; const fim = ultimoA.fase !== "aberta", t = !cada && trava();
    area.inert = fim || t; area.classList.toggle("trav", fim || t);
    if (!cada) { x.hidden = fim; x.innerHTML = t ? `<b>${esc(L.caneta)}</b> está com a caneta. Acompanhe, opine e espere a sua vez.` : L.caneta_minha ? "A caneta está com você. O grupo vê cada emissão que você põe." : "A caneta está livre: toque numa emissão para pegá-la."; $("[data-pas]", el).hidden = fim || !L.caneta_minha; }
    $("[data-ent]", el).hidden = fim; $("[data-ent]", el).textContent = entregue ? (cada ? "Entregar de novo" : "Entregue ✓") : cada ? "Entregar" : "Entregar pelo grupo"; $("[data-ent]", el).disabled = !cada && (entregue || t);
  };
  const mandarLousa = async () => {
    if (enviando || !pend) return; enviando = true; const m = pend; pend = null;
    try { const r = await S.chamar("lousa", { n: a.n, rev: L.rev, dados: m }); L = { ...L, rev: r.rev, dados: m, caneta: "você", caneta_minha: true, entregue: false }; entregue = false; }
    catch (e) { toast(esc(e.message), "erro"); S.pedir(); }
    enviando = false; pinta(); if (pend) mandarLousa();
  };
  const mudou = () => { mostra(); $("[data-cr]", el).innerHTML = ""; if (cada) return; pend = { passos: passos.slice() }; clearTimeout(espera); espera = setTimeout(mandarLousa, 250); };
  $$("[data-em]", el).forEach(b => b.onclick = () => { if (passos.length >= 40) return toast("No máximo 40 emissões.", "info"); passos.push(b.dataset.em); mudou(); });
  $("[data-des]", el).onclick = () => { passos.pop(); mudou(); }; $("[data-lim]", el).onclick = () => { passos = []; mudou(); };
  $("[data-ent]", el).onclick = async () => { if (!passos.length) return toast("Ponha pelo menos uma emissão.", "info"); clearTimeout(espera); if (!cada) await mandarLousa(); if (await (cada ? S.mandar("responder", { n: a.n, tipo: "serie", resposta: { passos } }) : S.mandar("entregar", { n: a.n, v: 1 }))) { entregue = true; L = { ...L, caneta: "", caneta_minha: false }; pinta(); toast("Entregue. Dá para mudar e entregar de novo até a correção.", "ok"); } };
  $("[data-pas]", el).onclick = async () => { clearTimeout(espera); await mandarLousa(); if (await S.mandar("lousa", { n: a.n, passar: 1 })) { L = { ...L, caneta: "", caneta_minha: false }; pinta(); } };
  const relogio = setInterval(pinta, 2000); mostra(); pinta(); let fase = a.fase;
  const aposRevelar = x => { $("[data-cr]", el).innerHTML = `${x.acertei === undefined ? `<div class="estado neutro">Atividade encerrada. Não houve entrega.</div>` : `<div class="estado ${x.acertei ? "" : "aviso"}"><b>${x.acertei ? "A série chega ao núcleo final." : "A série não chega ao núcleo final."}</b></div>`}<p class="dica">Conferência: o número de massa só muda com α (−4 a cada uma); o número atômico muda com α (−2), β⁻ (+1), β⁺ e captura eletrônica (−1). γ não muda nada.</p>${!cada && (x.trabalhos || []).length > 1 ? `<h3>Todos os grupos</h3><div class="trab">${x.trabalhos.map(w => `<article class="tr-c"><header>${etq(w.grupo)}</header>${desenhoSerie(d, (w.dados && w.dados.passos) || [])}</article>`).join("")}</div>` : ""}`; if (x.acertei !== undefined) document.dispatchEvent(new CustomEvent("qo:resposta", { detail: x.acertei })); };
  return { atualizar(x){
    ultimoA = x; if (x.lousa && !enviando && !pend) { const nova = x.lousa.rev !== L.rev && (!L.caneta_minha || x.lousa.rev > L.rev); if (nova) { passos = ((x.lousa.dados || {}).passos || []).slice(); mostra(); } L = x.lousa; entregue = x.lousa.entregue; }
    pinta(); if (x.fase !== fase || (x.fase === "revelada" && !$(".estado", $("[data-cr]", el)))) { fase = x.fase; if (fase === "revelada") aposRevelar(x); }
  }, desmontar(){ clearInterval(relogio); clearTimeout(espera); } };
}

/* ---------- cartas distribuídas: cada pessoa (ou grupo) recebe as suas, sorteadas no servidor ---------- */
function cartas(el, S, a){
  const D = S.ctx.D, B = new Map(baralho(D).map(c => [c.cod, c])), mao = L => `<ul class="av-cartas">${L.map(c => B.get(c)).filter(Boolean).map(c => `<li>${carta(D, c, { mini: true })}</li>`).join("")}</ul>`;
  let ult = "";
  const tela = x => {
    const k = JSON.stringify([x.maos, x.minhas_cartas]); if (k === ult) return; ult = k;
    el.innerHTML = `${a.dados.p ? `<p class="q-p">${esc(a.dados.p)}</p>` : ""}${S.host ? (x.maos || []).map(m => `<section class="av-mao"><h3>${esc(m.quem)}</h3>${mao(m.cartas)}</section>`).join("") || `<p class="dica">Ninguém na sala ainda.</p>`
      : !x.minhas_cartas || !x.minhas_cartas.length ? `<p class="vazio">Você ainda não está em um grupo. Levante a mão: quem conduz a aula coloca você em um.</p>` : `<p class="dica">${a.modo === "grupo" ? "As cartas do seu grupo" : "As suas cartas"}. ${S.E.eu && S.E.eu.papel ? `Seu papel: <b>${esc(S.E.eu.papel)}</b>.` : ""}</p>${mao(x.minhas_cartas)}`}`;
  };
  tela(a);
  return { atualizar: tela, desmontar(){} };
}

/* ---------- quadro colaborativo ---------- */
const CORES_Q = [["#1b2126", "grafite"], ["#c2312b", "vermelho"], ["#2553c4", "azul"], ["#0b6b4f", "verde"], ["#b58600", "amarelo"], ["#6a3d9a", "roxo"]], ALT = 620;
export const LADOS_Q = [1000, ALT];
function quadro(el, S, a){
  const T = new Map(), grupo = a.modo === "grupo"; let cor = 0, modo = "traco", g = grupo ? S.host ? 1 : S.E.eu.grupo : 0, fio = null, ultimoA = a, visto = 0, ng = S.E.config.grupos;
  if (grupo && !S.host && !g) { el.innerHTML = `<p class="q-p">${esc(a.dados.p)}</p><p class="vazio">Você ainda não está em um grupo. Levante a mão: quem conduz a aula coloca você em um.</p>`; return nada; }
  el.innerHTML = `${a.dados.p ? `<p class="q-p">${esc(a.dados.p)}</p>` : ""}${grupo && S.host ? `<div class="linha" role="group" aria-label="Quadro de cada grupo" style="margin-bottom:10px">${Array.from({ length: ng }, (_, i) => `<button type="button" class="btn peq" data-g="${i + 1}">Grupo ${i + 1}</button>`).join("")}</div>` : ""}
    <div class="ct-barra" data-fer role="group" aria-label="Ferramentas do quadro">${CORES_Q.map(([x, n], i) => `<button type="button" class="ferr qd-c" data-c="${i}" style="--q:${x}" aria-label="Cor: ${n}"></button>`).join("")}<button type="button" class="ferr" data-md="traco">Desenhar</button><button type="button" class="ferr" data-md="texto">Escrever</button><button type="button" class="ferr" data-des>Desfazer o meu</button>${S.host ? `<button type="button" class="ferr" data-lim>Limpar</button>` : ""}</div>
    <form class="linha qd-t" data-tx hidden><label class="campo">Texto (até 60 letras)<input type="text" maxlength="60" data-ti></label><button class="btn">Pôr no quadro</button></form>
    <div class="quadro"><svg viewBox="0 0 1000 ${ALT}" data-q role="img" aria-label="Quadro colaborativo"></svg></div><p class="sr" data-ls aria-live="polite"></p>`;
  const Q = $("[data-q]", el), px = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(Q.getScreenCTM().inverse()); return [Math.max(0, Math.min(1000, Math.round(p.x))), Math.max(0, Math.min(ALT, Math.round(p.y)))]; };
  const linha = (p, c) => p.length === 2 ? `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${CORES_Q[c][0]}"/>` : `<polyline points="${p.join(" ")}" fill="none" stroke="${CORES_Q[c][0]}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  const desenhar = () => { const L = [...T.values()].filter(t => t.grupo === g); Q.innerHTML = L.map(t => t.d.t ? `<text x="${t.d.p[0]}" y="${t.d.p[1]}" fill="${CORES_Q[t.d.c][0]}">${esc(t.d.t)}</text>` : linha(t.d.p, t.d.c)).join("") + (fio ? linha(fio, cor) : "");
    const tx = L.filter(t => t.d.t).map(t => t.d.t).join("; "), s = $("[data-ls]", el), n = tx ? "Textos no quadro: " + tx : ""; if (s.textContent !== n) s.textContent = n; };
  const pode = () => ultimoA.fase === "aberta";
  const pintar = () => { $$("[data-c]", el).forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.c === cor))); $$("[data-md]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.md === modo))); $$("[data-g]", el).forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.g === g))); $("[data-tx]", el).hidden = modo !== "texto" || !pode(); $("[data-fer]", el).hidden = !pode(); };
  const por = async d => { try { const r = await S.chamar("traco", { n: a.n, grupo: g, dados: d }); T.set(r.id, { id: r.id, grupo: g, eu: true, d, em: Date.now() }); desenhar(); } catch (e) { msgErro(e); } };
  const escrever = (x, y) => { const i = $("[data-ti]", el), t = i.value.trim(); if (!t) { toast("Escreva o texto antes de tocar no quadro.", "info"); i.focus(); return; } por({ c: cor, p: [x, y], t }); i.value = ""; };
  Q.addEventListener("pointerdown", e => { if (!pode() || e.button) return; e.preventDefault(); const p = px(e); if (modo === "texto") return escrever(...p); Q.setPointerCapture(e.pointerId); fio = p; desenhar(); });
  Q.addEventListener("pointermove", e => { if (!fio) return; const p = px(e), n = fio.length; if (Math.hypot(p[0] - fio[n - 2], p[1] - fio[n - 1]) < 6 || n >= 398) return; fio.push(...p); desenhar(); });
  const fimT = () => { if (!fio) return; const p = fio; fio = null; desenhar(); por({ c: cor, p }); }; Q.addEventListener("pointerup", fimT); Q.addEventListener("pointercancel", () => { fio = null; desenhar(); });
  $$("[data-c]", el).forEach(b => b.onclick = () => { cor = +b.dataset.c; pintar(); }); $$("[data-md]", el).forEach(b => b.onclick = () => { modo = b.dataset.md; pintar(); if (modo === "texto") $("[data-ti]", el).focus(); }); $$("[data-g]", el).forEach(b => b.onclick = () => { g = +b.dataset.g; pintar(); desenhar(); });
  $("[data-tx]", el).onsubmit = e => { e.preventDefault(); const n = [...T.values()].filter(t => t.grupo === g && t.d.t).length; escrever(40 + Math.floor(n / 12) * 320 % 960, 60 + n % 12 * 46); }; // pelo teclado, os textos entram em colunas
  $("[data-des]", el).onclick = () => { T.forEach(t => { t.em = 0; }); S.mandar("traco_apagar", { n: a.n, grupo: g }); };
  if (S.host) $("[data-lim]", el).onclick = () => S.mandar("quadro_limpar", { grupo: g });
  const juntar = x => { const ids = new Set(x.ids || []); (x.novos || []).forEach(t => T.set(t.id, t)); T.forEach((t, k) => { if (!ids.has(k) && !(Date.now() - t.em < 3000)) T.delete(k); }); visto = Math.max(0, ...ids); }; // o traço que acabei de fazer espera o servidor
  juntar(a); pintar(); desenhar();
  return { ultimo: () => visto, atualizar(x){ ultimoA = x; juntar(x); pintar(); if (!fio) desenhar(); }, desmontar(){} };
}

export const TIPOS = { modelo: "Núcleo em 3D", conteudo: "Conteúdo", perg: "Pergunta", enq: "Enquete", serie: "Construir a série", cartas: "Distribuir cartas", quadro: "Quadro" };
export const montarAtividade = (el, S, a) => ({ modelo, conteudo, perg: perguntar, enq: perguntar, serie, cartas, quadro })[a.tipo](el, S, a);
