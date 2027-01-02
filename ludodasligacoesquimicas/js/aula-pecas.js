/* Ludo das Ligações Químicas · as atividades da aula ao vivo (Etapa 5), como aparecem na tela. Cada uma devolve { atualizar(estado), desmontar }.
   Adaptado de particulasradioativas/js/sala-pecas.js: pergunta, enquete, cartas e quadro seguem o mesmo desenho; a molécula em 3D usa o visor do
   Ludo, e a série radioativa deu lugar a "montar a fórmula" de um composto iônico. Quem corrige é o servidor (api/ludo-aula.php).
   S = { ctx, codigo, host, mandar(acao, corpo), chamar, agora(), E (último estado), privado (só quem conduz: ver parcial) } */
import { $, $$, esc, toast, msgErro } from "./comum.js";
import { CARTAS, CATEGORIAS, TEMAS } from "./cartas.js";
import { MODULOS } from "./conteudo/modulos.js";
import { LAB } from "./turmas.js";

export const COR_G = ["#4ecca3", "#93b2ff", "#f2c84b", "#ff9a92", "#cda6f5", "#7ee0ff", "#b6f36b", "#ffb86b"];
export const etq = g => g ? `<span class="au-gt" style="--g:${COR_G[g - 1]}">Grupo ${g}</span>` : "";
const nada = { atualizar(){}, desmontar(){} };
const sub = n => String(n).replace(/\d/g, c => "₀₁₂₃₄₅₆₇₈₉"[c]), sup = n => String(n).replace(/\d/g, c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]);
export const ion = (s, q) => `${s}${Math.abs(q) === 1 ? "" : sup(Math.abs(q))}${q > 0 ? "⁺" : "⁻"}`;

/* ---------- desafios de fórmula: os mesmos de api/ludo-aula.php (o servidor corrige; o teste no Node confere que as listas batem) ---------- */
export const DESAFIOS = [
  { id: "na-cl", c: ["Na", 1], a: ["Cl", -1], t: "Cloreto de sódio" }, { id: "mg-cl", c: ["Mg", 2], a: ["Cl", -1], t: "Cloreto de magnésio" },
  { id: "ca-o", c: ["Ca", 2], a: ["O", -2], t: "Óxido de cálcio" }, { id: "k-s", c: ["K", 1], a: ["S", -2], t: "Sulfeto de potássio" },
  { id: "al-cl", c: ["Al", 3], a: ["Cl", -1], t: "Cloreto de alumínio" }, { id: "al-o", c: ["Al", 3], a: ["O", -2], t: "Óxido de alumínio" },
  { id: "mg-n", c: ["Mg", 2], a: ["N", -3], t: "Nitreto de magnésio" }, { id: "ca-f", c: ["Ca", 2], a: ["F", -1], t: "Fluoreto de cálcio" },
  { id: "li-o", c: ["Li", 1], a: ["O", -2], t: "Óxido de lítio" }, { id: "al-s", c: ["Al", 3], a: ["S", -2], t: "Sulfeto de alumínio" },
  { id: "na-n", c: ["Na", 1], a: ["N", -3], t: "Nitreto de sódio" }, { id: "ca-p", c: ["Ca", 2], a: ["P", -3], t: "Fosfeto de cálcio" }
];
const mdc = (x, y) => y ? mdc(y, x % y) : x;
export const carga = (d, f) => f.c * d.c[1] + f.a * d.a[1];
/* a mesma conta do servidor: há cátion e ânion, a carga total é zero e os índices são os menores possíveis */
export const certa = (d, f) => f.c > 0 && f.a > 0 && carga(d, f) === 0 && mdc(f.c, f.a) === 1;
export const formula = (d, f) => f.c && f.a ? `${d.c[0]}${f.c > 1 ? sub(f.c) : ""}${d.a[0]}${f.a > 1 ? sub(f.a) : ""}` : "—";
const tituloD = d => `${d.t}: ${ion(...d.c)} e ${ion(...d.a)}`;

/* ---------- molécula em 3D, a mesma para todos; cada pessoa gira a própria ---------- */
async function modelo(el, S, a){
  const M = await import("./moleculas.js"), { todas } = await M.catalogo(), m = todas[a.dados.id];
  if (!m || m.cristal) { el.innerHTML = `<p class="faixa">Esta molécula não está no catálogo.</p>`; return nada; }
  el.innerHTML = `<h2>${esc(m.formula)}${m.nome ? ` · ${esc(m.nome)}` : ""}</h2><p class="mini">Gire e aproxime: cada pessoa move o próprio modelo. Dá para abrir em RA e RV pelos botões da cena.</p><div class="c3d-slot" data-3d></div>`;
  const palco = await M.molecula3D($("[data-3d]", el), m.id);
  return { atualizar(){}, desmontar(){ palco?.destruir?.(); } };
}

/* ---------- uma página do Ludo ---------- */
export const PAGINAS = [["aventura", "Aventura"], ["desafio", "Desafios científicos"], ["banco", "Banco de questões"], ["cartas", "As cartas"], ["manual", "Manual do jogo"], ["universo", "Universo das Ligações Químicas"], ["jogar", "Jogar o Ludo"]];
export const ROTULO_C = { aprender: "Módulo do Aprender", lab: "LabLigações", moleculas: "Molécula em 3D", ...Object.fromEntries(PAGINAS) };
export const tituloDe = (rota, mols) => { const [t, id] = String(rota).split("/");
  if (t === "aprender") { const m = MODULOS.find(x => x.id === id); return m ? `${m.n}. ${m.titulo}` : "Aprender"; }
  if (t === "lab") return LAB[id] || "LabLigações";
  if (t === "moleculas") { const m = mols && mols[id]; return m ? m.formula : "Molécula"; }
  return ROTULO_C[t] || "Conteúdo"; };
function conteudo(el, S, a){
  const [t] = a.dados.rota.split("/");
  el.innerHTML = `<p class="au-qn">${ROTULO_C[t] || "Conteúdo"}</p><h2>${esc(a.titulo || tituloDe(a.dados.rota))}</h2>${a.dados.p ? `<p class="au-qp">${esc(a.dados.p)}</p>` : ""}<p>Abre em outra aba. A aula continua nesta.</p><a class="bt" href="#/${esc(a.dados.rota)}" target="_blank" rel="noopener">Abrir o conteúdo</a>`;
  return nada;
}

/* ---------- pergunta e enquete ---------- */
function perguntar(el, S, a){
  const d = a.dados; let minha = null, fase = null;
  const tela = x => {
    const rev = x.fase === "revelada", perg = x.tipo === "perg", tot = (x.dist || []).reduce((s, n) => s + n, 0), ver = x.dist && (rev || (S.host && S.privado)), certaI = rev || (S.host && S.privado) ? x.dados.certa : -1;
    if (x.minha !== undefined) minha = x.minha;
    el.innerHTML = `<p class="au-qp">${esc(d.p)}</p>
      <div class="au-ops">${d.op.map((o, i) => { const n = ver ? x.dist[i] : 0, pc = tot ? Math.round(n / tot * 100) : 0;
        return `<button type="button" class="au-op ${perg && certaI === i ? "certa" : ""} ${perg && rev && minha === i && certaI !== i ? "errada" : ""}" data-o="${i}" aria-pressed="${minha === i}" ${S.host || x.fase !== "aberta" ? "disabled" : ""}><span>${esc(o)}</span>${ver ? `<span class="au-parc"><i style="width:${pc}%"></i><b>${n} (${pc}%)</b></span>` : ""}</button>`; }).join("")}</div>
      <div role="status" data-r>${rev ? perg ? `${S.host || minha === null ? "" : `<div class="au-est ${x.acertei ? "" : "erro"}"><b>${x.acertei ? "Você acertou." : "Desta vez, não."}</b></div>`}${x.dados.ex ? `<div class="au-est neutro">${esc(x.dados.ex)}</div>` : ""}` : `<p class="mini">Enquete encerrada. Não há resposta certa: é o retrato da turma.</p>`
        : S.host ? "" : minha !== null ? `<p class="mini">Resposta enviada. Você pode mudar até ela ser mostrada.</p>` : `<p class="mini">Toque em uma alternativa.</p>`}</div>`;
    $$("[data-o]", el).forEach(b => b.onclick = async () => { const i = +b.dataset.o, antes = minha; minha = i; $$("[data-o]", el).forEach(y => y.setAttribute("aria-pressed", String(y === b))); if (!await S.mandar("responder", { n: a.n, tipo: a.tipo, resposta: i })) { minha = antes; $$("[data-o]", el).forEach(y => y.setAttribute("aria-pressed", String(+y.dataset.o === antes))); } else if ($("[data-r]", el)) $("[data-r]", el).innerHTML = `<p class="mini">Resposta enviada. Você pode mudar até ela ser mostrada.</p>`; });
    fase = x.fase;
  };
  tela(a); let chave = "";
  return { atualizar(x){ const k = x.fase + (S.host && S.privado ? JSON.stringify(x.dist) : ""); if (k !== chave) { chave = k; tela(x); } }, desmontar(){} };
}

/* ---------- montar a fórmula do composto iônico, cada um ou em grupo (com caneta) ---------- */
function desenhoF(d, f){
  const q = carga(d, f), ch = (s, n, cl) => Array.from({ length: n }, () => `<span class="au-ion ${cl}">${esc(s)}</span>`).join("");
  return `<div class="au-ions" aria-hidden="true">${ch(ion(...d.c), f.c, "cat")}${ch(ion(...d.a), f.a, "ani")}</div><p class="au-form"><b>${formula(d, f)}</b> <span class="mini">carga total: ${f.c} × (${d.c[1] > 0 ? "+" : ""}${d.c[1]}) + ${f.a} × (${d.a[1]}) = ${q > 0 ? "+" : ""}${q}</span></p>`;
}
function montarFormula(el, S, a){
  const d = DESAFIOS.find(x => x.id === a.dados.d), cada = a.modo === "cada";
  if (!d) { el.innerHTML = `<p class="faixa">Desafio desconhecido.</p>`; return nada; }
  const alvo = `<p class="au-qp">${esc(a.dados.p || d.t)}</p><p>Monte a fórmula do <b>${esc(d.t.toLowerCase())}</b> com o cátion <b>${ion(...d.c)}</b> e o ânion <b>${ion(...d.a)}</b>: quantos de cada para a carga total dar zero?</p>`;
  if (S.host) {
    el.innerHTML = alvo + `<div class="au-trab" data-t></div>`; let ult = "";
    return { atualizar(x){
      const rev = x.fase === "revelada", ver = rev || S.privado, k = JSON.stringify([x.trabalhos, ver, S.nomes, x.fase]); if (k === ult) return; ult = k;
      const L = x.trabalhos || []; $("[data-t]", el).innerHTML = L.length ? L.map((w, i) => { const f = w.dados || { c: 0, a: 0 }, bom = certa(d, f), pronto = cada || w.entregue;
        return `<article class="au-tr"><header><b>${w.grupo ? etq(w.grupo) : S.nomes ? esc(w.nome) : `Trabalho ${i + 1}`}</b><small>${pronto ? "entregue" : w.caneta ? `${esc(w.caneta)} está escrevendo` : "escrevendo"}</small></header>${f.c || f.a ? desenhoF(d, f) : `<span class="mini">Lousa vazia</span>`}${ver ? `<p class="${bom ? "au-ok" : ""}">${bom ? "✓ fórmula certa" : "✗ ainda não"}</p>` : ""}</article>`; }).join("") : `<p class="mini">${cada ? "As fórmulas entregues aparecem aqui." : "As lousas dos grupos aparecem aqui, ao vivo."}</p>`;
    }, desmontar(){} };
  }
  if (!cada && !S.E.eu.grupo) { el.innerHTML = alvo + `<p class="faixa">Você ainda não está em um grupo. Levante a mão: quem conduz a aula coloca você em um.</p>`; return nada; }
  const cont = (k, rot) => `<div class="au-cont"><span>${rot}</span><button type="button" class="bt sec" data-m="${k}" data-d="-1" aria-label="Um ${k === "c" ? "cátion" : "ânion"} a menos">−</button><output data-v="${k}" aria-live="polite">0</output><button type="button" class="bt sec" data-m="${k}" data-d="1" aria-label="Um ${k === "c" ? "cátion" : "ânion"} a mais">+</button></div>`;
  el.innerHTML = alvo + `<p class="au-caneta" data-cn role="status" hidden></p><div data-ct><div class="au-conts">${cont("c", `Cátions ${ion(...d.c)}`)}${cont("a", `Ânions ${ion(...d.a)}`)}</div><div data-s aria-live="polite"></div></div>
    <div class="au-painel" style="margin-top:14px"><div data-cr></div><p class="linha" style="margin:0"><button type="button" class="bt" data-ent>${cada ? "Entregar" : "Entregar pelo grupo"}</button><button type="button" class="bt sec" data-pas hidden>Passar a caneta</button></p></div>`;
  let L = a.lousa || { rev: 0, caneta: "", caneta_minha: false, caneta_ate: 0, entregue: false }, F = { c: 0, a: 0, ...((a.lousa && a.lousa.rev ? a.lousa.dados : a.minha) || {}) }, entregue = cada ? !!(a.minha && a.minha.c !== undefined) : L.entregue, enviando = false, pend = null, espera = null, ultimoA = a;
  const trava = () => L.caneta && !L.caneta_minha && S.agora() < L.caneta_ate;
  const mostra = () => { $("[data-s]", el).innerHTML = desenhoF(d, F); $$("[data-v]", el).forEach(o => { o.textContent = F[o.dataset.v]; }); };
  const pinta = () => {
    const x = $("[data-cn]", el), area = $("[data-ct]", el); if (!area) return; const fim = ultimoA.fase !== "aberta", t = !cada && trava();
    area.inert = fim || t; area.classList.toggle("au-trav", fim || t);
    if (!cada) { x.hidden = fim; x.innerHTML = t ? `<b>${esc(L.caneta)}</b> está com a caneta. Acompanhe, opine e espere a sua vez.` : L.caneta_minha ? "A caneta está com você. O grupo vê cada mudança." : "A caneta está livre: toque em + ou − para pegá-la."; $("[data-pas]", el).hidden = fim || !L.caneta_minha; }
    const e = $("[data-ent]", el); e.hidden = fim; e.textContent = entregue ? (cada ? "Entregar de novo" : "Entregue ✓") : cada ? "Entregar" : "Entregar pelo grupo"; e.disabled = !cada && (entregue || t);
  };
  const mandarLousa = async () => {
    if (enviando || !pend) return; enviando = true; const m = pend; pend = null;
    try { const r = await S.chamar("lousa", { n: a.n, rev: L.rev, dados: m }); L = { ...L, rev: r.rev, dados: m, caneta: "você", caneta_minha: true, entregue: false }; entregue = false; }
    catch (e) { toast(esc(e.message), "erro"); S.pedir(); }
    enviando = false; pinta(); if (pend) mandarLousa();
  };
  const mudou = () => { mostra(); $("[data-cr]", el).innerHTML = ""; if (cada) return; pend = { c: F.c, a: F.a }; clearTimeout(espera); espera = setTimeout(mandarLousa, 250); };
  $$("[data-m]", el).forEach(b => b.onclick = () => { const k = b.dataset.m, n = F[k] + +b.dataset.d; if (n < 0 || n > 9) return; F[k] = n; mudou(); });
  $("[data-ent]", el).onclick = async () => { if (!F.c || !F.a) return toast("Ponha pelo menos um cátion e um ânion.", "info"); clearTimeout(espera); if (!cada) await mandarLousa();
    if (await (cada ? S.mandar("responder", { n: a.n, tipo: "formula", resposta: { c: F.c, a: F.a } }) : S.mandar("entregar", { n: a.n, v: 1 }))) { entregue = true; L = { ...L, caneta: "", caneta_minha: false }; pinta(); toast("Entregue. Dá para mudar e entregar de novo até a correção.", "ok"); } };
  $("[data-pas]", el).onclick = async () => { clearTimeout(espera); await mandarLousa(); if (await S.mandar("lousa", { n: a.n, passar: 1 })) { L = { ...L, caneta: "", caneta_minha: false }; pinta(); } };
  const relogio = setInterval(pinta, 2000); mostra(); pinta(); let fase = a.fase;
  const aposRevelar = x => { $("[data-cr]", el).innerHTML = `${x.acertei === undefined ? `<div class="au-est neutro">Atividade encerrada. Não houve entrega.</div>` : `<div class="au-est ${x.acertei ? "" : "aviso"}"><b>${x.acertei ? "A fórmula está certa." : "A fórmula ainda não está certa."}</b></div>`}<p class="mini">Conferência: a soma das cargas dá zero e os índices são os menores números inteiros. ${esc(d.t)}: <b>${formula(d, resposta(d))}</b>.</p>${!cada && (x.trabalhos || []).length > 1 ? `<h3>Todos os grupos</h3><div class="au-trab">${x.trabalhos.map(w => `<article class="au-tr"><header>${etq(w.grupo)}</header>${desenhoF(d, w.dados || { c: 0, a: 0 })}</article>`).join("")}</div>` : ""}`; };
  return { atualizar(x){
    ultimoA = x; if (x.lousa && !enviando && !pend) { const nova = x.lousa.rev !== L.rev && (!L.caneta_minha || x.lousa.rev > L.rev); if (nova) { F = { c: 0, a: 0, ...(x.lousa.dados || {}) }; mostra(); } L = x.lousa; entregue = x.lousa.entregue; }
    pinta(); if (x.fase !== fase || (x.fase === "revelada" && !$(".au-est", $("[data-cr]", el)))) { fase = x.fase; if (fase === "revelada") aposRevelar(x); }
  }, desmontar(){ clearInterval(relogio); clearTimeout(espera); } };
}
/* a fórmula certa de um desafio (para mostrar depois da correção) */
export function resposta(d){ const q1 = d.c[1], q2 = -d.a[1], m = q1 * q2 / mdc(q1, q2); return { c: m / q1, a: m / q2 }; }

/* ---------- cartas distribuídas: cada pessoa (ou grupo) recebe as suas, sorteadas no servidor ---------- */
const POR_ID = new Map(CARTAS.map(c => [c.id, c]));
const mini = c => `<li class="au-carta" style="--c:var(--${{ 1: "verde", 2: "azul", 3: "roxo" }[c.cat] || "rosa"})"><small>${esc(c.id)} · ${esc(CATEGORIAS[c.cat]?.nome || "")} · ${esc(TEMAS[c.tema] || "")}</small><b>${esc(c.p)}</b><details><summary>Resposta</summary><p>${esc(c.r)}</p></details></li>`;
function cartas(el, S, a){
  const mao = L => `<ul class="au-cartas">${L.map(id => POR_ID.get(id)).filter(Boolean).map(mini).join("")}</ul>`; let ult = "";
  const tela = x => {
    const k = JSON.stringify([x.maos, x.minhas_cartas]); if (k === ult) return; ult = k;
    el.innerHTML = `${a.dados.p ? `<p class="au-qp">${esc(a.dados.p)}</p>` : ""}${S.host ? (x.maos || []).map(m => `<section class="au-mao"><h3>${esc(m.quem)}</h3>${mao(m.cartas)}</section>`).join("") || `<p class="mini">Ninguém na sala ainda.</p>`
      : !x.minhas_cartas || !x.minhas_cartas.length ? `<p class="faixa">Você ainda não está em um grupo. Levante a mão: quem conduz a aula coloca você em um.</p>` : `<p class="mini">${a.modo === "grupo" ? "As cartas do seu grupo" : "As suas cartas"}. ${S.E.eu && S.E.eu.papel ? `Seu papel: <b>${esc(S.E.eu.papel)}</b>.` : ""}</p>${mao(x.minhas_cartas)}`}`;
  };
  tela(a);
  return { atualizar: tela, desmontar(){} };
}

/* ---------- quadro colaborativo ---------- */
const CORES_Q = [["#1b2126", "grafite"], ["#c2312b", "vermelho"], ["#2553c4", "azul"], ["#0b6b4f", "verde"], ["#b58600", "amarelo"], ["#6a3d9a", "roxo"]], ALT = 620;
export const LADOS_Q = [1000, ALT];
function quadro(el, S, a){
  const T = new Map(), grupo = a.modo === "grupo"; let cor = 0, modo = "traco", g = grupo ? S.host ? 1 : S.E.eu.grupo : 0, fio = null, ultimoA = a, visto = 0, ng = S.E.config.grupos;
  if (grupo && !S.host && !g) { el.innerHTML = `<p class="au-qp">${esc(a.dados.p)}</p><p class="faixa">Você ainda não está em um grupo. Levante a mão: quem conduz a aula coloca você em um.</p>`; return nada; }
  el.innerHTML = `${a.dados.p ? `<p class="au-qp">${esc(a.dados.p)}</p>` : ""}${grupo && S.host ? `<div class="linha" role="group" aria-label="Quadro de cada grupo" style="margin-bottom:10px">${Array.from({ length: ng }, (_, i) => `<button type="button" class="bt sec mini-bt" data-g="${i + 1}">Grupo ${i + 1}</button>`).join("")}</div>` : ""}
    <div class="au-fer" data-fer role="group" aria-label="Ferramentas do quadro">${CORES_Q.map(([x, n], i) => `<button type="button" class="au-ff au-qc" data-c="${i}" style="--q:${x}" aria-label="Cor: ${n}"></button>`).join("")}<button type="button" class="au-ff" data-md="traco">Desenhar</button><button type="button" class="au-ff" data-md="texto">Escrever</button><button type="button" class="au-ff" data-des>Desfazer o meu</button>${S.host ? `<button type="button" class="au-ff" data-lim>Limpar</button>` : ""}</div>
    <form class="linha au-qt" data-tx hidden><label class="campo">Texto (até 60 letras)<input type="text" maxlength="60" data-ti></label><button class="bt sec">Pôr no quadro</button></form>
    <div class="au-quadro"><svg viewBox="0 0 1000 ${ALT}" data-q role="img" aria-label="Quadro colaborativo"></svg></div><p class="sr" data-ls aria-live="polite"></p>`;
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

export const TIPOS = { modelo: "Molécula em 3D", conteudo: "Conteúdo", perg: "Pergunta", enq: "Enquete", formula: "Montar a fórmula", cartas: "Distribuir cartas", quadro: "Quadro" };
export const tituloDesafio = tituloD;
export const montarAtividade = (el, S, a) => ({ modelo, conteudo, perg: perguntar, enq: perguntar, formula: montarFormula, cartas, quadro })[a.tipo](el, S, a);
