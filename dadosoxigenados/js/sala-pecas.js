/* OxigenoDados 3D · cópia de organica/js/sala-pecas.js, com os caminhos ajustados. As atividades da aula ao vivo, como aparecem na tela. Cada uma devolve { atualizar(estado), desmontar }.
   S = { ctx, codigo, host, mandar(acao, corpo), agora(), E (último estado), privado (só quem conduz: ver parcial) } */
import { $, $$, esc, toast, msgErro } from "../../geometriamolecular/js/util.js";
import { FUNCOES, funcoes, formula, verificar } from "../../organica/js/estrutura.js";
import { svg2D } from "../../organica/js/desenho2d.js";
import { nomear } from "../../organica/js/nomenclatura.js";
import { visor3D } from "../../organica/js/atividades.js";
import { novoC, des } from "./blocos.js";
import { DESAFIOS, conferir, montar as montarConstrutor } from "../../organica/js/construtor.js";
import { UNIDADES, carregarUnidade } from "./conteudo/indice.js";
import { INVESTIGACOES } from "./conteudo/investigacoes.js";
import { TEMAS } from "./conteudo/mundo.js";

const VAZIA = { atomos: [], ligacoes: [] }, copia = m => JSON.parse(JSON.stringify(m || VAZIA));
export const COR_G = ["#4ecca3", "#93b2ff", "#f2c84b", "#ff9a92", "#cda6f5", "#7ee0ff", "#b6f36b", "#ffb86b"];
export const etq = g => g ? `<span class="gr-t" style="--g:${COR_G[g - 1]}">Grupo ${g}</span>` : "";

/* desafio pelo id: os oito do construtor, o de uma unidade (u-…) ou livre, quando quem conduz escreve a proposta */
export async function acharDesafio(ctx, id, p = ""){
  if (id === "livre") return { id, t: "Construção livre", p, c: [] };
  const d = DESAFIOS.find(x => x.id === id); if (d) return d;
  const u = id.startsWith("u-") && UNIDADES.find(x => x.id === id.slice(2)), du = u && (await carregarUnidade(u.id)).desafio;
  if (!du) return { id, t: "Construção", p, c: [] };
  await ctx.estruturas(); return { ...du, id, ini: du.ini && (() => copia(ctx.est(du.ini).d2)) };
}
export const avaliar = (d, m) => conferir(d, m || VAZIA);
const criterios = r => `<ul class="crit">${r.map(x => `<li class="${x.ok ? "sim" : "nao"}">${x.ok ? "✓" : "✗"} ${x.texto}</li>`).join("")}</ul>`;
const nomeDe = m => { if (!m || !m.atomos.length) return "lousa vazia"; if (verificar(m).some(e => e.nivel === "erro")) return "estrutura com erro de valência"; const n = nomear(m); return n.ok ? n.nome : "nome fora das regras do construtor"; };
const nada = { atualizar(){}, desmontar(){} };

/* ---------- molécula apresentada em 3D ---------- */
async function mol(el, S, a){
  const m = S.ctx.D.porId.get(a.dados.id); if (!m) { el.innerHTML = `<p class="vazio">Esta molécula não está no catálogo.</p>`; return nada; }
  const C = novoC(S.ctx, "medio"), M = S.ctx.modelo(m), ids = [...new Set(M.funcoes.map(f => f.f).filter(Boolean))]; let visor = null, f = null;
  el.innerHTML = `<h2>${esc(m.nome)}</h2><p class="dica">${esc(m.iupac)} · ${m.formula}. Gire e toque nos átomos: cada pessoa move o próprio modelo.</p><div class="dois"><div data-3d></div><div><div class="d2-cx" data-2d></div><div data-fx aria-live="polite"></div></div></div>`;
  const pintar = x => {
    f = ids.includes(x) ? x : "";
    $("[data-2d]", el).innerHTML = des(m, { destaque: f ? funcoes(m.d2).filter(y => y.f === f) : [], maxEsc: 2.2 });
    $("[data-fx]", el).innerHTML = (S.host ? `<p class="dica">Destacar para todos:</p><div class="linha">${ids.map(y => `<button type="button" class="fn cat-${FUNCOES[y].cat}" data-d="${y}" aria-pressed="${y === f}">${FUNCOES[y].nome}</button>`).join("")}</div>` : "")
      + (f ? `<p style="margin-top:12px"><b>${FUNCOES[f].nome} (${FUNCOES[f].grupo}).</b> ${FUNCOES[f].def}</p>` : S.host ? "" : `<p class="dica">Quantas funções você reconhece nesta molécula?</p>`);
    $$("[data-d]", el).forEach(b => b.onclick = () => S.mandar("destacar", { f: b.dataset.d === f ? "" : b.dataset.d }));
    if (visor) { const g = visor.pivo.rotation.clone(); visor.mostrar(f ? { ...M, funcoes: M.funcoes.filter(y => y.f === f) } : M, { grupos: !!f }); visor.pivo.rotation.copy(g); }
  };
  pintar(a.dados.f);
  visor3D($("[data-3d]", el), m, C).then(v => { visor = v; if (v && f) pintar(f); }).catch(msgErro);
  return { atualizar(x){ if ((x.dados.f || "") !== f) pintar(x.dados.f || ""); }, desmontar(){ C.desmontar(); } };
}

/* ---------- conteúdo da plataforma ---------- */
export const ROTULO_C = { unidade: "Unidade de estudo", investigar: "Investigação", mundo: "Mundo Real" };
export const tituloDe = rota => { const [t, id] = String(rota).split("/"), L = { unidade: UNIDADES, investigar: INVESTIGACOES, mundo: TEMAS }[t]; const x = L && L.find(y => y.id === id); return x ? x.t : "Conteúdo"; };
function conteudo(el, S, a){
  const [t] = a.dados.rota.split("/");
  el.innerHTML = `<p class="q-n">${ROTULO_C[t]}</p><h2>${esc(tituloDe(a.dados.rota))}</h2>${a.dados.p ? `<p class="q-p">${esc(a.dados.p)}</p>` : ""}<p>Abre em outra aba. A aula continua nesta.</p><a class="btn pri" href="#/${esc(a.dados.rota)}" target="_blank" rel="noopener">Abrir o conteúdo</a>`;
  return nada;
}

/* ---------- pergunta e enquete ---------- */
async function perguntar(el, S, a){
  const d = a.dados; if (d.est || d.m) await S.ctx.estruturas();
  const est = id => { try { return S.ctx.est(id); } catch (e) { return null; } }, M = d.m && est(d.m); let minha = null, fase = null;
  const tela = x => {
    const rev = x.fase === "revelada", perg = x.tipo === "perg", tot = (x.dist || []).reduce((s, n) => s + n, 0), ver = x.dist && (rev || (S.host && S.privado)), certa = rev ? x.dados.certa : S.host && S.privado ? x.dados.certa : -1;
    if (x.minha !== undefined) minha = x.minha;
    el.innerHTML = `<p class="q-p">${esc(d.p)}</p>${M ? `<div class="d2-cx">${des(M, { rotulo: `Estrutura com fórmula ${M.formula}`, maxEsc: 1.8 })}</div>` : ""}
      <div class="ops ${d.est ? "est" : ""}">${d.op.map((o, i) => { const e = d.est && est(o), n = ver ? x.dist[i] : 0, pc = tot ? Math.round(n / tot * 100) : 0;
        return `<button type="button" class="op ${perg && certa === i ? "certa" : ""} ${perg && rev && minha === i && certa !== i ? "errada" : ""}" data-o="${i}" aria-pressed="${minha === i}" ${S.host || x.fase !== "aberta" ? "disabled" : ""}>${e ? des(e, { maxEsc: 1.2, rotulo: `Opção ${i + 1}: ${S.ctx.cond(e) || e.formula}` }) : `<span>${esc(o)}</span>`}${e && rev ? `<span>${esc(e.nome)}</span>` : ""}${ver ? `<span class="parc"><i style="width:${pc}%"></i><b>${n} (${pc}%)</b></span>` : ""}</button>`; }).join("")}</div>
      <div role="status" data-r>${rev ? perg ? `${S.host || minha === null ? "" : `<div class="estado ${x.acertei ? "" : "erro"}"><b>${x.acertei ? "Você acertou." : "Desta vez, não."}</b></div>`}${x.dados.ex ? `<div class="estado neutro">${esc(x.dados.ex)}</div>` : ""}` : `<p class="dica">Enquete encerrada. Não há resposta certa: é o retrato da turma.</p>`
        : S.host ? "" : minha !== null ? `<p class="dica">Resposta enviada. Você pode mudar até ela ser mostrada.</p>` : `<p class="dica">Toque em uma alternativa.</p>`}</div>`;
    $$("[data-o]", el).forEach(b => b.onclick = async () => { const i = +b.dataset.o, antes = minha; minha = i; $$("[data-o]", el).forEach(y => y.setAttribute("aria-pressed", String(y === b))); if (!await S.mandar("responder", { n: a.n, tipo: a.tipo, resposta: i })) { minha = antes; $$("[data-o]", el).forEach(y => y.setAttribute("aria-pressed", String(+y.dataset.o === antes))); } else if ($("[data-r]", el)) $("[data-r]", el).innerHTML = `<p class="dica">Resposta enviada. Você pode mudar até ela ser mostrada.</p>`; });
    if (rev && fase === "aberta" && perg && x.acertei !== undefined) document.dispatchEvent(new CustomEvent("qo:resposta", { detail: x.acertei }));
    fase = x.fase;
  };
  tela(a); let chave = "";
  return { atualizar(x){ const k = x.fase + (S.host && S.privado ? JSON.stringify(x.dist) : ""); if (k !== chave) { chave = k; tela(x); } }, desmontar(){} };
}

/* ---------- montar molécula, cada um ou em grupo ---------- */
async function construir(el, S, a){
  const D = await acharDesafio(S.ctx, a.dados.d, a.dados.p), proposta = a.dados.p || D.p, cada = a.modo === "cada"; let c = null, morto = false;
  if (S.host) {
    el.innerHTML = `<p class="q-p">${esc(proposta.replace(/<[^>]+>/g, ""))}</p><div class="trab" data-t></div>`;
    const auto = {}, manual = {}, vale = id => manual[id] ?? auto[id]; let ult = ""; // a conferência sugere; quem conduz decide
    return { acertos: () => Object.keys(auto).filter(vale).map(Number), atualizar(x){
      const rev = x.fase === "revelada", ver = rev || S.privado, k = JSON.stringify([x.trabalhos, ver, S.nomes, x.fase]); if (k === ult) return; ult = k;
      const L = x.trabalhos || []; $("[data-t]", el).innerHTML = L.length ? L.map((w, i) => { const id = w.grupo || w.id, r = avaliar(D, w.dados), bom = r.every(y => y.ok), pronto = cada || w.entregue;
        auto[id] = bom;
        return `<article class="tr-c"><header><b>${w.grupo ? etq(w.grupo) : S.nomes ? esc(w.nome) : `Trabalho ${i + 1}`}</b><small>${pronto ? "entregue" : w.caneta ? `${esc(w.caneta)} está montando` : "montando"}</small></header><div class="d2-cx">${w.dados && w.dados.atomos.length ? svg2D(w.dados, { maxEsc: 1.4, rotulo: "Estrutura: " + nomeDe(w.dados) }) : `<span class="dica">Lousa vazia</span>`}</div>${ver ? `<p class="tr-n">${esc(nomeDe(w.dados))}</p>${criterios(r)}${!rev && pronto ? `<label class="tg"><input type="checkbox" data-m="${id}" ${vale(id) ? "checked" : ""}> Aceitar como certa</label>` : ""}` : ""}</article>`; }).join("") : `<p class="dica">${cada ? "As moléculas entregues aparecem aqui." : "As lousas dos grupos aparecem aqui, ao vivo."}</p>`;
      $$("[data-m]", el).forEach(b => b.onchange = () => { manual[b.dataset.m] = b.checked; });
    }, desmontar(){} };
  }
  if (!cada && !S.E.eu.grupo) { el.innerHTML = `<p class="q-p">${proposta}</p><p class="vazio">Você ainda não está em um grupo. Levante a mão: quem conduz a aula coloca você em um.</p>`; return nada; }
  el.innerHTML = `<p class="q-p">${esc(proposta.replace(/<[^>]+>/g, ""))}</p><p class="caneta" data-cn role="status" hidden></p><div data-ct></div><div class="painel" style="margin-top:14px"><div data-cr></div><p class="linha" style="margin:0"><button type="button" class="btn" data-conf>Conferir</button><button type="button" class="btn pri" data-ent>${cada ? "Entregar" : "Entregar pelo grupo"}</button><button type="button" class="btn" data-pas hidden>Passar a caneta</button></p></div>`;
  const ini = a.lousa && a.lousa.rev ? a.lousa.dados : a.minha && a.minha.atomos ? a.minha : D.ini ? D.ini() : VAZIA;
  let L = a.lousa || { rev: 0, caneta: "", caneta_minha: false, caneta_ate: 0, entregue: false }, entregue = cada ? !!(a.minha && a.minha.atomos) : L.entregue, enviando = false, pend = null, espera = null, ligada = false, ultimoA = a;
  const trava = () => L.caneta && !L.caneta_minha && S.agora() < L.caneta_ate;
  const pinta = () => {
    const x = $("[data-cn]", el), area = $("[data-ct]", el); if (!area) return; const fim = ultimoA.fase !== "aberta", t = !cada && trava();
    area.inert = fim || t; area.classList.toggle("trav", fim || t);
    if (!cada) { x.hidden = fim; x.innerHTML = t ? `<b>${esc(L.caneta)}</b> está com a caneta. Acompanhe, opine e espere a sua vez.` : L.caneta_minha ? "A caneta está com você. O grupo vê cada ligação que você faz." : "A caneta está livre: mexa na lousa para pegá-la."; $("[data-pas]", el).hidden = fim || !L.caneta_minha; }
    $("[data-ent]", el).hidden = $("[data-conf]", el).hidden = fim; $("[data-ent]", el).textContent = entregue ? (cada ? "Entregar de novo" : "Entregue ✓") : cada ? "Entregar" : "Entregar pelo grupo"; $("[data-ent]", el).disabled = !cada && (entregue || t);
  };
  const mandarLousa = async () => { // um envio por vez; se a pessoa desenha mais, o próximo leva a versão nova
    if (enviando || !pend) return; enviando = true; const m = pend; pend = null;
    try { const r = await S.chamar("lousa", { n: a.n, rev: L.rev, dados: m }); L = { ...L, rev: r.rev, dados: m, caneta: "você", caneta_minha: true, entregue: false }; entregue = false; }
    catch (e) { pend = null; toast(esc(e.message), "erro"); S.pedir(); ligada = true; }
    enviando = false; pinta(); if (pend) mandarLousa();
  };
  c = await montarConstrutor($("[data-ct]", el), S.ctx, [], { m: copia(ini), aoMudar(m){ $("[data-cr]", el).innerHTML = ""; if (cada) return; pend = m; clearTimeout(espera); espera = setTimeout(mandarLousa, 250); } });
  if (morto) { c.desmontar(); return nada; }
  $("[data-conf]", el).onclick = () => { const r = avaliar(D, c.atual()), ok = r.every(x => x.ok); $("[data-cr]", el).innerHTML = criterios(r) + (D.c.length ? "" : `<p class="dica">A proposta é livre: aqui só se conferem as valências.</p>`) + (ok ? `<div class="estado"><b>Tudo certo.</b> Agora é só entregar.</div>` : ""); };
  $("[data-ent]", el).onclick = async () => { const m = c.atual(); if (!m.atomos.length) return toast("Monte a molécula antes de entregar.", "info"); clearTimeout(espera); if (!cada) await mandarLousa(); if (await (cada ? S.mandar("responder", { n: a.n, tipo: "montar", resposta: m }) : S.mandar("entregar", { n: a.n, v: 1 }))) { entregue = true; L = { ...L, caneta: "", caneta_minha: false }; pinta(); toast("Entregue. Dá para mudar e entregar de novo até a correção.", "ok"); } };
  $("[data-pas]", el).onclick = async () => { clearTimeout(espera); await mandarLousa(); if (await S.mandar("lousa", { n: a.n, passar: 1 })) { L = { ...L, caneta: "", caneta_minha: false }; pinta(); } };
  const relogio = setInterval(pinta, 2000); pinta(); let fase = a.fase;
  const aposRevelar = x => { const r = avaliar(D, c.atual()); $("[data-cr]", el).innerHTML = `${x.acertei === undefined ? `<div class="estado neutro">Atividade encerrada. Não houve entrega.</div>` : `<div class="estado ${x.acertei ? "" : "aviso"}"><b>${x.acertei ? "Construção aceita." : "Faltou cumprir algum critério."}</b></div>`}${criterios(r)}${!cada && (x.trabalhos || []).length > 1 ? `<h3>Todos os grupos</h3><div class="trab">${x.trabalhos.map(w => `<article class="tr-c"><header>${etq(w.grupo)}</header><div class="d2-cx">${w.dados.atomos.length ? svg2D(w.dados, { maxEsc: 1.2, rotulo: nomeDe(w.dados) }) : ""}</div><p class="tr-n">${esc(nomeDe(w.dados))}</p></article>`).join("")}</div>` : ""}`; if (x.acertei !== undefined) document.dispatchEvent(new CustomEvent("qo:resposta", { detail: x.acertei })); };
  return { atualizar(x){
    ultimoA = x; if (x.lousa && !enviando && !pend) { const nova = x.lousa.rev !== L.rev && (!L.caneta_minha || x.lousa.rev > L.rev); if (nova || ligada) c.definir(x.lousa.dados); ligada = false; L = x.lousa; entregue = x.lousa.entregue; }
    pinta(); if (x.fase !== fase || (x.fase === "revelada" && !$(".estado", $("[data-cr]", el)))) { fase = x.fase; if (fase === "revelada") aposRevelar(x); }
  }, desmontar(){ morto = true; clearInterval(relogio); clearTimeout(espera); if (c) c.desmontar(); } };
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

export const TIPOS = { mol: "Molécula em 3D", conteudo: "Conteúdo", perg: "Pergunta", enq: "Enquete", montar: "Construção", quadro: "Quadro" };
export const montarAtividade = (el, S, a) => ({ mol, conteudo, perg: perguntar, enq: perguntar, montar: construir, quadro })[a.tipo](el, S, a);
