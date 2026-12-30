/* =========================================================
   Cartões para imprimir (105 × 148 mm, 300 dpi). Frente: nome, estrutura, marcador de RA e QR da molécula.
   Verso: cadeia, funções, propriedades e aplicações, com QR do leitor de RA e da RV.
   As quatro categorias têm a mesma grade e mudam de cor e de textura, para distinguir também em preto e branco.
   ========================================================= */
import { $, $$, esc, num, toast, msgErro } from "../../../geometriamolecular/js/util.js";
import { montarZip, baixar } from "../../../zip.js?v=1";
import { carregarAruco, desenharMarcador } from "./marcador.js";
import { FUNCOES } from "./funcoes.js";
import { GRUPOS } from "./biblioteca.js";
import { imagem2D, quebrar } from "../../../organica/js/desenho2d.js";
/* cor de cada grupo nos cartões (a mesma das etiquetas da biblioteca) */
const COR_CAT = { alcool: "#1d4ed8", fenol: "#6d28d9", eter: "#0e7490", aldeido: "#a14a00", cetona: "#c2410c", acido: "#b91c1c", ester: "#be185d", enol: "#0f766e", sal: "#4d7c0f", mista: "#6a3d9a", ref: "#3c444b" };

const MM = 300 / 25.4, L = 105, A = 148, F = "'Atkinson Hyperlegible','Segoe UI',system-ui,sans-serif", TINTA = "#1b2126", T2 = "#4a545c";
const base = () => new URL(location.pathname, location.origin).href, codigo = m => `OX-${m.marcador}`;
const img = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function novo(){ const cv = document.createElement("canvas"); cv.width = Math.round(L * MM); cv.height = Math.round(A * MM); const c = cv.getContext("2d"); c.scale(MM, MM); c.fillStyle = "#fff"; c.fillRect(0, 0, L, A); c.textBaseline = "alphabetic"; return [cv, c]; }
/* texto que encolhe até caber na largura */
function cabe(c, t, x, y, larg, tam, peso, min = 2.6){ c.font = `${peso} ${tam}px ${F}`; while (c.measureText(t).width > larg && tam > min) { tam -= 0.2; c.font = `${peso} ${tam}px ${F}`; } c.fillText(t, x, y, larg); }
function qr(c, lib, texto, x, y, lado){
  const q = lib(0, "M"); q.addData(texto); q.make(); const n = q.getModuleCount(), k = lado / n;
  c.fillStyle = "#fff"; c.fillRect(x - 1.5, y - 1.5, lado + 3, lado + 3); c.fillStyle = "#000";
  for (let r = 0; r < n; r++) for (let j = 0; j < n; j++) if (q.isDark(r, j)) c.fillRect(x + j * k, y + r * k, k + 0.02, k + 0.02);
}
/* texturas: anéis (oxigenadas), pirâmides (nitrogenadas), zigue-zague (sulfuradas) e hexágonos (mistas) */
function faixa(c, cat, alt){
  c.save(); c.beginPath(); c.rect(4, 4, L - 8, alt); c.clip(); c.fillStyle = COR_CAT[cat]; c.fillRect(4, 4, L - 8, alt); c.strokeStyle = "rgba(255,255,255,.34)"; c.lineWidth = 0.5;
  for (let j = -1; j < 5; j++) for (let i = 0; i < 12; i++) {
    const x = 54 + i * 8 + (j % 2 ? 4 : 0), y = 6 + j * 7; c.beginPath();
    if (cat === "ox") c.arc(x, y, 2.6, 0, 7);
    else if (cat === "n") { c.moveTo(x, y - 2.8); c.lineTo(x + 3, y + 2.4); c.lineTo(x - 3, y + 2.4); c.closePath(); }
    else if (cat === "s") { c.moveTo(x - 4, y); c.lineTo(x, y - 3.5); c.lineTo(x + 4, y); }
    else { for (let k = 0; k < 6; k++) c.lineTo(x + 3 * Math.sin(k * Math.PI / 3), y + 3 * Math.cos(k * Math.PI / 3)); c.closePath(); }
    c.stroke();
  }
  const g = c.createLinearGradient(46, 0, 72, 0); g.addColorStop(0, COR_CAT[cat]); g.addColorStop(1, COR_CAT[cat] + "00"); c.fillStyle = g; c.fillRect(4, 4, 68, alt); c.restore();
}
function borda(c, cat){ c.strokeStyle = COR_CAT[cat]; c.lineWidth = 0.7; c.strokeRect(4, 4, L - 8, A - 8); c.strokeStyle = "#9aa4ab"; c.lineWidth = 0.15; c.setLineDash([1.2, 1.2]); c.strokeRect(0.15, 0.15, L - 0.3, A - 0.3); c.setLineDash([]); }

export async function frente(m, { logo, lib, op }){
  const [cv, c] = novo(), M = L / 2; faixa(c, m.grupo, 17); c.fillStyle = "#fff"; c.textAlign = "left";
  cabe(c, op.ocultar ? "Qual é a função?" : GRUPOS[m.grupo].nome, 9, 12.2, 66, 5.2, 700); c.font = `500 2.9px ${F}`; c.fillText("OxiCartas", 9, 17);
  if (logo) { c.beginPath(); c.arc(L - 13, 12.5, 6.6, 0, 7); c.fillStyle = "#fff"; c.fill(); c.save(); c.beginPath(); c.arc(L - 13, 12.5, 5.9, 0, 7); c.clip(); c.drawImage(logo, L - 18.9, 6.6, 11.8, 11.8); c.restore(); }
  c.textAlign = "center"; c.fillStyle = TINTA;
  if (op.ocultar) { c.strokeStyle = "#8d99a1"; c.lineWidth = 0.3; c.beginPath(); c.moveTo(16, 33); c.lineTo(L - 16, 33); c.stroke(); c.fillStyle = T2; c.font = `500 3.1px ${F}`; c.fillText("Escreva o nome e a função desta molécula", M, 38); }
  else { cabe(c, m.nome, M, 31.5, L - 18, 8, 700, 4); c.fillStyle = T2; cabe(c, "IUPAC: " + m.iupac, M, 37.6, L - 16, 3.8, 500); }
  const d = await imagem2D(m.d2, {}), cx = L - 18, cy = 33, e = Math.min(cx / d.w, cy / d.h, 0.24); c.drawImage(d.img, M - d.w * e / 2, 41 + (cy - d.h * e) / 2, d.w * e, d.h * e);
  c.fillStyle = TINTA; cabe(c, m.formula, M, 82, 80, 6.4, 650);
  desenharMarcador(c, m.marcador, 11, 89, 46);
  qr(c, lib, `${base()}#/molecula/${m.id}`, 66.5, 89, 27); c.fillStyle = TINTA; c.textAlign = "center"; c.font = `650 3.1px ${F}`; c.fillText("Ver esta molécula", 80, 121.5);
  c.font = `500 2.8px ${F}`; c.fillStyle = T2; ["O quadrado ao lado é o", "marcador de RA."].forEach((t, i) => c.fillText(t, 80, 126.5 + i * 3.7));
  c.textAlign = "left"; c.font = `500 2.8px ${F}`; c.fillText(codigo(m), 9, 141.3); c.textAlign = "right"; if (op.turma) cabe(c, op.turma, L - 9, 141.3, 66, 3, 600); else c.fillText("GEPTEC, IFAL Campus Batalha", L - 9, 141.3);
  borda(c, m.grupo); return cv;
}
export async function verso(m, { lib, op, aplicacoes }){
  const [cv, c] = novo(); faixa(c, m.grupo, 14); c.fillStyle = "#fff"; c.textAlign = "left"; cabe(c, m.nome, 9, 11, 60, 5.2, 700, 3); c.font = `500 3.3px ${F}`; c.fillText(m.formula, 9, 15.8);
  const t = v => v === null ? "não informada" : v === "dec" ? "decompõe antes" : num(v, 0).replace("-", "−") + "\u00a0°C";
  const blocos = [["Nome sistemático (IUPAC)", m.iupac], [m.funcoes.length > 1 ? "Funções" : "Função", m.funcoes.map(f => FUNCOES[f].nome).join(", ")], ["Cadeia", m.cadeia.join(", ")],
    ["Propriedades", `Massa molar: ${m.massa.toFixed(2).replace(".", ",")}\u00a0g/mol. Fusão: ${t(m.pf)}. Ebulição: ${t(m.pe)}. Em água: ${m.agua}.`],
    ["Onde aparece", m.usos], ["Saiba mais", m.obs], ["Para discutir", op.pergunta], ["Aplicações", m.apl.map(a => aplicacoes[a]).join(", ")]].filter(b => b[1]);
  let tam = 3.3, ls; // a letra diminui até caber tudo: nenhum aviso de segurança fica de fora
  for (;; tam -= 0.1) { c.font = `500 ${tam}px ${F}`; ls = blocos.map(b => quebrar(c, b[1], L - 18)); if (tam < 2.4 || ls.reduce((h, l) => h + (l.length + 1) * tam * 1.27 + 1.6, 0) <= 82) break; }
  let y = 24.4; blocos.forEach((b, k) => { c.fillStyle = COR_CAT[m.grupo]; c.font = `700 ${tam * 0.95}px ${F}`; c.fillText(b[0], 9, y); c.fillStyle = TINTA; c.font = `500 ${tam}px ${F}`; ls[k].forEach(l => { y += tam * 1.27; c.fillText(l, 9, y); }); y += tam * 1.27 + 1.6; });
  c.canvas.dataset.tam = tam.toFixed(1);
  c.strokeStyle = "#d3d9dd"; c.lineWidth = 0.3; c.beginPath(); c.moveTo(9, 106); c.lineTo(L - 9, 106); c.stroke();
  [[10, "Aumentada", "Abra o leitor e aponte para o marcador da frente.", "ra/ler"], [56, "Virtual", "Abra com os óculos de celular ou só na tela.", "rv/" + m.id]].forEach(([x, a, b, u]) => {
    qr(c, lib, `${base()}#/${u}`, x, 110, 20); c.fillStyle = TINTA; c.textAlign = "left"; c.font = `700 3px ${F}`; c.fillText("Realidade", x + 22.5, 112.6); c.fillText(a, x + 22.5, 116.2);
    c.font = `500 2.6px ${F}`; c.fillStyle = T2; quebrar(c, b, 17.5).forEach((l, i) => c.fillText(l, x + 22.5, 120 + i * 3.1));
  });
  c.fillStyle = T2; c.font = `500 2.6px ${F}`; c.fillText(`${codigo(m)}. Valores de referência arredondados.`, 9, 141.3); borda(c, m.grupo); return cv;
}

/* PDF A4 com as imagens em JPEG. paginas = [[{jpg,x,y,w,h}]], em milímetros a partir do alto. */
export async function montarPDF(paginas){
  const enc = new TextEncoder(), partes = [], pos = []; let n = 0;
  const add = x => { const b = typeof x === "string" ? enc.encode(x) : x; partes.push(b); n += b.length; }, obj = (i, ...x) => { pos[i] = n; add(`${i} 0 obj\n`); x.forEach(add); add("\nendobj\n"); }, pt = v => (v * 72 / 25.4).toFixed(3);
  const unicas = [...new Set(paginas.flat().map(i => i.jpg))], im = new Map(unicas.map((b, i) => [b, 3 + i])), p0 = 3 + unicas.length;
  add("%PDF-1.4\n%"); add(new Uint8Array([226, 227, 207, 211, 10]));
  obj(1, "<</Type/Catalog/Pages 2 0 R>>"); obj(2, `<</Type/Pages/Count ${paginas.length}/Kids[${paginas.map((_, i) => `${p0 + 2 * i} 0 R`).join(" ")}]>>`);
  for (const b of unicas) { const d = new Uint8Array(await b.arrayBuffer()); obj(im.get(b), `<</Type/XObject/Subtype/Image/Width ${Math.round(L * MM)}/Height ${Math.round(A * MM)}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${d.length}>>\nstream\n`, d, "\nendstream"); }
  paginas.forEach((p, i) => {
    const s = p.map(k => `q ${pt(k.w)} 0 0 ${pt(k.h)} ${pt(k.x)} ${pt(297 - k.y - k.h)} cm /I${im.get(k.jpg)} Do Q`).join("\n"), res = [...new Set(p.map(k => im.get(k.jpg)))].map(k => `/I${k} ${k} 0 R`).join("");
    obj(p0 + 2 * i, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pt(210)} ${pt(297)}]/Resources<</XObject<<${res}>>>>/Contents ${p0 + 2 * i + 1} 0 R>>`); obj(p0 + 2 * i + 1, `<</Length ${s.length}>>\nstream\n${s}\nendstream`);
  });
  const xref = n, tot = p0 + 2 * paginas.length; add(`xref\n0 ${tot}\n0000000000 65535 f \n`); for (let i = 1; i < tot; i++) add(String(pos[i]).padStart(10, "0") + " 00000 n \n");
  add(`trailer\n<</Size ${tot}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`); return new Blob(partes, { type: "application/pdf" });
}
/* distribui os cartões nas folhas; o verso vem espelhado para casar na impressão frente e verso */
export function paginar(cs, porFolha, comVerso){
  const col = { 1: 1, 4: 2, 9: 3 }[porFolha], w = Math.min(210 / col, 297 / col * L / A), h = w * A / L, x0 = (210 - col * w) / 2, y0 = (297 - col * h) / 2, out = [];
  for (let i = 0; i < cs.length; i += porFolha) {
    const g = cs.slice(i, i + porFolha);
    for (const lado of comVerso ? ["f", "v"] : ["f"]) out.push(g.map((c, k) => { const q = k % col; return { jpg: c[lado], x: x0 + (lado === "v" ? col - 1 - q : q) * w, y: y0 + Math.floor(k / col) * h, w, h }; }));
  }
  return out;
}

export async function montar(el, ctx, [id]){
  const D = ctx.D, uma = D.porId.get(id), cat0 = GRUPOS[id] ? id : "alcool", sel = new Set(uma ? [id] : D.moleculas.filter(m => id === "baralho" ? m.carta : m.grupo === cat0).map(m => m.id)), local = ["localhost", "127.0.0.1"].includes(location.hostname);
  el.innerHTML = `<div class="cab"><h1>Cartões de RA</h1><p>Não são as cartas do jogo: essas estão em <a href="index.html#/cartas">Baralho</a>. Aqui, cada molécula tem um cartão com marcador de Realidade Aumentada, QR Code e verso com a ficha. Escolha os cartões, personalize e imprima.</p></div>
  ${local ? `<div class="estado aviso">Você está na versão de teste. Os QR Codes gerados aqui só abrem neste computador. Imprima para a turma depois da publicação.</div>` : ""}
  <section class="painel"><div class="cats" role="group" aria-label="Escolher coleção" style="margin:0">${Object.entries(GRUPOS).map(([k, c]) => `<button type="button" class="fn cat-${c.cor}" data-c="${k}" aria-pressed="false">${c.nome} (${D.moleculas.filter(m => m.grupo === k).length})</button>`).join("")}<button type="button" class="btn peq" data-c="baralho">As 35 do baralho</button><button type="button" class="btn peq" data-c="todas">Todas</button><button type="button" class="btn peq" data-c="nada">Nenhuma</button></div>
    <details><summary>Escolher uma a uma</summary><div class="escolha">${D.moleculas.map(m => `<label class="tg"><input type="checkbox" value="${m.id}">${esc(m.nome)}</label>`).join("")}</div></details>
    <div class="ops-cartao"><label class="campo">Turma, escola ou professor (frente)<input id="cT" maxlength="50" autocomplete="off"></label><label class="campo">Pergunta para o verso<input id="cP" maxlength="160" autocomplete="off"></label><label class="campo">Cartões por folha A4<select id="cN"><option value="1">1 (grande)</option><option value="4" selected>4 (10,5 × 14,8 cm)</option><option value="9">9 (7 × 9,9 cm)</option></select></label></div>
    <div class="linha"><label class="tg"><input type="checkbox" id="cV" checked>Imprimir o verso</label><label class="tg"><input type="checkbox" id="cO">Esconder nome e função na frente</label></div>
    <p class="linha" style="margin:12px 0 0"><button type="button" class="btn pri" id="cPdf">Baixar PDF</button><button type="button" class="btn" id="cImp">Imprimir</button><button type="button" class="btn" id="cZip">Baixar imagens (ZIP)</button><a class="btn" href="#/ra/ler">Abrir o leitor de RA</a></p>
    <p class="dica" id="cM" role="status" style="margin:10px 0 0"></p></section><div class="cartoes" id="cG"></div>`;
  const G = $("#cG"), msg = t => { if (!saiu) $("#cM").textContent = t; }, urls = new Set(); let cs = new Map(), rodada = 0, saiu = false, pronto = Promise.resolve();
  const [logo, lib] = await Promise.all([img("geptec-circulo.png"), import("../../../geometriamolecular/vendor/qrcode/qrcode.js").then(x => x.default), carregarAruco(), document.fonts.load(`700 40px ${F}`), document.fonts.load(`500 40px ${F}`)]);
  const url = b => { const u = URL.createObjectURL(b); urls.add(u); return u; }, blob = (cv, t) => new Promise(r => cv.toBlob(r, t, 0.92));
  const pinta = () => {
    $$(".escolha input", el).forEach(i => { i.checked = sel.has(i.value); });
    $$("[data-c]", el).forEach(b => { if (GRUPOS[b.dataset.c]) b.setAttribute("aria-pressed", String(D.moleculas.filter(m => m.grupo === b.dataset.c).every(m => sel.has(m.id)))); });
    $$("#cPdf,#cImp,#cZip", el).forEach(b => { b.disabled = !sel.size; });
  };
  async function gerar(tudoNovo){
    const r = ++rodada; pinta(); if (tudoNovo) { cs = new Map(); G.innerHTML = ""; urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); }
    const ms = D.moleculas.filter(m => sel.has(m.id)), k = { logo, lib, aplicacoes: D.aplicacoes, op: { turma: $("#cT").value.trim(), pergunta: $("#cP").value.trim(), ocultar: $("#cO").checked } };
    $$("figure", G).forEach(f => { if (!sel.has(f.dataset.id)) f.remove(); });
    for (let i = 0; i < ms.length; i++) {
      const m = ms[i];
      if (!cs.has(m.id)) {
        msg(`Desenhando ${i + 1} de ${ms.length}…`); const o = { m, k, f: await blob(await frente(m, k), "image/jpeg"), v: await blob(await verso(m, k), "image/jpeg") };
        if (r !== rodada || saiu) return; cs.set(m.id, o);
      }
      if (!G.querySelector(`[data-id="${m.id}"]`)) mostrar(cs.get(m.id));
    }
    msg(ms.length ? `${ms.length > 1 ? ms.length + " cartões prontos" : "1 cartão pronto"}. Imprima em tamanho real (100%). Para o verso casar com a frente, escolha virar pela borda longa.` : "Escolha pelo menos uma molécula.");
  }
  function mostrar(c){
    const m = c.m, fig = document.createElement("figure"); fig.className = "cartao cat-" + GRUPOS[m.grupo].cor; fig.dataset.id = m.id;
    fig.innerHTML = `<div class="par"><img src="${url(c.f)}" alt="Frente do cartão de ${esc(m.nome)}, com estrutura, marcador de RA e QR Code"><img src="${url(c.v)}" alt="Verso do cartão de ${esc(m.nome)}, com a ficha da molécula"></div><figcaption>${esc(m.nome)}<span class="linha"><button type="button" class="btn peq" data-png>PNG</button><button type="button" class="btn peq" data-env>Compartilhar</button></span></figcaption>`;
    G.insertBefore(fig, $$("figure", G).find(x => D.porId.get(x.dataset.id).marcador > m.marcador) || null);
    $("[data-png]", fig).onclick = async () => { try { baixar(await blob(await frente(m, c.k), "image/png"), `oxicartas-${m.id}-frente.png`); if ($("#cV").checked) { const b = await blob(await verso(m, c.k), "image/png"); setTimeout(() => baixar(b, `oxicartas-${m.id}-verso.png`), 400); } } catch (e) { msgErro(e); } };
    $("[data-env]", fig).onclick = async () => {
      const link = `${base()}#/molecula/${m.id}`;
      try { if (navigator.share) await navigator.share({ title: m.nome, text: `${m.nome} em 3D, RA e RV`, url: link }); else { await navigator.clipboard.writeText(link); toast("Link da molécula copiado.", "ok"); } } catch (e) { if (e.name !== "AbortError") toast("Copie o link: " + esc(link), "info", 8000); }
    };
  }
  const roda = novo => { pronto = gerar(novo).catch(msgErro); }, lista = () => D.moleculas.filter(m => sel.has(m.id)).map(m => cs.get(m.id)).filter(Boolean), pdf = async () => { await pronto; return montarPDF(paginar(lista(), +$("#cN").value, $("#cV").checked)); };
  $$("[data-c]", el).forEach(b => b.onclick = () => {
    const k = b.dataset.c, g = D.moleculas.filter(m => k === "todas" || (k === "baralho" ? m.carta : m.grupo === k)).map(m => m.id);
    if (k === "nada") sel.clear(); else if (k === "baralho") { sel.clear(); g.forEach(i => sel.add(i)); } else if (k !== "todas" && g.every(i => sel.has(i))) g.forEach(i => sel.delete(i)); else g.forEach(i => sel.add(i)); roda();
  });
  $$(".escolha input", el).forEach(i => i.onchange = () => { i.checked ? sel.add(i.value) : sel.delete(i.value); roda(); });
  ["#cT", "#cP", "#cO"].forEach(s => { $(s).onchange = () => roda(true); });
  const acao = (s, f) => { $(s).onclick = async () => { const b = $(s), t = b.textContent; b.disabled = true; b.textContent = "Preparando…"; try { await f(); } catch (e) { msgErro(e); } b.disabled = !sel.size; b.textContent = t; }; };
  acao("#cPdf", async () => baixar(await pdf(), "cartoes-oxicartas.pdf"));
  acao("#cImp", async () => {
    const j = window.open("", "_blank"); if (!j) return toast("O navegador bloqueou a janela de impressão. Baixe o PDF e imprima por ele.", "erro");
    j.document.write("<p>Preparando a impressão…</p>"); try { j.location.href = URL.createObjectURL(await pdf()); } catch (e) { j.close(); throw e; }
  });
  acao("#cZip", async () => { await pronto; const v = $("#cV").checked; baixar(await montarZip(lista().flatMap(c => [{ nome: `${c.m.id}-frente.jpg`, blob: c.f }, ...(v ? [{ nome: `${c.m.id}-verso.jpg`, blob: c.v }] : [])])), "cartoes-oxicartas.zip"); });
  roda();
  return { desmontar(){ saiu = true; rodada++; urls.forEach(u => URL.revokeObjectURL(u)); } };
}
