/* Ludo das Ligações Químicas · Material de Apoio Educacional (a parte teórica, para o professor).
   Todos leem e baixam em Word (.docx) e em PDF (pela janela de impressão, com o texto selecionável).
   Só o administrador edita: a versão editada fica no servidor (api/material-apoio.php) e vale para todos;
   sem ela (ou sem internet e sem cópia guardada), vale o texto original de js/conteudo/material.js. */
import { $, esc, toast, msgErro, confirmar } from "./comum.js";
import { MATERIAL, FIGURAS, CENAS_MAT, QUADROS } from "./conteudo/material.js";
import { figura } from "./figuras.js";
import { CARTAS, TEMAS } from "./cartas.js";
import { baixar } from "../../zip.js?v=1";

const PROJ = "ludo_ligacoes", API = new URL(`../api/material-apoio.php?p=${PROJ}`, location.href), CACHE = "ludolq_mat_cache", RASC = "ludolq_mat_rascunho";
const ehAdmin = () => !!(window.GEPTEC_AUTH && window.GEPTEC_AUTH.usuario && window.GEPTEC_AUTH.usuario.admin);
const copia = x => JSON.parse(JSON.stringify(x));
const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const gravar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const dataBR = s => { const d = s ? new Date(String(s).replace(" ", "T")) : null; return d && !isNaN(d) ? d.toLocaleDateString("pt-BR") : ""; };
const hoje = () => new Date().toLocaleDateString("pt-BR");

/* **negrito** e _itálico_ (depois de escapar) */
export const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^\w])_(.+?)_(?=[^\w]|$)/g, "$1<i>$2</i>").replace(/\n/g, "<br>");

/* o quadro "No jogo": contado nas cartas de verdade, para não ficar desatualizado */
export function noJogo(b){
  const C = CARTAS.filter(c => b.temas.includes(c.tema)), por = k => C.filter(c => c.cat === k).length;
  const nomes = b.temas.map(t => TEMAS[t] || t).join(", ");
  const ex = C.find(c => c.cat === 1) || C[0];
  return { n: C.length, nomes, cat: [por(1), por(2), por(3)], ex: ex ? ex.p : "", x: b.x || "" };
}
export function jogoTexto(b){
  const j = noJogo(b);
  const cab = j.n ? `${j.n} ${j.n === 1 ? "carta" : "cartas"} do baralho sobre ${j.nomes}: ${j.cat[0]} da Categoria I, ${j.cat[1]} da II e ${j.cat[2]} da III.` : `Nenhuma carta do baralho trata só de ${j.nomes}.`;
  return [cab, j.ex && `Exemplo de pergunta: “${j.ex}”`, j.x].filter(Boolean).join("\n");
}

/* ---------- leitura ---------- */
function blocoHTML(b, i, imgs){
  const L = b.leg ? `<figcaption>${md(b.leg)}</figcaption>` : "";
  switch (b.t) {
    case "h2": return `<h2 id="mt-${esc(b.id)}" tabindex="-1">${md(b.x)}</h2>`;
    case "h3": return `<h3>${md(b.x)}</h3>`;
    case "p": return `<p>${md(b.x)}</p>`;
    case "lista": return `<ul class="mt-lista">${b.x.map(x => `<li>${md(x)}</li>`).join("")}</ul>`;
    case "formula": return `<figure class="mt-f"><div class="mt-fx">${md(b.x)}</div>${L}</figure>`;
    case "quadro": return `<aside class="mt-q mt-q-${esc(b.k)}"><b class="mt-qt">${esc(QUADROS[b.k] || "Nota")}</b><p>${md(b.x)}</p></aside>`;
    case "jogo": { const j = noJogo(b); return `<aside class="mt-q mt-q-jogo"><b class="mt-qt">🎲 No jogo</b><p>${md(jogoTexto(b)).replace(/<br>/, "</p><p>")}</p>${imgs ? "" : `<p class="mt-qlink"><a href="#/cartas">Ver as cartas</a></p>`}</aside>`; }
    case "tabela": return `<figure class="mt-t"><div class="gx-rola"><table class="tabela"><thead><tr>${b.cab.map(c => `<th scope="col">${md(c)}</th>`).join("")}</tr></thead><tbody>${b.lin.map(l => `<tr>${l.map(c => `<td>${md(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${L}</figure>`;
    case "figura": return imgs ? (imgs["fig:" + b.id] ? `<figure class="mt-fig"><img src="${imgs["fig:" + b.id].url}" alt="${esc(FIGURAS[b.id] || "Figura")}">${L}</figure>` : "")
      : `<figure class="mt-fig">${figura(b.id) || `<p class="mini">Figura “${esc(b.id)}” não encontrada.</p>`}${L}</figure>`;
    case "cena": return imgs ? (imgs["cena:" + b.id] ? `<figure class="mt-fig"><img src="${imgs["cena:" + b.id].url}" alt="${esc(CENAS_MAT[b.id] || "Modelo 3D")}">${L}</figure>` : `<p class="mt-sem3d">[Modelo 3D: ${esc(CENAS_MAT[b.id] || b.id)}. Disponível na plataforma, com RA e RV.]</p>`)
      : `<figure class="mt-cena"><div class="mt-cena-vaga" data-c="${esc(b.id)}"><button type="button" class="bt sec" data-abrir="${i}">🧊 Abrir o modelo 3D: ${esc(CENAS_MAT[b.id] || b.id)}</button><small>Gira com o dedo ou o mouse e abre em RA e RV.</small></div>${L}</figure>`;
  }
  return "";
}
const sumario = blocos => { const s = blocos.filter(b => b.t === "h2"); return s.length > 2 ? `<nav class="mt-sum cartao" aria-label="Sumário do material"><h2>Sumário</h2><ul>${s.map(b => `<li><a href="#/material" data-ir="${esc(b.id)}">${md(b.x)}</a></li>`).join("")}</ul></nav>` : ""; };

/* ---------- imagens para o Word e o PDF ---------- */
const PROPS = ["fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-linecap", "opacity", "fill-opacity", "font-size", "font-weight", "font-family", "font-style", "color", "marker-end", "marker-start"];
async function comTemaClaro(f){
  const h = document.documentElement, antes = h.dataset.tema; h.dataset.tema = "claro";
  try { return await f(); } finally { h.dataset.tema = antes; }
}
const paraPNG = (cv, jpg = false) => new Promise((ok, no) => cv.toBlob(async b => b ? ok({ png: new Uint8Array(await b.arrayBuffer()), ext: jpg ? "jpg" : "png", url: URL.createObjectURL(b), w: cv.width / 2, h: cv.height / 2 }) : no(new Error("sem imagem")), jpg ? "image/jpeg" : "image/png", 0.86));
async function figuraPNG(id){
  const vaga = document.createElement("div"); vaga.className = "mt-oculta"; vaga.innerHTML = figura(id); document.body.appendChild(vaga);
  try {
    const svg = vaga.querySelector("svg"); if (!svg) return null;
    const clone = svg.cloneNode(true), a = [svg, ...svg.querySelectorAll("*")], b = [clone, ...clone.querySelectorAll("*")];
    a.forEach((el, k) => { const cs = getComputedStyle(el); b[k].setAttribute("style", PROPS.map(p => `${p}:${cs.getPropertyValue(p)}`).join(";")); });
    const vb = svg.viewBox.baseVal, W = 1200, H = Math.round(W * (vb && vb.height ? vb.height / vb.width : 0.4));
    clone.setAttribute("width", W); clone.setAttribute("height", H); clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
    const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; }); URL.revokeObjectURL(url);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
    return await paraPNG(cv);
  } catch (e) { return null; } finally { vaga.remove(); }
}
async function cenaPNG(id){
  const M = await import("./cenas3d2.js"), P = await import("./palco3d.js");
  if (!M.CENAS[id]) return null;
  const vaga = document.createElement("div"); vaga.className = "mt-foto3d"; document.body.appendChild(vaga);
  let cena;
  try {
    cena = P.montarCena(vaga, M.CENAS[id]());
    const t0 = Date.now(); let cv;
    while (!(cv = vaga.querySelector(".c3d-tela canvas")) && Date.now() - t0 < 8000) await new Promise(r => setTimeout(r, 150));
    if (!cv) return null;
    await new Promise(r => setTimeout(r, 2600));         // o modelo termina de carregar e a câmera chega à posição
    const W = 1200, H = Math.round(W * cv.height / cv.width) || 675, out = document.createElement("canvas"); out.width = W; out.height = H;
    const g = out.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#1b2346"); gr.addColorStop(1, "#0d1226");
    g.fillStyle = gr; g.fillRect(0, 0, W, H); g.drawImage(cv, 0, 0, W, H);
    return await paraPNG(out, true);
  } catch (e) { return null; } finally { try { cena && cena.destruir(); } catch (e) {} vaga.remove(); }
}
async function prepararImagens(blocos, com3D, diz){
  const pedidos = [...new Set(blocos.filter(b => b.t === "figura" || (com3D && b.t === "cena")).map(b => (b.t === "figura" ? "fig:" : "cena:") + b.id))], imgs = {};
  await comTemaClaro(async () => {
    for (const [k, chave] of pedidos.entries()) {
      diz(`Preparando as imagens (${k + 1} de ${pedidos.length})…`);
      const [tipo, id] = chave.split(":"), r = tipo === "fig" ? await figuraPNG(id) : await cenaPNG(id);
      if (r) imgs[chave] = { ...r, alt: tipo === "fig" ? FIGURAS[id] || "Figura" : CENAS_MAT[id] || "Modelo 3D" };
    }
  });
  return imgs;
}

/* ---------- edição (só administrador) ---------- */
const TIPOS = { h2: "Seção", h3: "Subtítulo", p: "Parágrafo", lista: "Lista", formula: "Fórmula", quadro: "Quadro", tabela: "Tabela", figura: "Figura", cena: "Modelo 3D", jogo: "No jogo (cartas)" };
const NOVO = { h2: () => ({ t: "h2", id: "s" + Date.now().toString(36), x: "Nova seção" }), h3: () => ({ t: "h3", x: "Novo subtítulo" }), p: () => ({ t: "p", x: "" }), lista: () => ({ t: "lista", x: [""] }),
  formula: () => ({ t: "formula", x: "", leg: "" }), quadro: () => ({ t: "quadro", k: "conceito", x: "" }), tabela: () => ({ t: "tabela", cab: ["Coluna 1", "Coluna 2"], lin: [["", ""]], leg: "" }),
  figura: () => ({ t: "figura", id: Object.keys(FIGURAS)[0], leg: "" }), cena: () => ({ t: "cena", id: Object.keys(CENAS_MAT)[0], leg: "" }), jogo: () => ({ t: "jogo", temas: ["covalente"], x: "" }) };
const SIMBOLOS = ([..."₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹"].join(" ") + " ⁺ ⁻ → ⇌ ⇄ ↑ ↓ – = ≡ · × ÷ − ± ≈ ≠ ≤ ≥ ° δ ᵟ⁺ ᵟ⁻ Δ χ μ π σ λ Å").split(" ");
const campo = (i, f, v, rot, linhas = 2) => `<label class="mt-campo"><span>${rot}</span><textarea data-i="${i}" data-f="${f}" rows="${linhas}">${esc(v ?? "")}</textarea></label>`;
const sel = (i, f, v, opcoes, rot) => `<label class="mt-campo"><span>${rot}</span><select data-i="${i}" data-f="${f}">${Object.entries(opcoes).map(([k, n]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
function editorBloco(b, i, n){
  let c = "";
  switch (b.t) {
    case "h2": c = campo(i, "x", b.x, "Título da seção", 1); break;
    case "h3": c = campo(i, "x", b.x, "Subtítulo", 1); break;
    case "p": c = campo(i, "x", b.x, "Texto (**negrito**, _itálico_)", 4); break;
    case "lista": c = campo(i, "lista", b.x.join("\n"), "Um item por linha", Math.min(8, b.x.length + 1)); break;
    case "formula": c = campo(i, "x", b.x, "Fórmula ou equação", 1) + campo(i, "leg", b.leg, "Legenda (opcional)", 1); break;
    case "quadro": c = sel(i, "k", b.k, QUADROS, "Tipo de quadro") + campo(i, "x", b.x, "Texto do quadro", 3); break;
    case "tabela": c = campo(i, "tabela", [b.cab, ...b.lin].map(l => l.join(" | ")).join("\n"), "1ª linha: cabeçalho. Separe as colunas com | e as linhas com Enter", Math.min(10, b.lin.length + 2)) + campo(i, "leg", b.leg, "Legenda (opcional)", 1); break;
    case "figura": c = sel(i, "id", b.id, FIGURAS, "Figura") + campo(i, "leg", b.leg, "Legenda", 1); break;
    case "cena": c = sel(i, "id", b.id, CENAS_MAT, "Modelo 3D (abre em RA e RV)") + campo(i, "leg", b.leg, "Legenda", 1); break;
    case "jogo": c = `<fieldset class="mt-campo"><legend>Temas das cartas (a contagem é automática)</legend><div class="mt-temas">${Object.entries(TEMAS).map(([k, nome]) => `<label class="ck"><input type="checkbox" data-i="${i}" data-f="tema" value="${k}"${b.temas.includes(k) ? " checked" : ""}> ${esc(nome)}</label>`).join("")}</div></fieldset>` + campo(i, "x", b.x, "Sugestão para o professor", 3); break;
  }
  return `<div class="mt-ed" data-b="${i}"><div class="mt-ed-bar"><b>${TIPOS[b.t]}</b><span>` +
    `<button type="button" class="bt sec mini" data-op="sobe" data-i="${i}" ${i ? "" : "disabled"} aria-label="Subir o bloco">↑</button>` +
    `<button type="button" class="bt sec mini" data-op="desce" data-i="${i}" ${i < n - 1 ? "" : "disabled"} aria-label="Descer o bloco">↓</button>` +
    `<button type="button" class="bt sec mini" data-op="tira" data-i="${i}" aria-label="Apagar o bloco">✕</button></span></div>${c}` +
    `<div class="mt-ins"><label>Inserir abaixo <select data-ins="${i}"><option value="">escolha…</option>${Object.entries(TIPOS).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label></div></div>`;
}

export async function montar(el){
  let doc = MATERIAL.blocos, info = "Texto original do jogo", editando = null, cena = null, vivo = true, timer = 0;
  const salvo = ler(CACHE); if (salvo && Array.isArray(salvo.blocos)) { doc = salvo.blocos; info = salvo.quando ? `Versão editada em ${salvo.quando}` : info; }
  try {
    const r = await fetch(API, { headers: { Accept: "application/json" }, credentials: "same-origin" }), j = await r.json();
    if (r.ok && String(j.success) === "true") {
      const bl = j.dados && Array.isArray(j.dados.blocos) ? j.dados.blocos : null;
      if (bl) { doc = bl; info = `Versão editada em ${dataBR(j.atualizado_em) || "data não informada"}`; gravar(CACHE, { blocos: bl, quando: dataBR(j.atualizado_em) }); }
      else { doc = MATERIAL.blocos; info = "Texto original do jogo"; gravar(CACHE, null); }
    }
  } catch (e) { /* sem internet: fica a cópia guardada ou o original */ }
  if (!vivo) return;

  const fecharCena = () => { if (cena) { try { cena.destruir(); } catch (e) {} cena = null; } el.querySelectorAll(".mt-cena-vaga.aberta").forEach(v => { v.classList.remove("aberta"); v.innerHTML = v.dataset.html; }); };
  function ler3D(){
    el.querySelectorAll(".mt-cena-vaga").forEach(v => v.dataset.html = v.innerHTML);
  }
  function pintar(){
    fecharCena();
    const adm = ehAdmin();
    el.innerHTML = `<section class="mt">
      <header class="mt-cab"><p class="sobre">Para o professor</p><h1>Material de Apoio Educacional</h1>
        <p class="lead">${esc(MATERIAL.sub)}: os conceitos, as fórmulas e os símbolos, as figuras e os modelos 3D, os limites do conteúdo e o diálogo com o jogo.</p>
        <p class="mini mt-info">${esc(info)}.</p>
        <div class="mt-acoes"><button type="button" class="bt" data-c="word">📄 Baixar em Word</button><button type="button" class="bt" data-c="pdf">🖨️ Baixar em PDF</button>
          <label class="ck mt-com3d"><input type="checkbox" id="mtCom3d" checked> Incluir as imagens dos modelos 3D</label>
          ${adm ? `<button type="button" class="bt sec" data-c="editar">✏️ Editar o material</button>` : ""}</div>
        <p class="mini mt-status" id="mtStatus" role="status" aria-live="polite"></p></header>
      ${editando ? editorHTML() : sumario(doc) + `<article class="mt-corpo">${doc.map((b, i) => blocoHTML(b, i)).join("")}</article>`}
    </section>`;
    ler3D();
  }
  const diz = t => { const s = $("#mtStatus", el); if (s) s.textContent = t; };
  function editorHTML(){
    return `<div class="mt-edbar" role="toolbar" aria-label="Edição do material"><b>Editando (só o administrador vê)</b>
      <button type="button" class="bt" data-c="salvar">💾 Salvar para todos</button><button type="button" class="bt sec" data-c="cancelar">Cancelar</button>
      <button type="button" class="bt sec" data-c="restaurar">↺ Voltar ao texto original</button>
      <details class="mt-simb"><summary>Símbolos</summary><div>${SIMBOLOS.map(s => `<button type="button" class="bt sec mini" data-s="${esc(s)}">${esc(s)}</button>`).join("")}</div><p class="mini">Clique num campo de texto e depois no símbolo.</p></details></div>
      <p class="mini">As mudanças ficam como rascunho neste aparelho até você salvar. Figuras e modelos 3D vêm da plataforma; o quadro “No jogo” conta as cartas sozinho.</p>
      <div class="mt-eds">${editando.map((b, i) => editorBloco(b, i, editando.length)).join("")}</div>
      <div class="mt-ins"><label>Inserir no fim <select data-ins="${editando.length - 1}"><option value="">escolha…</option>${Object.entries(TIPOS).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label></div>`;
  }
  let foco = null;
  el.addEventListener("focusin", e => { if (e.target.matches("textarea")) foco = e.target; });
  el.addEventListener("input", e => {
    const t = e.target; if (!editando || t.dataset.i == null) return;
    const b = editando[+t.dataset.i], f = t.dataset.f;
    if (f === "lista") b.x = t.value.split("\n").map(s => s.trim()).filter(Boolean);
    else if (f === "tabela") { const l = t.value.split("\n").map(s => s.split("|").map(c => c.trim())).filter(l => l.some(Boolean)); b.cab = l[0] || []; b.lin = l.slice(1); }
    else if (f === "tema") b.temas = [...el.querySelectorAll(`input[data-i="${t.dataset.i}"][data-f=tema]:checked`)].map(x => x.value);
    else b[f] = t.value;
    clearTimeout(timer); timer = setTimeout(() => gravar(RASC, editando), 600);
  });
  el.addEventListener("change", e => {
    const t = e.target;
    if (t.matches("select[data-f]")) { editando[+t.dataset.i][t.dataset.f] = t.value; gravar(RASC, editando); return; }
    if (t.matches("[data-ins]") && t.value) { const i = +t.dataset.ins; editando.splice(i + 1, 0, NOVO[t.value]()); gravar(RASC, editando); const y = scrollY; pintar(); scrollTo(0, y); el.querySelector(`[data-b="${i + 1}"] textarea, [data-b="${i + 1}"] select`)?.focus(); }
  });
  el.addEventListener("click", async e => {
    const b = e.target.closest("button, a[data-ir]"); if (!b) return;
    if (b.dataset.ir) { e.preventDefault(); const h = el.querySelector(`#mt-${CSS.escape(b.dataset.ir)}`); if (h) { h.scrollIntoView({ behavior: "smooth", block: "start" }); h.focus({ preventScroll: true }); } return; }
    if (b.dataset.s) { if (foco && el.contains(foco)) { const a = foco.selectionStart, z = foco.selectionEnd; foco.setRangeText(b.dataset.s, a, z, "end"); foco.dispatchEvent(new Event("input", { bubbles: true })); foco.focus(); } else toast("Clique primeiro no campo de texto."); return; }
    if (b.dataset.abrir != null) {
      fecharCena(); const vaga = b.closest(".mt-cena-vaga"), id = vaga.dataset.c;
      vaga.classList.add("aberta"); vaga.innerHTML = `<p class="mini">Carregando o 3D…</p>`;
      try { const M = await import("./cenas3d2.js"), P = await import("./palco3d.js"); if (!vivo) return; cena = P.montarCena(vaga, M.CENAS[id]()); }
      catch (err) { vaga.innerHTML = `<p class="mini">Não foi possível abrir o 3D neste aparelho.</p>`; }
      return;
    }
    if (b.dataset.op) {
      const i = +b.dataset.i, y = scrollY;
      if (b.dataset.op === "tira") { if (!await confirmar("Apagar o bloco?", `<p>O bloco “${esc(TIPOS[editando[i].t])}” sai do material. Até você salvar, dá para cancelar.</p>`, "Apagar")) return; editando.splice(i, 1); }
      else { const j = b.dataset.op === "sobe" ? i - 1 : i + 1; [editando[i], editando[j]] = [editando[j], editando[i]]; }
      gravar(RASC, editando); pintar(); scrollTo(0, y); return;
    }
    const c = b.dataset.c; if (!c) return;
    if (c === "editar") {
      const r = ler(RASC);
      editando = r && Array.isArray(r) && JSON.stringify(r) !== JSON.stringify(doc) && await confirmar("Continuar o rascunho?", "<p>Há mudanças não salvas feitas neste aparelho. Quer continuar de onde parou?</p>", "Continuar o rascunho") ? r : copia(doc);
      pintar(); return;
    }
    if (c === "cancelar") { if (!await confirmar("Sair da edição?", "<p>As mudanças não salvas ficam guardadas como rascunho neste aparelho.</p>", "Sair")) return; editando = null; pintar(); return; }
    if (c === "salvar" || c === "restaurar") {
      if (c === "restaurar" && !await confirmar("Voltar ao texto original?", "<p>A versão editada sai do servidor e todos passam a ver o texto original do jogo.</p>", "Voltar ao original")) return;
      b.disabled = true; diz("Salvando…");
      try {
        const r = await fetch(API, { method: "POST", credentials: "same-origin", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(c === "salvar" ? { blocos: editando } : { restaurar: true }) });
        const j = await r.json().catch(() => ({}));
        if (r.status === 401) window.GEPTEC_AUTH?.mostrarLogin?.();
        if (!r.ok || String(j.success) !== "true") throw new Error(j.message || `O servidor respondeu com o erro ${r.status}.`);
        if (c === "salvar") { doc = j.dados.blocos; info = `Versão editada em ${hoje()}`; gravar(CACHE, { blocos: doc, quando: hoje() }); }
        else { doc = MATERIAL.blocos; info = "Texto original do jogo"; gravar(CACHE, null); }
        gravar(RASC, null); editando = null; pintar(); toast(c === "salvar" ? "Material salvo. Todos já veem a nova versão." : "Pronto: voltou o texto original.", "ok");
      } catch (err) { b.disabled = false; diz(""); msgErro(err); }
      return;
    }
    if (c === "word" || c === "pdf") {
      const bls = editando || doc, com3D = !!$("#mtCom3d", el)?.checked;
      el.querySelectorAll("[data-c=word],[data-c=pdf]").forEach(x => x.disabled = true); fecharCena();
      try {
        const imgs = await prepararImagens(bls, com3D, diz), titulo = MATERIAL.titulo, rod = `${info}. Gerado na plataforma em ${hoje()}. GEPTEC, IFAL Campus Batalha.`;
        if (c === "word") {
          diz("Montando o arquivo Word…");
          const { gerarDocx } = await import("./material-docx.js");
          const blob = await gerarDocx({ titulo, sub: MATERIAL.sub, info, blocos: bls }, { imagens: imgs, quadros: QUADROS, jogoTexto, rodape: rod });
          baixar(blob, "material-de-apoio-ludo-das-ligacoes.docx"); diz("Arquivo Word pronto.");
        } else imprimir(bls, imgs, titulo, rod);
      } catch (err) { msgErro(err); diz(""); }
      finally { el.querySelectorAll("[data-c=word],[data-c=pdf]").forEach(x => x.disabled = false); }
    }
  });
  function imprimir(bls, imgs, titulo, rod){
    document.querySelector(".mt-imp")?.remove();
    const imp = document.createElement("div"); imp.className = "mt-imp";
    imp.innerHTML = `<h1>${esc(titulo)}</h1><p class="mt-imp-sub">${esc(MATERIAL.sub)}</p><p class="mt-imp-info">${esc(info)}</p>` +
      `<ul class="mt-imp-sum">${bls.filter(b => b.t === "h2").map(b => `<li>${md(b.x)}</li>`).join("")}</ul>` + bls.map((b, i) => blocoHTML(b, i, imgs)).join("") + `<p class="mt-imp-info">${esc(rod)}</p>`;
    document.body.appendChild(imp); document.body.classList.add("mt-imprimindo");
    const fim = () => { document.body.classList.remove("mt-imprimindo"); imp.remove(); Object.values(imgs).forEach(x => URL.revokeObjectURL(x.url)); removeEventListener("afterprint", fim); };
    addEventListener("afterprint", fim);
    diz("Na janela que abrir, escolha “Salvar como PDF”.");
    setTimeout(() => print(), 300);
  }
  const mudouLogin = () => { if (vivo && !editando) pintar(); };
  document.addEventListener("geptec:login", mudouLogin);
  pintar();
  return { desmontar(){ vivo = false; fecharCena(); document.removeEventListener("geptec:login", mudouLogin); } };
}
