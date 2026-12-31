/* Ludo das Ligações Químicas · cartões de RA para imprimir (105 × 148 mm, 300 dpi).
   Frente: a substância em 3D, a fórmula, o marcador de RA e o QR Code da página da molécula.
   Verso: a ficha (geometria, átomo central, ângulos, polaridade) e os QR Codes do leitor de RA e da página com a RV.
   Os quatro grupos mudam de cor e de textura (as mesmas das bases do tabuleiro), para distinguir também em preto e branco.
   Não são as cartas do jogo: essas ficam em Cartas. */
import { $, esc, aviso } from "./util.js";
import { montarZip, baixar } from "../../zip.js?v=1";
import { carregarAruco, desenharMarcador, modelo3D } from "./leitorra.js";
import { catalogo, resumo } from "./moleculas.js";
import { marcadorDe } from "./codigos.js";

const COR = ["#1f7fc4", "#6a3fd1", "#c8243a", "#2a8a2a"], TEX = ["diagonal", "pontos", "xadrez", "horizontal"];
const MM = 300 / 25.4, L = 105, A = 148, F = "Nunito,'Segoe UI',system-ui,sans-serif", TINTA = "#141a33", T2 = "#4a5170";
const base = () => new URL(location.pathname, location.origin).href, codigo = id => "LQ-" + String(marcadorDe(id)).padStart(2, "0");
const img = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function novo(){ const cv = document.createElement("canvas"); cv.width = Math.round(L * MM); cv.height = Math.round(A * MM); const c = cv.getContext("2d"); c.scale(MM, MM); c.fillStyle = "#fff"; c.fillRect(0, 0, L, A); return [cv, c]; }
function cabe(c, t, x, y, larg, tam, peso, min = 2.6){ c.font = `${peso} ${tam}px ${F}`; while (c.measureText(t).width > larg && tam > min) { tam -= 0.2; c.font = `${peso} ${tam}px ${F}`; } c.fillText(t, x, y, larg); }
function quebrar(c, t, larg){ const ps = String(t).split(/\s+/), ls = []; let l = ""; for (const p of ps) { const n = l ? l + " " + p : p; if (c.measureText(n).width > larg && l) { ls.push(l); l = p; } else l = n; } if (l) ls.push(l); return ls; }
function qr(c, lib, texto, x, y, lado){
  const q = lib(0, "M"); q.addData(texto); q.make(); const n = q.getModuleCount(), k = lado / n;
  c.fillStyle = "#fff"; c.fillRect(x - 1.5, y - 1.5, lado + 3, lado + 3); c.fillStyle = "#000";
  for (let r = 0; r < n; r++) for (let j = 0; j < n; j++) if (q.isDark(r, j)) c.fillRect(x + j * k, y + r * k, k + 0.02, k + 0.02);
}
/* faixa do alto, com a textura do grupo */
function faixa(c, g, alt){
  c.save(); c.beginPath(); c.rect(4, 4, L - 8, alt); c.clip(); c.fillStyle = COR[g]; c.fillRect(4, 4, L - 8, alt); c.strokeStyle = c.fillStyle = "rgba(255,255,255,.3)"; c.lineWidth = 0.9;
  const t = TEX[g];
  if (t === "diagonal") for (let x = 40; x < L + alt; x += 4) { c.beginPath(); c.moveTo(x, 4); c.lineTo(x - alt, 4 + alt); c.stroke(); }
  else if (t === "horizontal") for (let y = 6; y < 4 + alt; y += 3) { c.beginPath(); c.moveTo(40, y); c.lineTo(L, y); c.stroke(); }
  else if (t === "pontos") for (let y = 6; y < 4 + alt; y += 4) for (let x = 42 + (y % 8 ? 2 : 0); x < L; x += 4) { c.beginPath(); c.arc(x, y, 0.8, 0, 7); c.fill(); }
  else for (let y = 4; y < 4 + alt; y += 3) for (let x = 40 + (Math.round((y - 4) / 3) % 2) * 3; x < L; x += 6) c.fillRect(x, y, 3, 3);
  const gr = c.createLinearGradient(40, 0, 70, 0); gr.addColorStop(0, COR[g]); gr.addColorStop(1, COR[g] + "00"); c.fillStyle = gr; c.fillRect(4, 4, 70, alt); c.restore();
}
function borda(c, g){ c.strokeStyle = COR[g]; c.lineWidth = 0.7; c.strokeRect(4, 4, L - 8, A - 8); c.strokeStyle = "#9aa4ab"; c.lineWidth = 0.15; c.setLineDash([1.2, 1.2]); c.strokeRect(0.15, 0.15, L - 0.3, A - 0.3); c.setLineDash([]); }

/* foto 3D da substância, num desenhista só (um contexto WebGL para todos os cartões) */
let R3 = null;
async function foto3D(mol){
  const [THREE, { construirGrupo }] = await Promise.all([import("three"), import("../../geometriamolecular/js/visor3d.js")]);
  if (!R3) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 1000;
    const ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); ren.setSize(1000, 1000, false); ren.setClearColor(0, 0); ren.outputColorSpace = THREE.SRGBColorSpace;
    const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 300), grupo = new THREE.Group();
    cena.add(new THREE.HemisphereLight(0xffffff, 0x5a6480, 1.5)); const l = new THREE.DirectionalLight(0xffffff, 1.6); l.position.set(3, 5, 8); cena.add(l); cena.add(grupo);
    R3 = { THREE, ren, cena, cam, grupo };
  }
  const { ren, cena, cam, grupo } = R3; grupo.clear(); const g = modelo3D(THREE, construirGrupo, mol); grupo.add(g);
  grupo.rotation.set(mol.cristal ? 0.5 : 0.28, mol.cristal ? -0.6 : -0.45, 0);
  const r = new THREE.Box3().setFromObject(grupo).getBoundingSphere(new THREE.Sphere()).radius || 2;
  cam.position.set(0, 0, r / Math.sin(cam.fov * Math.PI / 360) * 1.04); cam.lookAt(0, 0, 0); ren.render(cena, cam);
  /* recorta pelo contorno do desenho, para a molécula encher o quadro do cartão */
  const N = 1000, cv = document.createElement("canvas"); cv.width = cv.height = N; const c = cv.getContext("2d", { willReadFrequently: true }); c.drawImage(ren.domElement, 0, 0);
  const d = c.getImageData(0, 0, N, N).data; let x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) if (d[(y * N + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return cv;
  const lado = Math.max(x1 - x0, y1 - y0) * 1.08 + 8, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, out = document.createElement("canvas"); out.width = out.height = N;
  out.getContext("2d").drawImage(cv, cx - lado / 2, cy - lado / 2, lado, lado, 0, 0, N, N); return out;
}

export async function frente(m, g, { logo, lib, op }){
  const [cv, c] = novo(), M = L / 2; faixa(c, g, 17); c.fillStyle = "#fff"; c.textAlign = "left";
  cabe(c, op.ocultar ? "Que substância é esta?" : ["Substância simples", "Substância composta", "Íon", "Sólido iônico"][g], 9, 12.2, 66, 5.2, 800); c.font = `600 2.9px ${F}`; c.fillText("Ludo das Ligações Químicas", 9, 17);
  if (logo) { c.beginPath(); c.arc(L - 13, 12.5, 6.6, 0, 7); c.fillStyle = "#fff"; c.fill(); c.drawImage(logo, L - 18.5, 7, 11, 11); }
  c.textAlign = "center"; c.fillStyle = TINTA;
  if (op.ocultar) { c.strokeStyle = "#8d99a1"; c.lineWidth = 0.3; c.beginPath(); c.moveTo(16, 33); c.lineTo(L - 16, 33); c.stroke(); c.fillStyle = T2; c.font = `600 3.1px ${F}`; c.fillText("Escreva a fórmula, a geometria e a polaridade", M, 38); }
  else { cabe(c, m.formula, M, 31.5, L - 18, 9, 800, 4); c.fillStyle = T2; cabe(c, m.nome[0].toUpperCase() + m.nome.slice(1), M, 37.6, L - 16, 4, 600); }
  try { const f = await foto3D(m); c.drawImage(f, M - 22, 40, 44, 44); } catch (e) { c.fillStyle = T2; c.font = `600 3px ${F}`; c.fillText("(o 3D aparece no leitor)", M, 62); }
  desenharMarcador(c, marcadorDe(m.id), 11, 89, 46);
  qr(c, lib, `${base()}#/moleculas/${m.id}`, 66.5, 89, 27); c.fillStyle = TINTA; c.textAlign = "center"; c.font = `700 3.1px ${F}`; c.fillText("Ver em 3D", 80, 121.5);
  c.font = `500 2.8px ${F}`; c.fillStyle = T2; ["O quadrado ao lado é o", "marcador de RA."].forEach((t, i) => c.fillText(t, 80, 126.5 + i * 3.7));
  c.textAlign = "left"; c.font = `600 2.8px ${F}`; c.fillText(codigo(m.id), 9, 141.3); c.textAlign = "right"; if (op.turma) cabe(c, op.turma, L - 9, 141.3, 66, 3, 700); else c.fillText("GEPTEC, IFAL Campus Batalha", L - 9, 141.3);
  borda(c, g); return cv;
}
export async function verso(m, g, { lib, op }){
  const [cv, c] = novo(); faixa(c, g, 14); c.fillStyle = "#fff"; c.textAlign = "left"; cabe(c, m.nome[0].toUpperCase() + m.nome.slice(1), 9, 11, 70, 5.2, 800, 3); c.font = `600 3.3px ${F}`; c.fillText(m.formula, 9, 15.8);
  const blocos = [...resumo(m), ...(op.pergunta ? [["Para discutir", op.pergunta]] : [])];
  let tam = 3.4, ls;
  for (;; tam -= 0.1) { c.font = `500 ${tam}px ${F}`; ls = blocos.map(b => quebrar(c, b[1], L - 18)); if (tam < 2.4 || ls.reduce((h, l) => h + (l.length + 1) * tam * 1.27 + 1.6, 0) <= 82) break; }
  let y = 24.4; blocos.forEach((b, k) => { c.fillStyle = COR[g]; c.font = `800 ${tam * 0.95}px ${F}`; c.fillText(b[0], 9, y); c.fillStyle = TINTA; c.font = `500 ${tam}px ${F}`; ls[k].forEach(l => { y += tam * 1.27; c.fillText(l, 9, y); }); y += tam * 1.27 + 1.6; });
  c.strokeStyle = "#d3d9dd"; c.lineWidth = 0.3; c.beginPath(); c.moveTo(9, 106); c.lineTo(L - 9, 106); c.stroke();
  [[10, "Aumentada", "Abra o leitor e aponte para o marcador da frente.", "ra"], [56, "Virtual", "Abra a molécula e toque em RV.", "moleculas/" + m.id]].forEach(([x, a, b, u]) => {
    qr(c, lib, `${base()}#/${u}`, x, 110, 20); c.fillStyle = TINTA; c.textAlign = "left"; c.font = `800 3px ${F}`; c.fillText("Realidade", x + 22.5, 112.6); c.fillText(a, x + 22.5, 116.2);
    c.font = `500 2.6px ${F}`; c.fillStyle = T2; quebrar(c, b, 17.5).forEach((l, i) => c.fillText(l, x + 22.5, 120 + i * 3.1));
  });
  c.fillStyle = T2; c.font = `500 2.6px ${F}`; c.fillText(`${codigo(m.id)}. Dados do GeoMol Quest (GEPTEC).`, 9, 141.3); borda(c, g); return cv;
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

export async function montar(el, ctx, par){
  const cat = await catalogo(), { todas, grupos } = cat, ids = grupos.flatMap(g => g[1]), local = ["localhost", "127.0.0.1"].includes(location.hostname);
  const sel = new Set(todas[par[0]] ? [par[0]] : grupos[0][1].concat(["h2o", "nh3", "co2", "ch4", "bf3", "pcl5", "sf6", "nacl"]).filter(k => todas[k]));
  el.innerHTML = `<section class="pagina cr-pag"><h1>Cartões de Realidade Aumentada</h1>
    <p class="lead">Cada substância tem um cartão para imprimir, com a molécula em 3D, um marcador de RA e QR Codes. Aponte o <a href="#/ra">leitor de RA</a> para o marcador e a molécula aparece em pé sobre o cartão. Estes não são as cartas do jogo: essas estão em <a href="#/cartas">Cartas</a>.</p>
    ${local ? `<div class="faixa"><p>Você está na versão de teste. Os QR Codes gerados aqui só abrem neste computador. Imprima para a turma pela versão publicada.</p></div>` : ""}
    <div class="cartao cr-painel"><div class="cr-grupos" role="group" aria-label="Escolher um grupo">${grupos.map(([t, g], i) => `<button type="button" class="bt sec" data-g="${i}" aria-pressed="false">${esc(t)} (${g.length})</button>`).join("")}<button type="button" class="bt sec" data-g="todas">Todas (${ids.length})</button><button type="button" class="bt sec" data-g="nada">Nenhuma</button></div>
      <details><summary>Escolher uma a uma</summary><div class="cr-escolha">${ids.map(k => `<label class="cr-tg"><input type="checkbox" value="${k}"> ${esc(todas[k].formula)}</label>`).join("")}</div></details>
      <div class="cr-ops"><label class="campo">Turma, escola ou professor (frente)<input id="cT" maxlength="50" autocomplete="off"></label><label class="campo">Pergunta para o verso<input id="cP" maxlength="160" autocomplete="off"></label>
        <label class="campo">Cartões por folha A4<select id="cN"><option value="1">1 (grande)</option><option value="4" selected>4</option><option value="9">9 (pequenos)</option></select></label></div>
      <p class="cr-linha"><label><input type="checkbox" id="cV" checked> Imprimir o verso</label> <label><input type="checkbox" id="cO"> Esconder o nome na frente (para atividade)</label></p>
      <p class="cr-linha"><button type="button" class="bt" id="cPdf">⬇ Baixar PDF</button><button type="button" class="bt sec" id="cImp">🖨 Imprimir</button><button type="button" class="bt sec" id="cZip">🗂 Baixar imagens (ZIP)</button><a class="bt sec" href="#/ra">📷 Abrir o leitor de RA</a></p>
      <p class="mini" id="cM" role="status"></p></div><div class="cr-grade" id="cG"></div></section>`;
  const G = $("#cG", el), msg = t => { if (!saiu) $("#cM", el).textContent = t; }, urls = new Set(); let cs = new Map(), rodada = 0, saiu = false, pronto = Promise.resolve();
  const [logo, lib] = await Promise.all([img("icone-192.png"), import("../../geometriamolecular/vendor/qrcode/qrcode.js").then(x => x.default), carregarAruco(), document.fonts.load(`800 40px Nunito`).catch(() => {})]);
  const url = b => { const u = URL.createObjectURL(b); urls.add(u); return u; }, blob = (cv, t) => new Promise(r => cv.toBlob(r, t, 0.92));
  const pinta = () => {
    el.querySelectorAll(".cr-escolha input").forEach(i => { i.checked = sel.has(i.value); });
    el.querySelectorAll("[data-g]").forEach(b => { const i = +b.dataset.g; if (grupos[i]) b.setAttribute("aria-pressed", String(grupos[i][1].every(k => sel.has(k)))); });
    ["#cPdf", "#cImp", "#cZip"].forEach(s => { $(s, el).disabled = !sel.size; });
  };
  async function gerar(tudoNovo){
    const r = ++rodada; pinta(); if (tudoNovo) { cs = new Map(); G.innerHTML = ""; urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); }
    const ms = ids.filter(k => sel.has(k)), k = { logo, lib, op: { turma: $("#cT", el).value.trim(), pergunta: $("#cP", el).value.trim(), ocultar: $("#cO", el).checked } };
    G.querySelectorAll("figure").forEach(f => { if (!sel.has(f.dataset.id)) f.remove(); });
    for (let i = 0; i < ms.length; i++) {
      const id = ms[i], m = todas[id], g = cat.grupoDe(id);
      if (!cs.has(id)) {
        msg(`Desenhando ${i + 1} de ${ms.length}…`);
        const o = { id, m, g, k, f: await blob(await frente(m, g, k), "image/jpeg"), v: await blob(await verso(m, g, k), "image/jpeg") };
        if (r !== rodada || saiu) return; cs.set(id, o);
      }
      if (!G.querySelector(`[data-id="${CSS.escape(id)}"]`)) mostrar(cs.get(id));
    }
    msg(ms.length ? `${ms.length > 1 ? ms.length + " cartões prontos" : "1 cartão pronto"}. Imprima em tamanho real (100%). Para o verso casar com a frente, escolha virar pela borda longa.` : "Escolha pelo menos uma substância.");
  }
  function mostrar(c){
    const fig = document.createElement("figure"); fig.className = "cr-cartao"; fig.dataset.id = c.id; fig.style.setProperty("--c", COR[c.g]);
    fig.innerHTML = `<div class="cr-par"><img src="${url(c.f)}" alt="Frente do cartão de ${esc(c.m.nome)}: a molécula em 3D, o marcador de RA e o QR Code"><img src="${url(c.v)}" alt="Verso do cartão de ${esc(c.m.nome)}, com a ficha"></div>
      <figcaption><b>${esc(c.m.formula)}</b> · ${esc(c.m.nome)} <button type="button" class="bt sec cr-png">⬇ PNG</button></figcaption>`;
    G.insertBefore(fig, [...G.querySelectorAll("figure")].find(x => ids.indexOf(x.dataset.id) > ids.indexOf(c.id)) || null);
    $(".cr-png", fig).onclick = async () => { try { baixar(await blob(await frente(c.m, c.g, c.k), "image/png"), `ludo-cartao-${c.id}-frente.png`); if ($("#cV", el).checked) { const b = await blob(await verso(c.m, c.g, c.k), "image/png"); setTimeout(() => baixar(b, `ludo-cartao-${c.id}-verso.png`), 400); } } catch (e) { aviso("Não foi possível baixar: " + esc(e.message)); } };
  }
  const roda = novo => { pronto = gerar(novo).catch(e => msg("Não foi possível desenhar os cartões: " + e.message)); };
  const lista = () => ids.filter(k => sel.has(k)).map(k => cs.get(k)).filter(Boolean), pdf = async () => { await pronto; return montarPDF(paginar(lista(), +$("#cN", el).value, $("#cV", el).checked)); };
  el.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
    const x = b.dataset.g, g = x === "todas" ? ids : x === "nada" ? [] : grupos[+x][1];
    if (x === "nada") sel.clear(); else if (x !== "todas" && g.every(k => sel.has(k))) g.forEach(k => sel.delete(k)); else g.forEach(k => sel.add(k)); roda();
  });
  el.querySelectorAll(".cr-escolha input").forEach(i => i.onchange = () => { i.checked ? sel.add(i.value) : sel.delete(i.value); roda(); });
  ["#cT", "#cP", "#cO"].forEach(s => { $(s, el).onchange = () => roda(true); });
  const acao = (s, f) => { $(s, el).onclick = async () => { const b = $(s, el), t = b.textContent; b.disabled = true; b.textContent = "Preparando…"; try { await f(); } catch (e) { aviso("Não foi possível: " + esc(e.message)); } b.disabled = !sel.size; b.textContent = t; }; };
  acao("#cPdf", async () => baixar(await pdf(), "cartoes-ra-ludo.pdf"));
  acao("#cImp", async () => {
    const j = window.open("", "_blank"); if (!j) { aviso("O navegador bloqueou a janela de impressão. Baixe o PDF e imprima por ele."); return; }
    j.document.write("<p>Preparando a impressão…</p>"); try { j.location.href = URL.createObjectURL(await pdf()); } catch (e) { j.close(); throw e; }
  });
  acao("#cZip", async () => { await pronto; const v = $("#cV", el).checked; baixar(await montarZip(lista().flatMap(c => [{ nome: `${c.id}-frente.jpg`, blob: c.f }, ...(v ? [{ nome: `${c.id}-verso.jpg`, blob: c.v }] : [])])), "cartoes-ra-ludo.zip"); });
  roda();
  return { desmontar(){ saiu = true; rodada++; urls.forEach(u => URL.revokeObjectURL(u)); } };
}
