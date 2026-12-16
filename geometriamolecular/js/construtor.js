/* =========================================================
   GeoMol Quest · Construtor de moléculas
   Tabela periódica, biblioteca de átomos, ligações simples/duplas/triplas,
   pares isolados, validação científica ao vivo, reconhecimento de moléculas
   conhecidas e modo desafio (inclusive atividades do professor).
   ========================================================= */
import { $, $$, esc, num, api, msgErro, toast, ler } from "./util.js";
import { EL, analisar, comprimento, paresTerminal, chaveEstrutura, fmtCarga } from "./quimica.js";
import { direcoesIdeais, direcoesParesTerminais, angulosRepresentativos, v, FORMAS } from "./vsepr.js";
import { controlesHtml, ligarControles, suporta3D } from "./lab.js";
import { capturarVisor } from "./captura-gm.js?v=2";

const ORDEM_NOME = { 1: "simples", 2: "dupla", 3: "tripla" };
const RAPIDOS = ["H", "C", "N", "O", "F", "Cl", "Br", "I", "S", "P", "B", "Be", "Xe"];
export const NOMES_FORMA = Object.fromEntries(Object.values(FORMAS).map(f => [f.id, f.nome.replace(/ \(.*\)/, "")]));

export const DESAFIOS_PADRAO = [
  { geometria: "linear", E: 0, enunciado: "Monte uma molécula linear sem pares isolados no átomo central.", dica: "Dois átomos ligados e nenhum par isolado (AX₂). Ex.: um carbono com dois oxigênios em ligações duplas." },
  { geometria: "angular", E: 2, enunciado: "Monte uma molécula angular com 2 pares isolados no átomo central, como a água.", dica: "AX₂E₂: um átomo do grupo 16 (O, S) com dois ligantes." },
  { geometria: "trigonal_plana", E: 0, enunciado: "Monte uma molécula trigonal plana.", dica: "Três ligantes e nenhum par isolado. O boro é um bom candidato." },
  { geometria: "piramidal_trigonal", E: null, enunciado: "Monte uma molécula piramidal trigonal.", dica: "Três ligantes e um par isolado (AX₃E), como na amônia." },
  { geometria: "tetraedrica", E: 0, enunciado: "Monte uma molécula tetraédrica.", dica: "Quatro ligantes, nenhum par isolado: AX₄." },
  { geometria: "gangorra", E: null, enunciado: "Monte uma espécie com forma de gangorra.", dica: "Cinco regiões: quatro ligantes e um par isolado (AX₄E). Precisa de um átomo central do 3º período em diante." },
  { geometria: "em_t", E: null, enunciado: "Monte uma molécula em forma de T.", dica: "AX₃E₂: três ligantes e dois pares isolados, como no ClF₃." },
  { geometria: "quadrado_planar", E: null, enunciado: "Identifique e monte uma molécula quadrado planar.", dica: "Seis regiões em octaedro, com dois pares isolados em lados opostos (AX₄E₂). Pense no xenônio." },
  { geometria: "bipiramidal_trigonal", E: 0, enunciado: "Monte uma molécula bipiramidal trigonal.", dica: "AX₅: cinco ligantes, sem pares isolados. Fósforo com cloro ou flúor." },
  { geometria: "octaedrica", E: 0, enunciado: "Monte uma molécula octaédrica.", dica: "AX₆: seis ligantes, como no SF₆." },
  { geometria: "piramidal_quadrada", E: null, enunciado: "Monte uma molécula piramidal quadrada.", dica: "AX₅E: cinco ligantes e um par isolado. Halogênio central com cinco flúor.", sup: true },
  { geometria: "linear", E: 3, enunciado: "Monte uma espécie linear com 3 pares isolados no central.", dica: "AX₂E₃: os 3 pares ficam no equador da bipirâmide trigonal (ex.: XeF₂, I₃⁻).", sup: true },
  { geometria: "bipiramidal_pentagonal", E: 0, enunciado: "Monte uma molécula bipiramidal pentagonal.", dica: "AX₇: sete ligantes ao redor de um halogênio grande (IF₇).", sup: true }
];

/* Converte a estrutura do construtor em "molécula" para o visor 3D (geometria ideal). */
export function molDeEstrutura(est, an){
  const L = est.ligantes, rad = est.radical ? 1 : 0;
  const Dtot = L.length + (est.E || 0) + rad;
  // sem regiões, ou fora do alcance do modelo (> 7): mostra só o que dá para posicionar
  let dl = [], dp = [];
  if (L.length && Dtot >= 2 && Dtot <= 7) { try { ({ ligantes: dl, pares: dp } = direcoesIdeais(L.length, (est.E || 0) + rad)); } catch (e) { dl = []; dp = []; } }
  else if (L.length === 1 && Dtot === 1) dl = [[1, 0, 0]];
  else if (Dtot > 7) dl = L.map((_, i) => { const t = 2 * Math.PI * i / L.length; return [Math.cos(t), 0, Math.sin(t)]; });
  const atomos = [{ el: est.central, pos: [0, 0, 0], central: true, pares: est.E, fc: an ? an.fcCentral : 0 }];
  const ligacoes = [], pares_isolados = [];
  L.forEach((l, i) => {
    const d = v.norm(dl[i]), pos = v.mul(d, comprimento(est.central, l.el, l.ordem));
    const k = paresTerminal(l.el, l.ordem);
    atomos.push({ el: l.el, pos, central: false, pares: k, fc: an && an.terminais[i] ? an.terminais[i].fc : 0 });
    ligacoes.push({ a: 0, b: i + 1, ordem: l.ordem });
    direcoesParesTerminais(d, k).forEach(dir => pares_isolados.push({ atomo: i + 1, dir, eletrons: 2 }));
  });
  dp.forEach((d, i) => pares_isolados.push({ atomo: 0, dir: v.norm(d), eletrons: rad && i === dp.length - 1 ? 1 : 2 }));
  const cls = an && an.classificacao;
  const angulos = L.length > 1 ? angulosRepresentativos(dl).map(a => ({ rotulo: "X–A–X", ideal: Math.round(a.valor * 10) / 10, experimental: null })) : [];
  return { id: "construida", formula: an ? an.formula : est.central, nome: "Sua estrutura", carga: an ? an.carga : 0, atomos, ligacoes, pares_isolados, angulos,
           centros: [{ atomo: 0, n: L.length, E: est.E, radical: rad }], axe: cls ? cls.axe : "", geo_eletronica: cls ? cls.eletronica : null,
           geo_molecular: cls ? cls.molecular : null, polaridade: an && an.polaridade ? { polar: an.carga ? null : an.polaridade.polar } : null };
}

/* Índice de moléculas conhecidas (um centro) para reconhecer o que o aluno montou. */
function indiceReferencias(D){
  const idx = new Map();
  D.moleculas.filter(m => !m.multicentro).forEach(m => {
    const c = m.centros[0], ce = m.atomos[c.atomo].el;
    const ligs = m.ligacoes.filter(l => l.a === c.atomo || l.b === c.atomo).map(l => m.atomos[l.a === c.atomo ? l.b : l.a].el);
    idx.set(chaveEstrutura(ce, ligs, c.E, c.radical) + "|" + m.carga, m);
  });
  return idx;
}

/* ---------- tabela periódica ---------- */
function posTabela(e){
  if (e.bloco_f) {
    const linha = e.periodo === 6 ? 9 : 10, base = e.periodo === 6 ? 57 : 89;
    return [linha, 3 + (e.z - base)];
  }
  return [e.periodo, e.grupo];
}
export function tabelaHtml(D){
  return `<div class="tp" role="grid" aria-label="Tabela periódica">${D.elementos.map(e => {
    const [r, c] = posTabela(e);
    const ok = !!e.construtor;
    return `<button type="button" class="tp-el cat-${esc(e.categoria)}${ok ? "" : " fora"}" style="grid-row:${r};grid-column:${c}" data-el="${esc(e.simbolo)}"
      title="${esc(e.nome)} (Z=${e.z})${ok ? "" : " – fora do Construtor"}" aria-label="${esc(e.nome)}, número atômico ${e.z}${ok ? "" : ", fora do Construtor"}">
      <small>${e.z}</small><b>${esc(e.simbolo)}</b></button>`;
  }).join("")}<span class="tp-f" style="grid-row:9;grid-column:1/3">57–71</span><span class="tp-f" style="grid-row:10;grid-column:1/3">89–103</span></div>`;
}

/* ---------- página ---------- */
export async function montar(el, ctx, params){
  const { D, S, G } = ctx;
  const tem3D = suporta3D();
  const refs = indiceReferencias(D);
  const sup = () => S.nivel === "superior";
  const est = { central: null, ligantes: [], E: 0, radical: 0 };
  let ativo = "O", sel = null, an = null, validadas = new Set();
  let modo = "livre", desafios = [], dIdx = 0, dPontos = [], dTent = 0, dDica = false, atividadeId = null, inicio = Date.now();

  el.innerHTML = `
  <div class="tit-linha"><h1>🏗️ Construtor de moléculas</h1>
    <p class="sub">Escolha o átomo central, ligue átomos e coloque pares isolados. A análise VSEPR atualiza a cada passo.</p></div>
  <div class="cn-modos" role="tablist">
    <button type="button" role="tab" id="cnLivre" aria-selected="true">✏️ Construção livre</button>
    <button type="button" role="tab" id="cnDesafio" aria-selected="false">🧩 Desafios</button>
  </div>
  <div id="cnDesafioBox" class="painel desafio" hidden></div>
  <div class="cn">
    <section class="painel cn-tabela">
      <h2 class="h3">1. Elementos</h2>
      <div class="rapidos" role="group" aria-label="Biblioteca de átomos">${RAPIDOS.map(s => `<button type="button" class="chip at" data-el="${s}" style="--c:${EL[s].cor}">${s}</button>`).join("")}</div>
      <details class="tp-det" open><summary>Tabela periódica completa</summary>${tabelaHtml(D)}</details>
      <div class="el-info" id="cnInfo" aria-live="polite"></div>
    </section>
    <section class="cn-centro">
      ${tem3D ? `<div class="visor" id="cnVisor"></div>` : `<div class="visor sem3d"><p>3D indisponível: acompanhe pela lista de ligações e pela análise.</p></div>`}
      <div class="ferr" role="toolbar" aria-label="Ferramentas">
        <button type="button" class="btn peq" data-f="maisE" title="Adicionar par isolado ao átomo central">+ par isolado</button>
        <button type="button" class="btn peq" data-f="menosE">− par isolado</button>
        <button type="button" class="btn peq" data-f="ordem" title="Muda a ordem da ligação selecionada">⇄ ordem da ligação</button>
        <button type="button" class="btn peq" data-f="trocar" title="Troca o átomo selecionado pelo elemento ativo">↻ substituir</button>
        <button type="button" class="btn peq" data-f="excluir">🗑 excluir</button>
        <button type="button" class="btn peq" data-f="girE" aria-label="Girar para a esquerda">⟲</button>
        <button type="button" class="btn peq" data-f="girD" aria-label="Girar para a direita">⟳</button>
        <button type="button" class="btn peq perigo" data-f="limpar">Recomeçar</button>
      </div>
      <div class="cn-lista">
        <p><b>Átomo central:</b> <span id="cnCentral">—</span> · <b>Pares isolados:</b> <span id="cnE">0</span>
          <label class="tg inline" id="cnRadBox" hidden><input type="checkbox" id="cnRad"> elétron desemparelhado</label></p>
        <ol id="cnLigs" class="ligs"></ol>
      </div>
      ${tem3D ? `<div id="cnCtrl">${controlesHtml({ animacao: true, exportar: true, ra: false })}</div>` : ""}
    </section>
    <aside class="painel cn-analise" aria-live="polite" id="cnAnalise"></aside>
  </div>`;

  const { Visor } = await import("./visor3d.js");
  let visor = null, cap = null;
  if (tem3D) {
    visor = new Visor($("#cnVisor"));
    cap = capturarVisor($("#cnVisor"), visor, () => "geomol-construtor-3d");
    ligarControles($("#cnCtrl"), visor, { G });
    visor.aoClicarAtomo = i => { if (i === null) return; sel = i === 0 ? null : i - 1; if (i === 0) toast("Esse é o átomo central.", "info", 1800); desenhar(); };
  }

  const infoElemento = s => {
    const e = D.elementos.find(x => x.simbolo === s);
    if (!e) return;
    ativo = s;
    $$(".tp-el,.at", el).forEach(b => b.setAttribute("aria-pressed", b.dataset.el === s ? "true" : "false"));
    const ok = e.construtor;
    $("#cnInfo").innerHTML = `<p class="el-tit"><b>${esc(e.simbolo)}</b> ${esc(e.nome)} <small>Z=${e.z} · período ${e.periodo}${e.grupo ? " · grupo " + e.grupo : ""}</small></p>
      <p class="dica">${e.config_valencia ? "Valência: " + esc(e.config_valencia) + " · " : ""}${e.eletrons_valencia != null ? e.eletrons_valencia + " elétrons de valência" : ""}${e.eletronegatividade ? " · χ = " + num(e.eletronegatividade, 2) : ""}</p>
      ${ok ? `<p class="dica">${e.construtor === "terminal" ? "Só pode ser átomo ligado (terminal)." : e.construtor === "central" ? "Normalmente é átomo central." : "Pode ser central ou ligado."}${e.expande_octeto ? " Pode expandir a camada de valência." : e.periodo === 2 ? " Não expande o octeto (2º período)." : ""}</p>
        <div class="el-acoes">${e.construtor !== "terminal" ? `<button type="button" class="btn peq pri" data-a="central">Usar como central</button>` : ""}
        ${e.construtor !== "central" || ["S", "C", "N", "O"].includes(s) ? [1, 2, 3].map(o => `<button type="button" class="btn peq" data-a="lig" data-o="${o}" ${(s === "H" || s === "F") && o > 1 ? "disabled" : ""}>+ ligação ${ORDEM_NOME[o]}</button>`).join("") : ""}</div>`
      : `<p class="aviso-txt">${e.categoria && /transicao|lantan|actin/.test(e.categoria) ? "Metal de transição ou de transição interna: os elétrons d e f não seguem as regras simples do VSEPR. Fica fora do Construtor." : e.categoria === "gas_nobre" ? "Gás nobre sem compostos comuns: fora do Construtor (só Kr e Xe formam as moléculas estudadas)." : "Fora do Construtor: o modelo VSEPR é aplicado aqui aos elementos representativos mais comuns em moléculas."}</p>`}`;

  };
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-el]");
    if (b && !b.closest(".ligs")) { infoElemento(b.dataset.el); return; }
    const a = e.target.closest("#cnInfo [data-a]");
    if (a) {
      if (a.dataset.a === "central") { est.central = ativo; if (!EL[ativo] || EL[ativo].papel === "terminal") est.central = null; sel = null; }
      else { if (!est.central) { toast("Primeiro escolha o átomo central.", "info"); return; } if (est.ligantes.length >= 7) { toast("No máximo 7 átomos ligados (limite do modelo).", "info"); return; } est.ligantes.push({ el: ativo, ordem: +a.dataset.o }); sel = est.ligantes.length - 1; }
      desenhar();
    }
  });
  $(".ferr", el).addEventListener("click", e => {
    const b = e.target.closest("[data-f]"); if (!b) return;
    const f = b.dataset.f;
    if (f === "maisE") est.E = Math.min(4, est.E + 1);
    if (f === "menosE") est.E = Math.max(0, est.E - 1);
    if (f === "ordem" && sel !== null) { const l = est.ligantes[sel]; l.ordem = l.ordem % 3 + 1; if ((l.el === "H" || l.el === "F") && l.ordem > 1) l.ordem = 1; }
    if (f === "trocar") { if (sel !== null && EL[ativo] && EL[ativo].papel !== "central") est.ligantes[sel].el = ativo; else if (sel === null && est.central && EL[ativo] && EL[ativo].papel !== "terminal") est.central = ativo; else toast("Selecione um átomo e escolha um elemento compatível.", "info"); }
    if (f === "excluir" && sel !== null) { est.ligantes.splice(sel, 1); sel = est.ligantes.length ? Math.min(sel, est.ligantes.length - 1) : null; }
    if (f === "girE" && visor) visor.girar(-0.3, 0);
    if (f === "girD" && visor) visor.girar(0.3, 0);
    if (f === "limpar") { est.central = null; est.ligantes = []; est.E = 0; est.radical = 0; sel = null; }
    if (!f.startsWith("gir")) desenhar();
  });
  $("#cnRad").addEventListener("change", e => { est.radical = e.target.checked ? 1 : 0; desenhar(); });
  $("#cnLigs").addEventListener("change", e => {
    const i = +e.target.closest("li").dataset.i;
    if (e.target.matches("select.o")) est.ligantes[i].ordem = +e.target.value;
    if (e.target.matches("select.e")) est.ligantes[i].el = e.target.value;
    desenhar();
  });
  $("#cnLigs").addEventListener("click", e => {
    const li = e.target.closest("li"); if (!li) return;
    if (e.target.closest(".rem")) { est.ligantes.splice(+li.dataset.i, 1); sel = null; desenhar(); return; }
    if (!e.target.closest("select")) { sel = +li.dataset.i; desenhar(); }
  });

  function analiseHtml(){
    if (!est.central) return `<h2 class="h3">Análise VSEPR</h2><p class="dica">Comece escolhendo o <b>átomo central</b> na tabela (ex.: C, N, O, S, P, Xe).</p>`;
    const c = an.classificacao, chave = chaveEstrutura(est.central, est.ligantes.map(l => l.el), est.E, est.radical) + "|" + an.carga;
    const ref = an.ok ? refs.get(chave) : null;
    const msgs = an.msgs.map(m => `<li class="m-${m.nivel}">${m.nivel === "erro" ? "⛔" : m.nivel === "aviso" ? "⚠️" : "ℹ️"} ${esc(m.texto)}</li>`).join("");
    return `<h2 class="h3">Análise VSEPR</h2>
      <p class="formula-g">${esc(an.formula)}</p>
      ${ref ? `<p class="achou">🎉 Você montou <b>${esc(ref.nome)}</b> (${esc(ref.formula)})! <button type="button" class="btn peq" id="cnReal">Ver ângulos reais</button> <a class="btn peq" href="#/laboratorio/${encodeURIComponent(ref.id)}">Ficha completa</a></p>` : ""}
      ${msgs ? `<ul class="msgs">${msgs}</ul>` : ""}
      <dl class="cont">
        <div><dt>Elétrons em volta do central</dt><dd>${an.eletronsCentral}</dd></div>
        <div><dt>Carga formal do central</dt><dd>${fmtCarga(an.fcCentral)}</dd></div>
        <div><dt>Carga da espécie</dt><dd>${fmtCarga(an.carga)}</dd></div>
        <div><dt>Regiões de elétrons</dt><dd>${an.D}${est.ligantes.some(l => l.ordem > 1) ? ` <small>(ligação múltipla = 1 região)</small>` : ""}</dd></div>
        ${c ? `<div><dt>Notação</dt><dd class="axe">${esc(c.axe)}</dd></div>
        <div><dt>Geometria eletrônica</dt><dd>${esc(c.eletronica ? c.eletronica.nome : "—")}</dd></div>
        <div><dt>Geometria molecular</dt><dd><b>${esc(c.molecular.nome)}</b></dd></div>
        <div><dt>Ângulos ideais</dt><dd>${esc((c.molecular.angulos || []).join(", "))}</dd></div>
        <div><dt>Polaridade</dt><dd>${an.carga ? "íon (não se classifica como molécula polar/apolar)" : an.polaridade ? (an.polaridade.polar ? "polar" : "apolar") + (an.polaridade.ligacoesPolares && !an.polaridade.polar ? " <small>(ligações polares que se cancelam)</small>" : "") : "—"}</dd></div>` : ""}
      </dl>
      ${an.ok ? `<button type="button" class="btn pri" id="cnValidar">✔ Registrar estrutura</button>` : ""}
      <button type="button" class="btn peq" id="cnOuvir">🔊 Ouvir análise</button>`;
  }

  function desenhar(){
    $("#cnCentral").innerHTML = est.central ? `<b class="at-c" style="--c:${EL[est.central]?.cor || "#ccc"}">${esc(est.central)}</b>` : "escolha na tabela";
    $("#cnE").textContent = est.E;
    $("#cnRadBox").hidden = !sup();
    $("#cnRad").checked = !!est.radical;
    const terminais = Object.keys(EL).filter(s => EL[s].papel !== "central" || ["S", "C", "N", "O"].includes(s));
    $("#cnLigs").innerHTML = est.ligantes.map((l, i) => `<li data-i="${i}" class="${i === sel ? "ativo" : ""}" tabindex="0">
      <span class="n">${i + 1}</span>
      <select class="e" aria-label="Elemento do átomo ${i + 1}">${terminais.map(s => `<option ${s === l.el ? "selected" : ""}>${s}</option>`).join("")}</select>
      <select class="o" aria-label="Ordem da ligação ${i + 1}">${[1, 2, 3].map(o => `<option value="${o}" ${o === l.ordem ? "selected" : ""}>${ORDEM_NOME[o]}</option>`).join("")}</select>
      <button type="button" class="rem" aria-label="Excluir átomo ${i + 1}">✕</button></li>`).join("") || `<li class="vazio">Nenhum átomo ligado ainda. Escolha um elemento e toque em “+ ligação”.</li>`;
    an = est.central ? analisar(est) : null;
    $("#cnAnalise").innerHTML = analiseHtml();
    if (visor) {
      if (est.central) { visor.mostrar(molDeEstrutura(est, an)); visor.destacar(sel === null ? 0 : sel + 1); if (desenhar.enq !== est.ligantes.length) { visor.enquadrar(); desenhar.enq = est.ligantes.length; } }
      else { visor.pivo.clear(); visor.mol = null; desenhar.enq = -1; }
    }
    $("#cnValidar")?.addEventListener("click", registrar);
    $("#cnOuvir")?.addEventListener("click", () => ler($("#cnAnalise").innerText));
    $("#cnReal")?.addEventListener("click", () => {
      const chave = chaveEstrutura(est.central, est.ligantes.map(l => l.el), est.E, est.radical) + "|" + an.carga;
      const m = refs.get(chave); if (m && visor) { visor.mostrar(m); toast(`Mostrando ${esc(m.formula)} com os ângulos medidos. Mude a estrutura para voltar ao modelo ideal.`, "info", 5000); }
    });
  }

  function registrar(){
    if (!an || !an.ok) return;
    const chave = chaveEstrutura(est.central, est.ligantes.map(l => l.el + l.ordem), est.E, est.radical);
    G.registrar("construir", { chave, forma: an.classificacao.molecular.id, expandida: an.eletronsCentral > 8 });
    if (!validadas.has(chave)) { validadas.add(chave); toast(`🏗️ Estrutura registrada: <b>${esc(an.formula)}</b> · ${esc(an.classificacao.molecular.nome)}`, "ok"); }
    else toast("Você já registrou essa estrutura.", "info", 2200);
    if (modo === "desafio") conferirDesafio();
  }

  /* ---------- desafios ---------- */
  function desenharDesafio(){
    const box = $("#cnDesafioBox");
    if (dIdx >= desafios.length) {
      const total = desafios.length, ac = dPontos.filter(p => p > 0).length, pts = dPontos.reduce((s, p) => s + p, 0);
      box.innerHTML = `<h2>🏁 Desafios concluídos</h2><p>Você resolveu <b>${ac} de ${total}</b> e fez <b>${pts}</b> pontos.</p>
        <p><button type="button" class="btn pri" id="dNovo">Jogar de novo</button> <button type="button" class="btn" id="dAuto">📝 Autoavaliação</button></p>`;
      $("#dNovo").onclick = () => iniciarDesafios(desafios);
      $("#dAuto").onclick = () => window.GEPTEC && GEPTEC.autoavaliacao();
      return;
    }
    const d = desafios[dIdx];
    box.innerHTML = `<div class="d-cab"><p class="d-num">Desafio ${dIdx + 1} de ${desafios.length}${atividadeId ? " · atividade da turma" : ""}</p>
      <p class="d-pts">${dPontos.reduce((s, p) => s + p, 0)} pts</p></div>
      <h2 class="d-enun">${esc(d.enunciado || "Monte uma molécula " + (NOMES_FORMA[d.geometria] || d.geometria).toLowerCase() + ".")}</h2>
      ${dDica && d.dica ? `<p class="dica">💡 ${esc(d.dica)}</p>` : ""}
      <p class="d-acoes"><button type="button" class="btn pri" id="dConf">✔ Conferir</button>
        ${d.dica && !dDica ? `<button type="button" class="btn" id="dDica">💡 Dica (−10)</button>` : ""}
        <button type="button" class="btn" id="dPular">Pular</button> <button type="button" class="btn peq" id="dOuvir">🔊</button></p>
      <p class="d-tent dica">${dTent ? `Tentativas erradas: ${dTent}` : "Vale 100 pontos; cada tentativa errada tira 25 (mínimo 40)."}</p>`;
    $("#dConf").onclick = conferirDesafio;
    $("#dDica")?.addEventListener("click", () => { dDica = true; desenharDesafio(); });
    $("#dPular").onclick = () => { dPontos.push(0); proximo(); };
    $("#dOuvir").onclick = () => ler(d.enunciado);
  }
  function conferirDesafio(){
    const d = desafios[dIdx]; if (!d) return;
    const c = an && an.classificacao;
    const certo = an && an.ok && c && c.molecular.id === d.geometria && (d.E === null || d.E === undefined || d.E === est.E);
    if (certo) {
      const pts = Math.max(40, 100 - 25 * dTent - (dDica ? 10 : 0));
      dPontos.push(pts);
      G.registrar("desafio");
      toast(`✅ Correto! ${esc(an.formula)} é ${esc(c.molecular.nome.toLowerCase())}. +${pts} pontos`, "ok");
      proximo();
    } else {
      dTent++;
      const motivo = !an || !est.central ? "Monte uma estrutura primeiro." : !an.ok ? "A estrutura ainda tem erros (veja a análise ao lado)."
        : c.molecular.id !== d.geometria ? `Sua estrutura é ${c.molecular.nome.toLowerCase()} (${c.axe}). Reveja quantos átomos ligados e pares isolados a forma pedida precisa.`
        : `A forma está certa, mas o desafio pede ${d.E} par(es) isolado(s) no central.`;
      toast("❌ " + esc(motivo), "erro", 6000);
      desenharDesafio();
    }
  }
  async function proximo(){
    dIdx++; dTent = 0; dDica = false;
    if (dIdx >= desafios.length) {
      const pts = dPontos.reduce((s, p) => s + p, 0);
      try {
        const r = await api("tentativa", { tipo: "desafio", nivel: S.nivel, atividade_id: atividadeId, total: desafios.length, acertos: dPontos.filter(p => p > 0).length, pontos: pts,
          tempo_s: Math.round((Date.now() - inicio) / 1000), detalhes: desafios.map((d, i) => ({ q: "des:" + d.geometria + (d.E !== null && d.E !== undefined ? ":" + d.E : ""), t: "construcao", a: dPontos[i] > 0, e: d.enunciado })) });
        if (r.xp_ganho) { G.definirXp(r.xp); toast(`⭐ +${r.xp_ganho} XP pelos desafios`, "ok"); }
      } catch (e) { msgErro(e); }
    }
    desenharDesafio();
  }
  function iniciarDesafios(lista){
    desafios = lista; dIdx = 0; dPontos = []; dTent = 0; dDica = false; inicio = Date.now();
    est.central = null; est.ligantes = []; est.E = 0; est.radical = 0; sel = null;
    desenhar(); desenharDesafio();
  }
  const ativarModo = async m => {
    modo = m;
    $("#cnLivre").setAttribute("aria-selected", m === "livre"); $("#cnDesafio").setAttribute("aria-selected", m === "desafio");
    $("#cnDesafioBox").hidden = m !== "desafio";
    if (m === "desafio" && !desafios.length) iniciarDesafios(DESAFIOS_PADRAO.filter(d => !d.sup || sup()));
  };
  $("#cnLivre").onclick = () => ativarModo("livre");
  $("#cnDesafio").onclick = () => ativarModo("desafio");

  // atividade da turma (#/construtor/atividade/ID)
  if (params[0] === "atividade" && params[1]) {
    try {
      const r = await api("atividade", null, "geomol.php", "&id=" + encodeURIComponent(params[1]));
      atividadeId = r.atividade.id;
      modo = "desafio";
      $("#cnLivre").setAttribute("aria-selected", "false"); $("#cnDesafio").setAttribute("aria-selected", "true"); $("#cnDesafioBox").hidden = false;
      iniciarDesafios(r.atividade.dados.desafios);
      toast(`🧩 Atividade: <b>${esc(r.atividade.titulo)}</b>`, "info");
    } catch (e) { msgErro(e); }
  } else if (params[0] === "desafios") ativarModo("desafio");

  infoElemento("O");
  desenhar();

  return { desmontar(){ if (cap) cap.remover(); if (visor) visor.destruir(); } };
}

/* ---------- mini construtor (salas ao vivo) ---------- */
export function miniConstrutor(raiz, { aoMudar } = {}){
  const centrais = Object.keys(EL).filter(s => EL[s].papel !== "terminal");
  const terminais = Object.keys(EL).filter(s => EL[s].papel !== "central" || ["S", "C", "N", "O"].includes(s));
  const est = { central: "", ligantes: [], E: 0 };
  const desenhar = () => {
    const an = est.central && est.ligantes.length ? analisar(est) : null;
    raiz.innerHTML = `<div class="mini-cn">
      <label class="sel">Átomo central <select class="mc-c"><option value="">—</option>${centrais.map(s => `<option ${s === est.central ? "selected" : ""}>${s}</option>`).join("")}</select></label>
      <div class="mc-e">Pares isolados no central: <button type="button" class="btn peq mc-menos" aria-label="Menos um par isolado">−</button> <b>${est.E}</b> <button type="button" class="btn peq mc-mais" aria-label="Mais um par isolado">+</button></div>
      <ol class="ligs">${est.ligantes.map((l, i) => `<li data-i="${i}"><select class="e" aria-label="Elemento ${i + 1}">${terminais.map(s => `<option ${s === l.el ? "selected" : ""}>${s}</option>`).join("")}</select>
        <select class="o" aria-label="Ligação ${i + 1}">${[1, 2, 3].map(o => `<option value="${o}" ${o === l.ordem ? "selected" : ""}>${ORDEM_NOME[o]}</option>`).join("")}</select>
        <button type="button" class="rem" aria-label="Excluir">✕</button></li>`).join("")}</ol>
      <button type="button" class="btn peq mc-add" ${est.ligantes.length >= 7 ? "disabled" : ""}>+ átomo ligado</button>
      <p class="mc-prev dica">${an ? (an.classificacao ? `Prévia: ${esc(an.formula)} · ${esc(an.classificacao.axe)}` : "Estrutura incompleta") + (an.ok ? "" : " · ⚠️ " + esc((an.msgs.find(m => m.nivel === "erro") || {}).texto || "confira a estrutura")) : "Monte a estrutura e envie."}</p></div>`;
    if (aoMudar) aoMudar(est);
  };
  raiz.addEventListener("change", e => {
    if (e.target.matches(".mc-c")) est.central = e.target.value;
    const li = e.target.closest("li");
    if (li && e.target.matches(".e")) est.ligantes[+li.dataset.i].el = e.target.value;
    if (li && e.target.matches(".o")) est.ligantes[+li.dataset.i].ordem = +e.target.value;
    desenhar();
  });
  raiz.addEventListener("click", e => {
    if (e.target.closest(".mc-add")) est.ligantes.push({ el: "F", ordem: 1 });
    else if (e.target.closest(".mc-mais")) est.E = Math.min(4, est.E + 1);
    else if (e.target.closest(".mc-menos")) est.E = Math.max(0, est.E - 1);
    else if (e.target.closest(".rem")) est.ligantes.splice(+e.target.closest("li").dataset.i, 1);
    else return;
    desenhar();
  });
  desenhar();
  return { estrutura: () => ({ central: est.central, ligantes: est.ligantes.map(l => ({ ...l })), E: est.E }) };
}
