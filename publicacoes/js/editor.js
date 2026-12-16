/* GEPTEC Studio · editor de materiais.
   Página automática: a pessoa edita o conteúdo e o modelo visual arruma o desenho.
   Página livre: cada elemento pode ser movido, trocado e formatado (pagina.els). */
import { $, $$, esc, RAIZ, api, studio, aviso, janela, confirma, pergunta, dataBR, linkDe, arquivo } from "./base.js";
import { desenhar, layout, elementos, transborda, fontes, FORMATOS, NOMES_FMT, TPL0, contraste } from "./render.js";
import { quiz, cartas, ligarQuiz } from "./ludico.js";
import { painel } from "./painel-dados.js";
import * as E from "./exportar.js";

const CHAVE = { paginas: "paginas", blocos: "blocos", quiz: "questoes", cartas: "cartas", dashboard: "componentes" };
const NOVO = { paginas: () => ({ titulo: "Título", texto: "", itens: [], desenho: "lista", alt: "" }), blocos: () => ({ titulo: "Título", texto: "" }), quiz: () => ({ enunciado: "", alternativas: ["", "", "", ""], correta: 0, explicacao: "" }), cartas: () => ({ frente: "", verso: "" }), dashboard: () => ({ tipo: "texto", titulo: "Título", valor: "", texto: "", itens: [], alt: "" }) };
const TIPOS = { txt: "Texto", cx: "Forma", ln: "Linha", img: "Imagem", qr: "QR Code", graf: "Gráfico", tab: "Tabela" };
export const CONF = { ok: ["publicado", "Trecho conferido na página"], nao: ["recusado", "Trecho não encontrado no texto"], sem: ["ajustes", "Sem trecho da fonte"], cadastro: ["aprovado", "Vem do cadastro"] };
export const selConf = c => !c ? "" : c.startsWith("outra:") ? `<span class="st ajustes">O trecho está na p. ${esc(c.slice(6))}</span>` : CONF[c] ? `<span class="st ${CONF[c][0]}">${CONF[c][1]}</span>` : "";
const ops = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v ?? "") ? " selected" : ""}>${esc(t)}</option>`).join("");
const copia = x => JSON.parse(JSON.stringify(x));
const grafTxt = g => g ? g.rotulos.map((r, i) => `${r}; ${String(g.valores[i]).replace(".", ",")}`).join("\n") : "";
function lerGraf(t){ const r = [], v = []; for (const l of t.split("\n")) { const k = Math.max(l.lastIndexOf(";"), l.lastIndexOf("\t")); if (k < 1) continue; const s = l.slice(k + 1).trim().replace(/[%\s]/g, ""), n = Number(s.includes(",") || /^-?\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s); if (s && Number.isFinite(n)) { r.push(l.slice(0, k).trim()); v.push(n); } } return { rotulos: r, valores: v }; }
ligarQuiz();

export let mudou = () => false;
export async function editor(V, id, C, sair){
  const r = await studio("material&id=" + id), item = { ...r.item, link: r.item.link || linkDe(r.item) }; let M = r.material, d = copia(M.dados), forma = M.forma, ks = CHAVE[forma];
  d[ks] ??= []; const pag = forma === "paginas"; let k = 0, sel = -1, feito = [], refeito = [], base = JSON.stringify([M.titulo, M.publico, d]), foto = JSON.stringify(d), T = 0;
  const trava = M.status === "publicado" && !C.aprova, tplDe = () => ({ ...TPL0, ...(C.templates.find(t => t.id === +d.tpl) || C.templates[0])?.dados });
  mudou = () => !trava && !!$("#ed") && JSON.stringify([$("#m-tit")?.value ?? M.titulo, $("#m-pub")?.value ?? M.publico, d]) !== base;
  const iaPode = C.ia.ativa ? (item.ia_autorizada ? "" : "O envio desta publicação à IA não foi autorizado no cadastro.") : "O serviço de IA não está configurado.";
  /* desfazer: guarda o estado anterior quando a pessoa para de mexer */
  const marca = () => { clearTimeout(T); T = setTimeout(fecha, 450); $("#ed-est") && ($("#ed-est").textContent = "Mudanças ainda não salvas."); };
  const fecha = () => { clearTimeout(T); const n = JSON.stringify(d); if (n === foto) return; feito.push(foto); if (feito.length > 80) feito.shift(); refeito = []; foto = n; botoes(); };
  const volta = (de, para) => { fecha(); if (!de.length) return; para.push(foto); foto = de.pop(); d = JSON.parse(foto); k = Math.min(k, d[ks].length - 1); sel = -1; tudo(); botoes(); $("#ed-est").textContent = "Mudanças ainda não salvas."; };
  const botoes = () => { const a = $("#b-des"), b = $("#b-ref"); if (a) { a.disabled = !feito.length; b.disabled = !refeito.length; } };

  V.innerHTML = `<div id="ed"><div class="tit"><div style="min-width:0"><button class="btn sm" type="button" id="b-volta">← Pasta da publicação</button><h2 style="margin:10px 0 2px">${esc(M.tipo_nome)}</h2><p><span class="st ${M.status}">${{ revisao: "Aguardando revisão", aprovado: "Aprovado", publicado: "Publicado", recusado: "Recusado" }[M.status]}</span> ${{ ia: "Feito com IA", montagem: "Montado com dados do cadastro", manual: "Feito à mão" }[M.origem] || ""} · versão <span id="ed-v">${M.versao}</span> · <a href="${linkDe(item)}" target="_blank">${esc(item.titulo)}</a></p></div></div>
    ${trava ? `<p class="pb-aviso-cx">Este material está publicado. Para mudar, duplique-o na pasta da publicação.</p>` : M.status === "aprovado" || M.status === "publicado" ? `<p class="pb-aviso-cx">Ao salvar uma mudança, o material sai do portal e volta para a revisão.</p>` : ""}<div id="ed-av"></div>
    <div class="pb-form pb-sec"><div class="duas"><label>Título do material<input id="m-tit" maxlength="300" value="${esc(M.titulo)}"></label><label>Público<select id="m-pub">${ops(Object.fromEntries(["", ...C.publicos].map(p => [p, p || "Não definido"])), M.publico)}</select></label>${pag ? `<label>Formato<select id="m-fmt">${ops(NOMES_FMT, d.formato)}</select></label><label>Modelo visual<select id="m-tpl">${ops(Object.fromEntries(C.templates.map(t => [t.id, t.nome])), d.tpl || C.templates[0]?.id)}</select></label>` : ""}</div></div>
    <div class="ed-corpo"${trava ? " inert" : ""} id="ed-c"></div>
    <div class="pb-salvar"><button class="btn pri" type="button" id="b-salva"${trava ? " disabled" : ""}>Salvar</button><button class="btn" type="button" id="b-des" disabled>↶ Desfazer</button><button class="btn" type="button" id="b-ref" disabled>↷ Refazer</button><button class="btn" type="button" id="b-ver">Visualizar</button><button class="btn" type="button" id="b-exp">Baixar</button><button class="btn" type="button" id="b-vers">Versões</button><span class="pb-nota" id="ed-est" role="status"></span></div></div>`;
  const avisos = () => { $("#ed-av").innerHTML = M.avisos.length ? `<details class="pb-aviso-cx" open><summary>Antes de aprovar, olhe ${M.avisos.length === 1 ? "este ponto" : `estes ${M.avisos.length} pontos`}</summary><ul>${M.avisos.map(a => `<li>${esc(a)}</li>`).join("")}</ul></details>` : ""; }; avisos();

  /* ---------- peças comuns ---------- */
  const fonteF = x => `<details style="margin-top:4px"><summary style="font-weight:800;cursor:pointer">Fonte ${selConf(x.conf)}</summary><div class="pb-form" style="margin-top:8px"><div class="duas"><label>Este conteúdo é<select data-f="natureza">${ops(C.naturezas, x.natureza || "sintese")}</select></label><label>Página da publicação<input data-f="pagina" value="${esc(x.pagina || "")}"></label></div><label>Trecho literal que sustenta o conteúdo<textarea data-f="trecho" style="min-height:56px">${esc(x.trecho || "")}</textarea></label><p class="pb-nota" style="margin:0">Ao salvar, o trecho é procurado na página indicada.</p></div></details>`;
  const grafF = g => `<details${g ? " open" : ""}><summary style="font-weight:800;cursor:pointer">Gráfico</summary><div class="pb-form" style="margin-top:8px"><div class="duas"><label>Tipo<select data-g="tipo">${ops({ "": "Sem gráfico", barras: "Barras", linhas: "Linhas", setores: "Setores", funil: "Funil (do maior para o menor)", pictograma: "Pictograma (até 100 no total)" }, g?.tipo)}</select></label><label>Unidade<input data-g="unidade" value="${esc(g?.unidade || "")}" placeholder="%, estudos, alunos"></label></div><label>Dados, um por linha (rótulo; valor)<textarea data-g="dados" placeholder="2021; 12&#10;2022; 18">${esc(grafTxt(g))}</textarea></label><p class="pb-nota" style="margin:0">Use só números que estão na publicação.</p></div></details>`;
  const iaF = `<details><summary style="font-weight:800;cursor:pointer">Pedir uma mudança à IA</summary>${iaPode ? `<p class="pb-nota">${iaPode}</p>` : `<div class="pb-form" style="margin-top:8px"><label>O que mudar<textarea data-ia style="min-height:60px" placeholder="Ex.: deixe mais simples, para o Ensino Médio"></textarea></label><div class="bts" style="margin:0"><button class="btn sm" type="button" data-ped="1">Só este elemento</button>${d[ks].length > 1 ? `<button class="btn sm" type="button" data-ped="2">Todos, um por um</button>` : ""}</div></div>`}</details>`;
  const campos = { paginas: ["titulo", "texto", "itens", "alt"], blocos: ["titulo", "texto"], dashboard: ["titulo", "texto", "itens", "alt"] }[forma];
  async function pedeIA(b, x){
    const p = $("[data-ia]", b.closest("details")).value.trim(); if (!p) return aviso("Escreva o que mudar.", true); const alvo = b.dataset.ped === "2" ? d[ks] : [x], props = []; b.disabled = true;
    try { for (const [n, y] of alvo.entries()) { b.textContent = `Pedindo ${n + 1} de ${alvo.length}…`; const { els, ...limpo } = y; props.push([y, (await studio("editar_ia", { id, pedido: p, elemento: limpo })).elemento]); } } catch (e) { aviso(e.message, true); }
    b.disabled = false; b.textContent = b.dataset.ped === "2" ? "Todos, um por um" : "Só este elemento"; if (!props.length) return;
    const tx = y => [y.titulo, y.texto, ...(y.itens || [])].filter(Boolean).join("\n"), dl = janela("Proposta da IA", `<p>Compare e aplique só o que estiver certo.</p>${props.map(([y, n], i) => `<div class="pb-sec"><label class="lado" style="display:flex;gap:8px;font-weight:800"><input type="checkbox" data-n="${i}" checked> Aplicar em ${d[ks].indexOf(y) + 1}</label><div class="pb-dois" style="grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))"><div><h3>Como está</h3><p class="pb-texto">${esc(tx(y))}</p></div><div><h3>Proposta</h3><p class="pb-texto">${esc(tx(n))}</p>${selConf(n.conf)}</div></div></div>`).join("")}<div class="bts"><button class="btn pri" type="button" id="ia-ok">Aplicar marcadas</button><button class="btn" type="button" data-x>Descartar</button></div>`, { larga: true });
    $("#ia-ok", dl).onclick = () => { fecha(); $$("[data-n]:checked", dl).forEach(c => { const [y, n] = props[c.dataset.n]; for (const q of [...campos, "natureza", "pagina", "trecho", "conf"]) if (n[q] !== undefined && (n[q] !== "" || q !== "alt")) y[q] = n[q]; delete y.els; }); dl.close(); fecha(); tudo(); aviso("Aplicado. Confira e salve."); };
  }
  /* liga os campos data-f, data-g e data-ia de uma caixa ao objeto x */
  function liga(el, x, aoMudar = () => {}){
    el.addEventListener("input", e => {
      const q = e.target.dataset; if (q.f) { x[q.f] = q.f === "itens" || q.f === "alternativas" ? e.target.value.split("\n").map(s => s.trim()).filter(Boolean) : e.target.value; if (q.f === "trecho" || q.f === "pagina" || (x.conf === "cadastro" && !["alt", "natureza", "desenho", "papel"].includes(q.f))) delete x.conf; marca(); aoMudar(q.f); }
      if (q.g) { const t = $("[data-g=tipo]", el).value, v = lerGraf($("[data-g=dados]", el).value); if (t && v.valores.length > 1) x.grafico = { tipo: t, unidade: $("[data-g=unidade]", el).value.trim(), ...v }; else delete x.grafico; if (x.conf === "cadastro") delete x.conf; marca(); aoMudar("grafico"); }
    });
    el.addEventListener("click", e => { const b = e.target.closest("[data-ped]"); if (b) pedeIA(b, x); });
  }
  const tudo = () => { botoes(); pag ? paginas() : lista(); };
  const mexe = (n, a) => { fecha(); const L = d[ks]; if (a === "sobe" && n) [L[n - 1], L[n]] = [L[n], L[n - 1]]; if (a === "desce" && n < L.length - 1) [L[n + 1], L[n]] = [L[n], L[n + 1]]; if (a === "dup") L.splice(n + 1, 0, copia(L[n])); if (a === "tira") { if (L.length < 2) return aviso("O material precisa de pelo menos um elemento.", true); L.splice(n, 1); } if (a === "novo") L.splice(n + 1, 0, { ...NOVO[forma](), natureza: "sugestao", pagina: "", trecho: "", conf: "" }); k = Math.max(0, Math.min(L.length - 1, a === "sobe" ? n - 1 : ["desce", "dup", "novo"].includes(a) ? n + 1 : n)); sel = -1; fecha(); marca(); tudo(); };

  /* ---------- textos, quiz, cartas e dashboard ---------- */
  function lista(){
    const F = {
      blocos: x => `<label>Título<input data-f="titulo" value="${esc(x.titulo)}"></label><label>Texto<textarea data-f="texto" style="min-height:${Math.min(320, 90 + (x.texto || "").length / 4)}px">${esc(x.texto)}</textarea></label>${x.texto?.includes("{CITACOES}") ? `<p class="pb-nota" style="margin:0">{CITACOES} vira a referência em ABNT, APA e Vancouver.</p>` : ""}`,
      quiz: (x, n) => `<label>Pergunta<textarea data-f="enunciado" style="min-height:60px">${esc(x.enunciado)}</textarea></label><fieldset><legend>Alternativas (marque a correta)</legend>${x.alternativas.map((a, j) => `<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><input type="radio" name="c${n}" data-c="${j}" aria-label="A alternativa ${j + 1} é a correta"${x.correta === j ? " checked" : ""} style="width:20px;height:20px;flex:none"><input data-alt="${j}" aria-label="Alternativa ${j + 1}" value="${esc(a)}" style="flex:1"><button class="btn sm ic" type="button" data-ax="${j}" aria-label="Retirar alternativa ${j + 1}">✕</button></div>`).join("")}<button class="btn sm" type="button" data-am>Adicionar alternativa</button></fieldset><label>Explicação<textarea data-f="explicacao" style="min-height:60px">${esc(x.explicacao)}</textarea></label>`,
      cartas: x => `<div class="duas"><label>Frente<textarea data-f="frente" style="min-height:70px">${esc(x.frente)}</textarea></label><label>Verso<textarea data-f="verso" style="min-height:70px">${esc(x.verso)}</textarea></label></div>`,
      dashboard: x => `<div class="duas"><label>Componente<select data-f="tipo">${ops({ indicador: "Indicador", texto: "Texto", lista: "Lista", grafico: "Gráfico", fluxo: "Etapas em ordem" }, x.tipo)}</select></label><label>Título<input data-f="titulo" value="${esc(x.titulo)}"></label><label>Valor (indicador)<input data-f="valor" value="${esc(x.valor)}"></label></div><label>Texto<textarea data-f="texto" style="min-height:60px">${esc(x.texto)}</textarea></label><label>Itens, um por linha<textarea data-f="itens" style="min-height:60px">${esc((x.itens || []).join("\n"))}</textarea></label>${grafF(x.grafico)}<label>Descrição do gráfico para quem não enxerga<input data-f="alt" value="${esc(x.alt)}"></label>`
    }[forma];
    $("#ed-c").innerHTML = d[ks].map((x, n) => `<section class="pb-sec pb-form" data-n="${n}"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><b>${n + 1} de ${d[ks].length}</b><span class="bts" style="margin:0">${[["sobe", "↑", "Subir"], ["desce", "↓", "Descer"], ["dup", "⧉", "Duplicar"], ["tira", "✕", "Excluir"]].map(([a, i, t]) => `<button class="btn sm ic${a === "tira" ? " perigo" : ""}" type="button" data-mx="${a}" aria-label="${t} o elemento ${n + 1}" title="${t}">${i}</button>`).join("")}</span></div>${F(x, n)}${fonteF(x)}${campos ? iaF : ""}</section>`).join("") + `<button class="btn" type="button" id="b-novo">Adicionar elemento</button>`;
    $$("[data-n]", $("#ed-c")).forEach(el => {
      const n = +el.dataset.n, x = d[ks][n]; liga(el, x);
      el.addEventListener("input", e => { if (e.target.dataset.alt !== undefined) { x.alternativas[+e.target.dataset.alt] = e.target.value; marca(); } if (e.target.dataset.c) { x.correta = +e.target.dataset.c; marca(); } });
      el.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.mx) { mexe(n, b.dataset.mx); return; } if (b.dataset.ax !== undefined) { if (x.alternativas.length < 3) return aviso("A pergunta precisa de pelo menos duas alternativas.", true); const j = +b.dataset.ax; x.alternativas.splice(j, 1); if (x.correta >= j && x.correta) x.correta--; fecha(); marca(); lista(); } if ("am" in b.dataset) { x.alternativas.push(""); fecha(); marca(); lista(); } });
    });
    $("#b-novo").onclick = () => mexe(d[ks].length - 1, "novo");
  }

  /* ---------- páginas visuais ---------- */
  let escala = 1, pinta = 0;
  function paginas(){
    const P = d.paginas, p = P[k], livre = !!p.els;
    $("#ed-c").innerHTML = `<div class="ed-tiras" role="group" aria-label="Páginas">${P.map((_, n) => `<button type="button" data-k="${n}" aria-current="${n === k}" aria-label="Página ${n + 1}"><canvas width="90" height="90"></canvas><span>${n + 1}</span></button>`).join("")}<button type="button" data-mx="novo" class="mais" aria-label="Adicionar página">＋</button></div>
      <div class="ed-dois"><div style="min-width:0"><div class="bts" style="margin:0 0 8px">${[["sobe", "← Antes"], ["desce", "Depois →"], ["dup", "Duplicar"], ["tira", "Excluir"]].map(([a, t]) => `<button class="btn sm${a === "tira" ? " perigo" : ""}" type="button" data-mx="${a}">${t}</button>`).join("")}<button class="btn sm" type="button" id="b-livre">${livre ? "Voltar ao desenho automático" : "Mover e formatar elementos"}</button></div>
        <div class="ed-palco" id="palco"><canvas id="tela"></canvas><div id="capas"></div></div>${livre ? `<div class="bts" role="group" aria-label="Inserir">${[["txt", "Texto"], ["img", "Imagem"], ["cx", "Forma"], ["ln", "Linha"], ["seta", "Seta"], ["graf", "Gráfico"], ["tab", "Tabela"], ["qr", "QR Code"], ["ref", "Referência"], ["geptec", "Logo GEPTEC"], ["ifal", "Logo IFAL"]].map(([a, t]) => `<button class="btn sm" type="button" data-ins="${a}">+ ${t}</button>`).join("")}</div><p class="pb-nota">Arraste para mover e use o canto para mudar o tamanho. Pelo teclado: Tab escolhe, setas movem, Shift com setas muda o tamanho, Delete exclui.</p>` : ""}</div>
        <div class="pb-sec pb-form" id="props"></div></div>`;
    const c = $("#ed-c"); $$(".ed-tiras [data-k]", c).forEach(b => b.onclick = () => { fecha(); k = +b.dataset.k; sel = -1; paginas(); $(`.ed-tiras [data-k="${k}"]`)?.focus(); }); $$("[data-mx]", c).forEach(b => b.onclick = () => mexe(k, b.dataset.mx)); $$("[data-ins]", c).forEach(b => b.onclick = () => insere(b.dataset.ins));
    $("#b-livre").onclick = async () => { fecha(); if (livre) { if (!await confirma("Voltar ao automático", "As posições e os elementos que você mexeu nesta página serão descartados. O conteúdo em texto continua.", "Voltar ao automático")) return; delete p.els; } else { await fontes(); p.els = layout(d, k, tplDe(), item); } sel = -1; fecha(); marca(); paginas(); };
    conteudo(); desenha(); minis();
  }
  async function minis(){ const v = ++pinta; for (const b of $$(".ed-tiras [data-k]")) { if (v !== pinta) return; await desenhar($("canvas", b), d, +b.dataset.k, tplDe(), item, .12).catch(() => {}); } }
  let tm = 0; const repinta = () => { desenha(); clearTimeout(tm); tm = setTimeout(() => { const b = $(`.ed-tiras [data-k="${k}"] canvas`); if (b) desenhar(b, d, k, tplDe(), item, .12).catch(() => {}); }, 500); };
  async function desenha(){
    const cv = $("#tela"); if (!cv) return; await desenhar(cv, d, k, tplDe(), item, .75); const p = d.paginas[k], [W] = FORMATOS[d.formato] || FORMATOS["1:1"]; escala = cv.clientWidth / W;
    if (p?.els) capas(); else { const n = elementos(d, k, tplDe(), item).filter(transborda).length; $("#capas").innerHTML = ""; const a = $("#cabe"); if (a) a.textContent = n ? "Há texto demais para esta página: encurte ou divida em duas." : ""; }
  }
  const caixa = e => ({ x: Math.min(e.x, e.x + e.w), y: Math.min(e.y, e.y + e.h), w: Math.abs(e.w), h: Math.abs(e.h) });
  function capas(){
    const p = d.paginas[k], el = $("#capas"), foco = document.activeElement?.dataset?.e, [W, H] = FORMATOS[d.formato], pc = (v, t) => (v / t * 100).toFixed(3) + "%";
    el.innerHTML = p.els.map((e, n) => { const b = caixa(e), fino = e.t === "ln" ? 14 : 0; return `<div tabindex="0" role="button" data-e="${n}" aria-pressed="${n === sel}" aria-label="${TIPOS[e.t]}${e.txt ? ": " + esc(e.txt.slice(0, 60)) : ""}" style="left:${pc(b.x - fino, W)};top:${pc(b.y - fino, H)};width:${pc(b.w + 2 * fino, W)};height:${pc(b.h + 2 * fino, H)}">${n === sel ? "<i></i>" : ""}</div>`; }).join("");
    if (foco !== undefined) $(`[data-e="${foco}"]`, el)?.focus({ preventScroll: true });
    el.onpointerdown = ev => {
      const b = ev.target.closest("[data-e]"); if (!b) { if (sel >= 0) { sel = -1; capas(); conteudo(); } return; }
      const n = +b.dataset.e, e = p.els[n], redi = ev.target.tagName === "I", x0 = ev.clientX, y0 = ev.clientY, o = { ...e }; if (n !== sel) { sel = n; capas(); conteudo(); $(`[data-e="${n}"]`, el).focus({ preventScroll: true }); } if (ev.button) return;
      ev.preventDefault(); let andou = false;
      const move = q => { const dx = (q.clientX - x0) / escala, dy = (q.clientY - y0) / escala; if (!andou && Math.hypot(dx, dy) < 5 / escala) return; andou = true; if (redi) { e.w = e.t === "ln" ? o.w + dx : Math.max(20, o.w + dx); e.h = e.t === "ln" ? o.h + dy : Math.max(20, o.h + dy); if (e.t === "qr") e.h = e.w; } else { e.x = o.x + dx; e.y = o.y + dy; } const c = caixa(e), f = e.t === "ln" ? 14 : 0, z = $(`[data-e="${n}"]`, el); z.style.left = pc(c.x - f, W); z.style.top = pc(c.y - f, H); z.style.width = pc(c.w + 2 * f, W); z.style.height = pc(c.h + 2 * f, H); };
      const solta = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", solta); removeEventListener("pointercancel", solta); if (andou) { for (const q of ["x", "y", "w", "h"]) e[q] = Math.round(e[q]); fecha(); marca(); repinta(); conteudo(); } };
      addEventListener("pointermove", move); addEventListener("pointerup", solta); addEventListener("pointercancel", solta);
    };
    el.onkeydown = ev => {
      const b = ev.target.closest("[data-e]"); if (!b) return; const n = +b.dataset.e, e = p.els[n], s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
      if (s) { ev.preventDefault(); const q = 8; if (ev.shiftKey) { e.w = e.t === "ln" ? e.w + s[0] * q : Math.max(20, e.w + s[0] * q); e.h = e.t === "ln" ? e.h + s[1] * q : Math.max(20, e.h + s[1] * q); } else { e.x += s[0] * q; e.y += s[1] * q; } if (sel !== n) { sel = n; conteudo(); } else for (const z of ["x", "y", "w", "h"]) { const c = $(`#props [data-p=${z}]`); if (c) c.value = Math.round(e[z]); } marca(); repinta(); }
      else if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); sel = n; capas(); conteudo(); $("#props textarea, #props input")?.focus(); }
      else if (ev.key === "Delete" || ev.key === "Backspace") { ev.preventDefault(); tiraEl(n); }
    };
  }
  const tiraEl = n => { fecha(); d.paginas[k].els.splice(n, 1); sel = -1; fecha(); marca(); repinta(); conteudo(); };
  async function escolheImagem(){
    return new Promise(ok => {
      const imgs = item.arquivos.filter(a => a.mime.startsWith("image/")); let r = null;
      const dl = janela("Escolher imagem", `<p>Use fotos e figuras reais da publicação ou do produto. Para ir ao portal, a imagem precisa estar liberada no painel, com direitos e texto alternativo.</p>${imgs.length ? `<div class="pb-grade galeria">${imgs.map(a => `<button type="button" class="pb-gal" data-a="${a.id}" style="border:0;cursor:pointer;padding:0"><img src="${arquivo(a.id)}" alt="${esc(a.alt)}" style="width:100%;height:110px;object-fit:cover"><span>${esc(a.titulo || a.nome)}${a.publico ? "" : " (fechada)"}</span></button>`).join("")}</div>` : "<p>Esta publicação ainda não tem imagens.</p>"}<form class="pb-form" style="margin-top:14px"><label>Enviar outra imagem<input type="file" name="arquivo" accept="image/png,image/jpeg,image/webp" required></label><label>O que a imagem mostra (texto alternativo)<input name="alt" required></label><label>Autoria ou fonte<input name="origem" required placeholder="Ex.: foto da equipe, 2026. Se foi feita por IA, diga aqui"></label><div class="bts"><button class="btn pri">Enviar e usar</button></div></form>`, { larga: true, aoFechar: () => ok(r) });
      $$("[data-a]", dl).forEach(b => b.onclick = () => { r = "arq:" + b.dataset.a; dl.close(); });
      $("form", dl).onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); f.append("id", item.id); $(".btn.pri", dl).disabled = true; try { const j = await api("g_upload", f); item.arquivos.push({ ...j.arquivo, alt: f.get("alt"), titulo: j.arquivo.nome }); r = "arq:" + j.arquivo.id; dl.close(); } catch (x) { aviso(x.message, true); $(".btn.pri", dl).disabled = false; } };
    });
  }
  async function insere(a){
    const [W, H] = FORMATOS[d.formato], t = tplDe(), u = Math.min(W, H) / 1080, c = (w, h) => ({ x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w: Math.round(w), h: Math.round(h) }); let e;
    if (a === "txt") e = { t: "txt", ...c(600 * u, 160 * u), txt: "Novo texto", tam: 44 * u, peso: 700, cor: t.texto, fonte: t.fonte, min: 18 * u };
    if (a === "ref") { const { citar, semMarcas } = await import("./citar.js"); e = { t: "txt", ...c(W * .84, 150 * u), txt: semMarcas(citar(item, item.link).ABNT), tam: 26 * u, peso: 700, cor: t.texto, fonte: t.fonte, min: 14 * u }; }
    if (a === "cx") e = { t: "cx", ...c(400 * u, 240 * u), cor: t.cor, r: 18 * u }; if (a === "ln" || a === "seta") e = { t: "ln", ...c(420 * u, 0), cor: t.cor, e: 8 * u, ...(a === "seta" ? { seta: 1 } : {}) };
    if (a === "qr") e = { t: "qr", ...c(300 * u, 300 * u), url: item.link }; if (a === "graf") e = { t: "graf", ...c(W * .8, H * .5), g: { tipo: "barras", unidade: "", rotulos: ["Item A", "Item B"], valores: [1, 2] }, cor: t.cor, txtCor: t.texto, fonte: t.fonte, tam: 30 * u };
    if (a === "tab") e = { t: "tab", ...c(W * .8, 300 * u), linhas: [["Coluna 1", "Coluna 2"], ["", ""], ["", ""]], cor: t.faixa, txtCor: t.texto, fonte: t.fonte, tam: 30 * u };
    if (a === "geptec" || a === "ifal") e = { t: "img", ...c(230 * u, 100 * u), src: "logo:" + a, placa: 1 }; if (a === "img") { const s = await escolheImagem(); if (!s) return; e = { t: "img", ...c(560 * u, 420 * u), src: s, cobre: 1 }; }
    const L = d.paginas[k].els; if (L.length >= 80) return aviso("Cada página aceita até 80 elementos.", true); fecha(); L.push(e); sel = L.length - 1; fecha(); marca(); repinta(); conteudo();
  }
  /* painel da direita: o elemento escolhido ou o conteúdo da página */
  function conteudo(){
    const el0 = $("#props"), el = el0.cloneNode(false); el0.replaceWith(el); const p = d.paginas[k], e = p.els?.[sel];
    if (e) {
      const num = (q, t, o = "") => `<label>${t}<input type="number" data-p="${q}" value="${Math.round(e[q] ?? 0)}" ${o}></label>`, cor = (q, t) => `<label>${t}<input type="color" data-p="${q}" value="${esc(e[q])}" style="width:100%;height:42px;border:2px solid var(--line);border-radius:10px;background:none"></label>`;
      el.innerHTML = `<h2 style="margin:0">${TIPOS[e.t]}</h2>${e.t === "txt" ? `<label>Texto<textarea data-p="txt">${esc(e.txt)}</textarea></label><div class="duas"><label>Letra<select data-p="fonte">${ops({ Nunito: "Nunito", Georgia: "Georgia", Verdana: "Verdana", Arial: "Arial" }, e.fonte)}</select></label><label>Peso<select data-p="peso">${ops({ 700: "Normal", 800: "Forte", 900: "Muito forte" }, e.peso)}</select></label>${num("tam", "Tamanho máximo", 'min="10" max="400"')}<label>Alinhamento<select data-p="al">${ops({ left: "Esquerda", center: "Centro", right: "Direita" }, e.al || "left")}</select></label>${cor("cor", "Cor")}</div><p class="pb-nota" style="margin:0" id="ct"></p>` : ""}
        ${e.t === "cx" ? `<div class="duas">${cor("cor", "Cor")}${num("r", "Canto arredondado", 'min="0"')}</div>` : ""}${e.t === "ln" ? `<div class="duas">${cor("cor", "Cor")}${num("e", "Espessura", 'min="1" max="60"')}</div><label class="lado"><input type="checkbox" data-p="seta"${e.seta ? " checked" : ""}> Ponta de seta</label>` : ""}
        ${e.t === "img" ? `<button class="btn" type="button" id="p-img">Trocar imagem</button><label class="lado"><input type="checkbox" data-p="cobre"${e.cobre ? " checked" : ""}> Preencher a área (corta as bordas)</label><label class="lado"><input type="checkbox" data-p="placa"${e.placa ? " checked" : ""}> Fundo branco atrás</label>` : ""}${e.t === "qr" ? `<label>Link do QR Code<input type="url" data-p="url" value="${esc(e.url)}"></label>` : ""}
        ${e.t === "graf" ? `<div class="duas"><label>Tipo<select data-q="tipo">${ops({ barras: "Barras", linhas: "Linhas", setores: "Setores", funil: "Funil (do maior para o menor)", pictograma: "Pictograma (até 100 no total)" }, e.g.tipo)}</select></label><label>Unidade<input data-q="unidade" value="${esc(e.g.unidade)}"></label>${cor("cor", "Cor")}</div><label>Dados (rótulo; valor)<textarea data-q="dados">${esc(grafTxt(e.g))}</textarea></label>` : ""}${e.t === "tab" ? `<label>Tabela: uma linha por linha, colunas separadas por ponto e vírgula<textarea data-q="tab" style="min-height:130px">${esc(e.linhas.map(l => l.join("; ")).join("\n"))}</textarea></label>${cor("cor", "Cor do cabeçalho")}` : ""}
        <details><summary style="font-weight:800;cursor:pointer">Posição e tamanho</summary><div class="duas" style="margin-top:8px">${num("x", "Esquerda")}${num("y", "Topo")}${num("w", "Largura")}${num("h", "Altura")}</div><label>Opacidade<input type="range" data-p="op" min="0.1" max="1" step="0.05" value="${e.op ?? 1}"></label></details>
        <div class="bts" style="margin:0"><button class="btn sm" type="button" data-o="frente">Trazer para a frente</button><button class="btn sm" type="button" data-o="tras">Enviar para trás</button><button class="btn sm" type="button" data-o="dup">Duplicar</button><button class="btn sm perigo" type="button" data-o="x">Excluir</button></div>`;
      const ct = () => { const t = $("#ct", el); if (t) { const c = contraste(e.cor, d.paginas[k].fundo || tplDe().fundo); t.textContent = `Contraste com o fundo da página: ${c.toFixed(1).replace(".", ",")}:1${c < 4.5 ? ". Se o texto estiver direto no fundo, escolha uma cor mais forte (mínimo 4,5:1)." : ""}${transborda(e) ? " O texto não cabe na caixa." : ""}`; } }; ct();
      el.oninput = ev => {
        const q = ev.target.dataset; if (q.p) e[q.p] = ev.target.type === "checkbox" ? (ev.target.checked ? 1 : 0) : ["number", "range"].includes(ev.target.type) || q.p === "peso" ? Number(ev.target.value) : ev.target.value;
        if (q.q === "tab") { const L = ev.target.value.split("\n").filter(l => l.trim()).slice(0, 30).map(l => l.split(";").map(c => c.trim()).slice(0, 10)), n = Math.max(1, ...L.map(l => l.length)); if (L.length) e.linhas = L.map(l => [...l, ...Array(n - l.length).fill("")]); } else if (q.q) { const v = lerGraf($("[data-q=dados]", el).value); if (v.valores.length > 1) e.g = { tipo: $("[data-q=tipo]", el).value, unidade: $("[data-q=unidade]", el).value.trim(), ...v }; }
        marca(); ct(); repinta();
      };
      $("#p-img", el)?.addEventListener("click", async () => { const s = await escolheImagem(); if (s) { fecha(); e.src = s; fecha(); marca(); repinta(); } });
      el.onclick = ev => { const o = ev.target.closest("[data-o]")?.dataset.o; if (!o) return; const L = p.els; if (o === "x") return tiraEl(sel); fecha(); if (o === "dup") { L.push({ ...copia(e), x: e.x + 30, y: e.y + 30 }); sel = L.length - 1; } else { L.splice(sel, 1); o === "frente" ? L.push(e) : L.unshift(e); sel = L.indexOf(e); } fecha(); marca(); repinta(); conteudo(); };
      return;
    }
    el.innerHTML = `<h2 style="margin:0">Página ${k + 1}</h2>${p.els ? `<p class="pb-nota" style="margin:0">Esta página foi arrumada à mão: clique em um elemento do desenho para mudar o que aparece. Os campos abaixo valem para a versão em texto, usada por leitores de tela.</p>` : ""}<label>Título<textarea data-f="titulo" style="min-height:52px">${esc(p.titulo)}</textarea></label><label>Texto<textarea data-f="texto">${esc(p.texto)}</textarea></label><label>Itens, um por linha (“assunto: explicação”)<textarea data-f="itens">${esc((p.itens || []).join("\n"))}</textarea></label>
      ${p.els ? "" : `<div class="duas"><label>Desenho dos itens<select data-f="desenho">${ops({ lista: "Lista", fluxo: "Fluxograma", tempo: "Linha do tempo", mapa: "Mapa" }, p.desenho)}</select></label><label>Papel da página<select data-f="papel">${ops({ "": "Conteúdo", capa: "Capa", fim: "Final com QR Code" }, p.papel)}</select></label></div>${grafF(p.grafico)}`}<p class="pb-erro" id="cabe" style="margin:0"></p>
      <label>Texto alternativo (o que a página mostra)<textarea data-f="alt">${esc(p.alt)}</textarea></label><button class="btn sm" type="button" id="b-alt">Escrever o alternativo a partir do conteúdo</button>${fonteF(p)}${iaF}`;
    liga(el, p, f => { if (!["alt", "natureza", "pagina", "trecho"].includes(f) && !p.els) repinta(); });
    $("#b-alt", el).onclick = () => { p.alt = `Página ${k + 1} de ${d.paginas.length}. ${[p.titulo, p.texto, (p.itens || []).join("; "), p.grafico ? "Gráfico: " + grafTxt(p.grafico).replace(/\n/g, ", ") : ""].filter(Boolean).join(". ").replace(/\s+/g, " ")}`.slice(0, 1100); $("[data-f=alt]", el).value = p.alt; marca(); };
  }

  /* ---------- barra de baixo ---------- */
  $("#m-fmt")?.addEventListener("change", async e => { if (d.paginas.some(p => p.els) && !await confirma("Mudar o formato", "As páginas arrumadas à mão voltam ao desenho automático, porque as posições não servem para o novo tamanho.", "Mudar")) { e.target.value = d.formato; return; } fecha(); d.formato = e.target.value; d.paginas.forEach(p => delete p.els); sel = -1; fecha(); marca(); paginas(); });
  $("#m-tpl")?.addEventListener("change", e => { fecha(); d.tpl = +e.target.value; fecha(); marca(); if (d.paginas.some(p => p.els)) aviso("As páginas arrumadas à mão mantêm as cores delas."); paginas(); });
  $$("#m-tit,#m-pub").forEach(c => c.oninput = () => $("#ed-est").textContent = "Mudanças ainda não salvas.");
  const atual = () => ({ ...M, titulo: $("#m-tit").value.trim() || M.titulo, dados: d });
  async function salva(){
    if (forma === "quiz") d.questoes.forEach(q => { const c = q.alternativas[q.correta]; if (!c?.trim()) q.correta = 0; q.alternativas = q.alternativas.filter((a, j) => { if (a.trim()) return true; if (j < q.correta) q.correta--; return false; }); });
    fecha(); const b = $("#b-salva"); b.disabled = true;
    try { const j = await studio("salvar", { id, versao: M.versao, titulo: $("#m-tit").value, publico: $("#m-pub").value, dados: d }); M = j.material; d = copia(M.dados); d[ks] ??= []; foto = JSON.stringify(d); base = JSON.stringify([$("#m-tit").value, $("#m-pub").value, d]); k = Math.min(k, d[ks].length - 1); $("#ed-v").textContent = M.versao; avisos(); tudo(); $("#ed-est").textContent = "Tudo salvo."; aviso("Salvo."); } catch (e) { aviso(e.message, true); }
    b.disabled = false;
  }
  $("#b-salva").onclick = salva; $("#b-des").onclick = () => volta(feito, refeito); $("#b-ref").onclick = () => volta(refeito, feito); $("#b-volta").onclick = sair;
  V.onkeydown = e => { if (!(e.ctrlKey || e.metaKey)) return; const t = e.key.toLowerCase(); if (t === "s") { e.preventDefault(); if (!trava) salva(); } if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { if (t === "z") { e.preventDefault(); e.shiftKey ? volta(refeito, feito) : volta(feito, refeito); } if (t === "y") { e.preventDefault(); volta(refeito, feito); } } };
  $("#b-ver").onclick = () => ver(atual(), item, tplDe()); $("#b-exp").onclick = () => baixarMaterial(atual(), item, tplDe());
  $("#b-vers").onclick = async () => {
    const { versoes } = await studio("versoes&id=" + id), dl = janela("Versões anteriores", versoes.length ? versoes.map(v => `<div class="pb-arq"><div><b>Versão ${v.versao}</b> · ${dataBR(v.criado_em)} ${v.criado_em.slice(11, 16)}${v.nome ? " · " + esc(v.nome) : ""}<br><span class="pb-nota">${esc(v.titulo)}</span></div>${trava ? "" : `<button class="btn sm" type="button" data-v="${v.id}">Restaurar</button>`}</div>`).join("") : "<p>Ainda não há versões anteriores. Elas aparecem a cada vez que você salva.</p>");
    $$("[data-v]", dl).forEach(b => b.onclick = async () => { try { await studio("restaurar", { id, versao_id: +b.dataset.v }); dl.close(); mudou = () => false; aviso("Versão restaurada."); editor(V, id, C, sair); } catch (e) { aviso(e.message, true); } });
  };
  addEventListener("resize", () => { if ($("#tela")) escala = $("#tela").clientWidth / FORMATOS[d.formato][0]; });
  tudo();
}

/* ---------- visualizar e baixar (usados também na pasta) ---------- */
export async function ver(m, item, tpl){
  const D = m.dados, txt = t => `<p class="pb-texto">${esc(E.troca(t, item))}</p>`;
  const dl = janela(m.titulo, D.paginas ? `<div class="pb-slides">${D.paginas.map((_, n) => `<canvas data-k="${n}" width="300" height="300"></canvas>`).join("")}</div><h3>Como um leitor de tela lê</h3>${D.paginas.map((p, n) => `<p>${n + 1}. ${esc(p.alt || "Sem texto alternativo")}</p>`).join("")}` : D.questoes ? quiz(D, "ver") : D.cartas ? cartas(D.cartas) : D.componentes ? painel(D.componentes) : (D.blocos || []).map(b => `<h3>${esc(b.titulo)}</h3>${txt(b.texto)}`).join(""), { larga: true });
  for (const c of $$("canvas", dl)) await desenhar(c, D, +c.dataset.k, tpl, item, .6);
}
export function baixarMaterial(m, item, tpl){
  const n = E.limpo(m.titulo), ok = ["aprovado", "publicado"].includes(m.status), P = !!m.dados.paginas;
  const dl = janela("Baixar", `${ok ? "" : `<p class="pb-aviso-cx">Este material ainda não foi aprovado. Não divulgue antes da revisão.</p>`}<div class="bts">${(P ? [["png", "Imagens PNG"], ["jpg", "Imagens JPG"], ["pdf", "PDF"], ...(m.dados.paginas.length > 1 && E.temVideo() ? [["webm", "Vídeo sem som (WebM)"]] : []), ["zip", "ZIP completo, com descrições"]] : [["docx", "Word"], ["zip", "ZIP completo"]]).concat([["txt", "Texto"], ["copiar", "Copiar texto"]]).map(([a, t]) => `<button class="btn" type="button" data-b="${a}">${t}</button>`).join("")}</div><p class="pb-nota" role="status" id="bx"></p>${P ? `<p class="pb-nota">O PDF traz o texto das páginas, para buscar e para leitores de tela.</p>` : ""}`), diz = t => { const p = $("#bx", dl); if (p) p.textContent = t; };
  dl.addEventListener("click", async e => {
    const a = e.target.closest("[data-b]")?.dataset.b; if (!a) return; const bs = $$("[data-b]", dl); bs.forEach(b => b.disabled = true);
    try {
      if (a === "png" || a === "jpg") { const l = await E.imagens(m, tpl, item, a === "png" ? "image/png" : "image/jpeg", diz); l.length === 1 ? E.baixar(l[0].blob, l[0].nome) : E.baixar(await E.montarZip(l), `${n}-${a}.zip`); }
      if (a === "pdf") E.baixar(await E.pdf(m, tpl, item, diz), n + ".pdf"); if (a === "webm") E.baixar(await E.video(m, tpl, item, diz), n + ".webm"); if (a === "docx") E.baixar(await E.docx(m, item), n + ".docx");
      if (a === "zip") E.baixar(await E.pacote([m], () => tpl, item, diz), n + ".zip"); if (a === "txt") E.baixar(new Blob(["﻿" + E.emTexto(m, item)], { type: "text/plain" }), n + ".txt"); if (a === "copiar") { await navigator.clipboard.writeText(E.emTexto(m, item)); aviso("Copiado."); }
      diz(a === "copiar" ? "" : "Pronto: confira a pasta de downloads.");
    } catch (x) { aviso(x.message, true); diz(""); }
    bs.forEach(b => b.disabled = false);
  });
}
