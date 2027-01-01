/* =========================================================
   GEPTEC Estúdio 3D · montagem de cenas (só administrador)
   Estado em S (serve de formato salvo); cada mudança passa por mudou(), que redesenha, guarda o rascunho
   no aparelho e alimenta o desfazer. O servidor só recebe dados em "Salvar" ou ao enviar foto/modelo.
   ========================================================= */
import * as THREE from "three";
import { TransformControls } from "../../vidrariasequipamentos/lib/three/addons/controls/TransformControls.js";
import { paraExportar } from "../../vidrariasequipamentos/js/base3d.js?v=20261231a";
import { qrSvg } from "../../vidrariasequipamentos/js/marcador.js?v=20261231a";
import { criarObjeto, posicionar, lerMolecula, lerGlb, buscarCena, montarCena, molecula, substancia } from "./cena.js?v=20261231b";
import { Palco, AMBIENTE, PISOS, baixar, carimbo } from "./palco.js?v=20261231a";
import { PROJETOS, SUBSTANCIAS, FORMAS, MATERIAIS, COM_LIQUIDO, SO_COR, COM_VISOR } from "./dados.js?v=6";

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = o => JSON.parse(JSON.stringify(o)), sem = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const API = new URL("../../api/estudio3d.php", import.meta.url).href, FOTO = new URL("../../api/geptec-foto.php", import.meta.url).href;
const PAR = new URLSearchParams(location.search), RASC = "geptec_est3d_rascunho";
const ACERVO = () => window.LABQUIM_ACERVO || [], CATS = () => window.LABQUIM_CATS || {};
let tAviso = 0;
function avisar(t, erro = false){ const a = $("#aviso"); a.textContent = t; a.className = "es-aviso on" + (erro ? " erro" : ""); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("on"), erro ? 7000 : 3600); }
async function api(corpo, url = API){
  const r = await fetch(url, corpo ? { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) } : { credentials: "same-origin" });
  const j = await r.json().catch(() => null); if (!j) throw new Error(`O servidor não respondeu como esperado (código ${r.status}).`);
  if (String(j.success) !== "true") throw new Error(j.message || "Não foi possível concluir."); return j;
}
/* roda uma ação com o botão travado e mostra o erro na tela */
async function com(b, fn){ if (b) b.disabled = true; try { return await fn(); } catch (e) { console.warn(e); avisar(e.message || "Não foi possível concluir.", true); } finally { if (b) b.disabled = false; } }

const vazia = () => ({ id: null, nome: "", descricao: "", projetos: PROJETOS.some(p => p[0] === PAR.get("p")) ? [PAR.get("p")] : [], material: PAR.get("material") || "", foto_em: "", publicado: false, capa: "", capaDe: "", cena: { v: 1, objetos: [], ...clone(AMBIENTE) } });
let S = vazia(), sel = null, salvo = "", palco, tc, aba = "add", tipo = "peca", arquivos = [], cenas = [], ia = false, hist = [], pos = -1;
const nos = new Map();   // k → { g, sig }
const obj = k => S.cena.objetos.find(o => o.k === k), chave = () => "o" + Math.random().toString(36).slice(2, 9);
const r3 = v => +(+v).toFixed(4);

/* ---------- cena ↔ estado ---------- */
const soltar = g => g.traverse(x => { x.geometry?.dispose(); [].concat(x.material || []).forEach(m => m.map?.dispose()); });   // libera a memória de vídeo
const sigDe = o => { const { p, r, e, k, nome, oculto, ...resto } = o; return JSON.stringify(resto); };
function sincronizar(){
  for (const [k, n] of nos) if (!obj(k)) { if (tc.object === n.g) tc.detach(); palco.conteudo.remove(n.g); soltar(n.g); nos.delete(k); }
  S.cena.objetos.forEach(o => {
    const sig = sigDe(o); let n = nos.get(o.k);
    if (!n || n.sig !== sig) {
      const g = criarObjeto(o); g.userData.k = o.k;
      if (n) { if (tc.object === n.g) tc.attach(g); palco.conteudo.remove(n.g); soltar(n.g); }
      n = { g, sig }; nos.set(o.k, n); palco.conteudo.add(g);
      if (g.userData.pronto) g.userData.pronto.then(() => { if (nos.get(o.k)?.g === g) { palco.ambientar(S.cena); if (aba === "obj" && sel === o.k) medidas(); } });
    }
    posicionar(n.g, o);
  });
  palco.conteudo.updateMatrixWorld(true); palco.ambientar(S.cena); $("#vazio").hidden = S.cena.objetos.length > 0;
  selecionar(obj(sel) ? sel : null, false);
}
function selecionar(k, painel = true){
  const mudouSel = sel !== k; sel = k; const n = k && nos.get(k);
  if (n && n.g.visible) { if (tc.object !== n.g) tc.attach(n.g); } else tc.detach();
  if (painel && mudouSel) { if (k && aba !== "add") aba = "obj"; desenharPainel(); }
}
const foto = () => JSON.stringify(S);
/* registra a mudança: redesenha, guarda no aparelho e no desfazer */
function mudou({ painel = true, refazer = true, hist: h = true } = {}){
  if (refazer) sincronizar();
  if (h) { const f = foto(); if (f !== hist[pos]) { hist = hist.slice(Math.max(0, pos - 60), pos + 1); hist.push(f); pos = hist.length - 1; } }
  try { localStorage.setItem(RASC, foto()); } catch (e) {}
  estado(); if (painel) desenharPainel();
}
function estado(){
  const s = foto() === salvo, o = S.cena.objetos.length; $("#estado").textContent = !o ? "" : s ? (S.publicado ? "Salva e publicada" : "Salva como rascunho") : "Mudanças não salvas";
  $("#bDesf").disabled = pos < 1; $("#bRef").disabled = pos >= hist.length - 1; if (document.activeElement !== $("#nome")) $("#nome").value = S.nome;
}
function voltar(d){ if (!hist[pos + d]) return; pos += d; S = JSON.parse(hist[pos]); sincronizar(); estado(); desenharPainel(); try { localStorage.setItem(RASC, foto()); } catch (e) {} }
function abrir(novo, ehSalvo){ S = novo; S.cena.objetos.forEach(o => { o.k ||= chave(); }); sel = null; hist = [foto()]; pos = 0; salvo = ehSalvo ? foto() : ""; sincronizar(); palco.porCamera(S.cena.camera); if (!S.cena.objetos.length) aba = "add"; estado(); desenharPainel(); }

/* ---------- adicionar, duplicar, excluir ---------- */
function adicionar(o, nome){
  const vazio = !S.cena.objetos.length, g = criarObjeto(o), t = g.userData.tamanho, b = palco.caixa(), novo = { k: chave(), nome: nome.slice(0, 90), p: [0, 0, 0], r: [0, 0, 0], e: [1, 1, 1], ...clone(o) };
  if (!vazio) novo.p = [r3(b.max.x + t.x / 2 + Math.max(0.015, t.x * 0.12)), 0, 0];
  S.cena.objetos.push(novo); if (!S.nome) S.nome = nome.slice(0, 120);
  sel = novo.k; mudou(); vazio ? palco.enquadrar() : palco.enquadrar(anguloAtual());
  avisar(`${nome} entrou na cena.`);
}
function anguloAtual(){ const d = palco.camera.position.clone().sub(palco.controles.target); return Math.atan2(d.x, d.z); }
function duplicar(){ const o = obj(sel); if (!o) return; const t = new THREE.Box3().setFromObject(nos.get(sel).g).getSize(new THREE.Vector3()), n = clone(o); n.k = chave(); n.p[0] = r3(n.p[0] + t.x + 0.012); S.cena.objetos.push(n); sel = n.k; mudou(); }
function excluir(){ if (!obj(sel)) return; S.cena.objetos = S.cena.objetos.filter(o => o.k !== sel); sel = null; mudou(); }
function apoiar(k = sel){ const o = obj(k), n = nos.get(k); if (!o) return; n.g.updateMatrixWorld(true); o.p[1] = r3(o.p[1] - new THREE.Box3().setFromObject(n.g, true).min.y); mudou(); }
function lerNo(k){ const o = obj(k), g = nos.get(k).g, G = 180 / Math.PI; o.p = g.position.toArray().map(r3); o.r = [g.rotation.x, g.rotation.y, g.rotation.z].map(x => +(x * G).toFixed(1)); o.e = g.scale.toArray().map(r3); }

/* ---------- palco: escolher, arrastar sobre a bancada, setas ---------- */
function iniciarPalco(){
  palco = new Palco($("#tela")); const dom = palco.renderer.domElement;
  tc = new TransformControls(palco.camera, dom); tc.setSize(0.85); const ajuda = tc.getHelper(); palco.cena.add(ajuda); palco.soTela.push(ajuda);
  tc.addEventListener("dragging-changed", e => { palco.controles.enabled = !e.value; if (!e.value && sel) { lerNo(sel); mudou({ refazer: false }); palco.ambientar(S.cena); } });
  tc.addEventListener("objectChange", () => {
    if (tc.mode === "scale" && sel) { const g = tc.object, e = obj(sel).e, a = g.scale.toArray(), i = [0, 1, 2].reduce((m, q) => Math.abs(a[q] - e[q]) > Math.abs(a[m] - e[m]) ? q : m, 0), k = Math.min(40, Math.max(0.02, a[i] / e[i])); g.scale.set(e[0] * k, e[1] * k, e[2] * k); }   // sempre na proporção
    if (aba === "obj") { const g = tc.object; numeros(g); }
  });
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), plano = new THREE.Plane(), hit = new THREE.Vector3(); let ini = null, arr = null;
  const mirar = e => { const r = dom.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(pt, palco.camera); };
  const tocado = e => { mirar(e); const h = ray.intersectObjects(palco.conteudo.children.filter(o => o.visible), true)[0]; let o = h && h.object; while (o && !o.userData.k) o = o.parent; return o ? { k: o.userData.k, ponto: h.point } : null; };
  const area = $("#tela");
  area.addEventListener("pointerdown", e => {
    if (palco.gravando || tc.dragging || !e.isPrimary || e.button) { ini = null; return; }
    const t = tocado(e); ini = { x: e.clientX, y: e.clientY, k: t?.k || null };
    if (t && t.k === sel) { palco.controles.enabled = false; plano.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), t.ponto); const g = nos.get(sel).g; arr = { g, dx: g.position.x - t.ponto.x, dz: g.position.z - t.ponto.z, mov: false }; }
  });
  area.addEventListener("pointermove", e => {
    if (!arr || tc.dragging) return; if (!arr.mov && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) < 6) return; arr.mov = true; mirar(e);
    if (ray.ray.intersectPlane(plano, hit) && hit.distanceTo(palco.controles.target) < 12) { arr.g.position.x = hit.x + arr.dx; arr.g.position.z = hit.z + arr.dz; if (aba === "obj") numeros(arr.g); }
  });
  const solta = e => {
    const a = arr, i = ini; arr = ini = null; if (!tc.dragging) palco.controles.enabled = true;
    if (a?.mov) { lerNo(sel); mudou({ refazer: false }); palco.ambientar(S.cena); return; }
    if (e.type === "pointerup" && i && Math.hypot(e.clientX - i.x, e.clientY - i.y) < 6 && i.k !== sel) selecionar(i.k);
  };
  area.addEventListener("pointerup", solta); area.addEventListener("pointercancel", solta);
}
$$("[data-f]").forEach(b => b.onclick = () => modo(b.dataset.f));
function modo(m){ tc.setMode(m); $$("[data-f]").forEach(x => x.setAttribute("aria-pressed", x.dataset.f === m)); }
document.addEventListener("keydown", e => {
  if (!palco || $("#app").hidden || $("#dlg").open || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const c = e.ctrlKey || e.metaKey, t = e.key.toLowerCase(), o = obj(sel);
  if (c && t === "z") { e.preventDefault(); voltar(e.shiftKey ? 1 : -1); } else if (c && t === "y") { e.preventDefault(); voltar(1); } else if (c && t === "d") { e.preventDefault(); duplicar(); } else if (c) return;
  else if (t === "delete" || t === "backspace") excluir(); else if (t === "escape") selecionar(null); else if (t === "m") modo("translate"); else if (t === "g") modo("rotate"); else if (t === "t") modo("scale");
  else if (o && t.startsWith("arrow") && !e.target.closest("[role=tablist]")) { e.preventDefault(); const d = e.shiftKey ? 0.05 : 0.01; if (t === "arrowleft") o.p[0] -= d; if (t === "arrowright") o.p[0] += d; if (t === "arrowup") o.p[2] -= d; if (t === "arrowdown") o.p[2] += d; o.p = o.p.map(r3); mudou(); }
});

/* ---------- biblioteca ---------- */
const TIPOS = [["peca", "Laboratório"], ["mol", "Moléculas"], ["subst", "Substâncias"], ["img", "Imagens"], ["glb", "Modelos 3D"], ["nucleo", "Núcleos"], ["forma", "Formas e texto"]];
$("#tipos").innerHTML = TIPOS.map(([k, t]) => `<button type="button" role="tab" data-t="${k}">${t}</button>`).join("");
$$("#tipos button").forEach(b => b.onclick = () => { tipo = b.dataset.t; $("#busca").value = ""; biblioteca(); $("#lista").scrollTop = 0; });
$("#busca").oninput = () => biblioteca();
let MOLS = null, NUCS = null;
const ESTILOS_NUC = [["bolas", "Esferas"], ["blocos", "Esquemático (prótons e nêutrons separados)"]];
const ESTILOS = [["bolas", "Bolas e varetas"], ["cheio", "Espaço cheio"], ["varetas", "Só varetas"]];
/* miniaturas feitas na hora, uma de cada vez, só do que aparece na lista */
const mini = { mapa: new Map(), fila: [], p: null, vez: null };
function miniatura(img, k, fazer){
  if (mini.mapa.has(k)) { img.src = mini.mapa.get(k); return; }
  mini.io ||= new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { mini.io.unobserve(e.target); mini.fila.push(e.target); correrFila(); } }), { root: $("#lista"), rootMargin: "120px" });
  img._mini = { k, fazer }; mini.io.observe(img);
}
function correrFila(){
  if (mini.vez || !mini.fila.length) return;
  mini.vez = setTimeout(async () => {
    const img = mini.fila.shift(), { k, fazer } = img._mini;
    if (img.isConnected) try {
      if (!mini.p) { const d = document.createElement("div"); d.style.cssText = "position:fixed;left:-400px;top:0;width:150px;height:150px"; d.setAttribute("aria-hidden", "true"); document.body.appendChild(d); mini.p = new Palco(d); mini.p.renderer.setAnimationLoop(null); }
      const g = criarObjeto(fazer()); if (g.userData.pronto) await g.userData.pronto; mini.p.conteudo.children.forEach(soltar); mini.p.conteudo.clear(); mini.p.conteudo.add(g); mini.p.ambientar({ fundo: { tipo: "cor", cor: "#f2f5f8" }, piso: "nenhum", luz: {} }); mini.p.enquadrar(); mini.p.renderer.render(mini.p.cena, mini.p.camera);
      const u = mini.p.renderer.domElement.toDataURL("image/webp", 0.85); mini.mapa.set(k, u); img.src = u;
    } catch (e) { console.warn(e); }
    mini.vez = null; correrFila();
  }, 8);
}
const BRANCO = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
function grade(itens, el){   // itens: { k, nome, o }
  const d = document.createElement("div"); d.className = "gr";
  itens.forEach(i => { const b = document.createElement("button"); b.type = "button"; b.className = "it"; b.innerHTML = `<img alt="" src="${BRANCO}"><span>${esc(i.rot || i.nome)}</span>`; b.title = "Adicionar " + i.nome; b.onclick = () => com(b, async () => adicionar(i.o, i.nome)); miniatura($("img", b), i.k, () => i.o); d.appendChild(b); });
  el.appendChild(d);
}
const titulo = (el, t) => el.insertAdjacentHTML("beforeend", `<h3>${esc(t)}</h3>`);
async function biblioteca(){
  $$("#tipos button").forEach(b => b.setAttribute("aria-selected", b.dataset.t === tipo));
  const L = $("#lista"), q = sem($("#busca").value.trim()), bate = t => !q || sem(t).includes(q); $(".es-busca").hidden = ["img", "forma"].includes(tipo); L.innerHTML = "";
  let achou = 0; const por = (t, l) => { if (l.length) { achou += l.length; titulo(L, t); grade(l, L); } };
  if (tipo === "peca") Object.keys(CATS()).forEach(c => por(c, ACERVO().filter(m => !m.criado && m.categoria === c && bate(m.nome)).map(m => ({ k: "p" + m.id, nome: m.nome, o: { t: "peca", id: m.id, op: {} } }))));
  if (tipo === "subst") [...new Set(SUBSTANCIAS.map(s => s.grupo))].forEach(g => por(g, SUBSTANCIAS.filter(s => s.grupo === g && bate(s.nome)).map(s => ({ k: "s" + s.nome, nome: s.nome, o: s.o }))));
  if (tipo === "mol") {
    if (!MOLS) MOLS = fetch(new URL("../../geometriamolecular/dados/moleculas.json", import.meta.url)).then(r => r.json()).then(j => j.moleculas.map(m => ({ k: "m" + m.id, nome: m.nome, rot: `${m.nome} ${m.formula}`, o: { t: "mol", estilo: "bolas", atomos: m.atomos.map(a => [a.el, ...a.pos]), lig: m.ligacoes.map(l => [l.a, l.b, l.ordem]) } }))).catch(() => { MOLS = null; return []; });
    const l = await MOLS; if (tipo !== "mol" || q !== sem($("#busca").value.trim())) return; L.innerHTML = "";
    const b = document.createElement("div"); b.className = "bl"; b.style.cssText = "border:0;margin:0;padding:.2rem 0";
    b.innerHTML = `<label class="cp"><span>Buscar no PubChem</span><input id="pcN" placeholder="caffeine, aspirin, glucose" autocomplete="off"></label><button type="button" class="bt cheio" id="pcB">Trazer a molécula</button><p class="nota">Use o nome em inglês ou a fórmula. Só o nome é enviado ao PubChem (NIH).</p><details><summary class="nota">Colar arquivo SDF, MOL ou XYZ</summary><label class="cp"><span>Conteúdo do arquivo</span><textarea id="mlT" spellcheck="false"></textarea></label><label class="cp"><span>Nome</span><input id="mlN"></label><button type="button" class="bt cheio" id="mlB">Adicionar</button></details>`;
    L.appendChild(b); por("Moléculas do GeoMol Quest", l.filter(m => bate(m.rot)));
    $("#pcB").onclick = e => com(e.currentTarget, pubchem); $("#pcN").onkeydown = e => { if (e.key === "Enter") $("#pcB").click(); };
    $("#mlB").onclick = e => com(e.currentTarget, async () => adicionar({ t: "mol", estilo: "bolas", ...lerMolecula($("#mlT").value) }, $("#mlN").value.trim() || "Molécula"));
  }
  if (tipo === "nucleo") {
    /* a base do RadioLab 3D (IAEA LiveChart), agrupada por série */
    if (!NUCS) NUCS = fetch(new URL("../../particulasradioativas/dados/nuclideos.json", import.meta.url)).then(r => r.json()).then(j => {
      const por = new Map(j.nuclideos.map(n => [n.id, n])), usados = new Set(), it = n => ({ k: "n" + n.id, nome: n.nome, rot: `${n.nome} (Z ${n.Z}, N ${n.N})`, o: { t: "nucleo", A: n.A, Z: n.Z, simbolo: n.simbolo, estilo: "bolas", rotulo: true } });
      const grupos = j.series.map(s => [s.nome, s.membros.map(id => por.get(id)).filter(n => n && !usados.has(n.id) && usados.add(n.id)).map(it)]);
      grupos.push(["Outros exemplos do RadioLab", j.nuclideos.filter(n => !usados.has(n.id)).map(it)]); return grupos;
    });
    const gs = await NUCS; if (tipo !== "nucleo" || q !== sem($("#busca").value.trim())) return; L.innerHTML = "";
    L.insertAdjacentHTML("beforeend", `<p class="nota">Modelo didático do RadioLab 3D: cada próton (vermelho) e nêutron (azul) é uma esfera de 1 cm, fora de escala. Dados do IAEA LiveChart of Nuclides.</p>`);
    gs.forEach(([t, l]) => por(t, l.filter(i => bate(i.rot))));
  }
  if (tipo === "forma") {
    titulo(L, "Texto"); L.insertAdjacentHTML("beforeend", `<label class="cp"><span>O que escrever</span><textarea id="txT" maxlength="300">H₂O</textarea></label><button type="button" class="bt cheio" id="txB">Adicionar texto</button>`);
    $("#txB").onclick = () => { const t = $("#txT").value.trim(); if (!t) return avisar("Escreva o texto primeiro.", true); adicionar({ t: "texto", txt: t, cor: "#14213d", fundo: "#ffffff" }, t.split("\n")[0].slice(0, 40)); };
    por("Formas", FORMAS.map(([f, n]) => ({ k: "f" + f, nome: n, o: { t: "forma", forma: f, cor: "#2f7fd6", mat: "plastico" } })));
  }
  if (tipo === "img") bibImagens(L);
  if (tipo === "glb") bibModelos(L, bate);
  if (!achou && q && ["peca", "subst", "mol", "nucleo"].includes(tipo)) L.insertAdjacentHTML("beforeend", `<p class="nota">Nada encontrado com “${esc($("#busca").value)}”.${tipo === "mol" ? " Tente o PubChem, acima." : ""}</p>`);
}
async function pubchem(){
  const n = $("#pcN").value.trim(); if (!n) throw new Error("Escreva o nome da molécula."); const base = "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/";
  const pegar = u => fetch(u).then(r => r.ok ? r.text() : null).catch(() => { throw new Error("Sem acesso ao PubChem agora. Tente de novo."); });
  let t = await pegar(`${base}name/${encodeURIComponent(n)}/SDF?record_type=3d`), plana = false;
  if (!t && /^([A-Z][a-z]?\d*)+$/.test(n)) { const ids = await pegar(`${base}fastformula/${encodeURIComponent(n)}/cids/TXT?MaxRecords=1`); if (ids) t = await pegar(`${base}cid/${ids.trim().split(/\s/)[0]}/SDF?record_type=3d`); }
  if (!t) { t = await pegar(`${base}name/${encodeURIComponent(n)}/SDF`); plana = !!t; }
  if (!t) throw new Error(`O PubChem não encontrou “${n}”. Tente o nome em inglês.`);
  adicionar({ t: "mol", estilo: "bolas", ...lerMolecula(t) }, n.charAt(0).toUpperCase() + n.slice(1)); if (plana) avisar("O PubChem só tem esta molécula em desenho plano (2D).");
}

/* ---------- imagens e modelos ---------- */
async function reduzir(arq, max, alfa = true, qual = 0.88){
  const img = await createImageBitmap(arq).catch(() => { throw new Error("Não consegui abrir a imagem. Use JPG, PNG ou WebP."); }), k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  const g = c.getContext("2d"); if (!alfa) { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); } g.drawImage(img, 0, 0, c.width, c.height); let u = c.toDataURL(alfa ? "image/webp" : "image/jpeg", qual);
  if (alfa && !u.startsWith("data:image/webp")) u = c.toDataURL(arq.type === "image/png" ? "image/png" : "image/jpeg", qual); return u;
}
async function enviarFoto(dataUri){ if (dataUri.length > 900000) throw new Error("A imagem ficou grande demais. Use uma menor."); const j = await api({ imagem: dataUri }, FOTO); return j; }
const MODOS_IMG = [["quadro", "Quadro com moldura"], ["recorte", "Objeto recortado, com espessura"], ["revolucao", "Objeto redondo (gira o contorno)"], ["caixa", "Caixa ou embalagem"], ["plana", "Só a imagem"]];
function bibImagens(L){
  L.innerHTML = `<h3>Imagem do seu aparelho</h3><label class="cp"><span>Como ela aparece em 3D</span><select id="imM">${MODOS_IMG.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></label><p class="nota" id="imD"></p>
    <label class="cp"><span>Altura real (cm)</span><input type="number" id="imH" value="20" min="1" max="300"></label><label class="cp"><span>Arquivo (JPG, PNG ou WebP)</span><input type="file" id="imA" accept="image/*"></label><button type="button" class="bt pri cheio" id="imB">Adicionar imagem</button>
    <p class="nota">Use imagens suas ou com licença de uso. A imagem fica guardada no servidor do GEPTEC.</p>`;
  const D = { quadro: "Boa para figuras, gráficos e fotos.", recorte: "Para equipamentos fotografados de frente, com fundo branco ou transparente.", revolucao: "Para peças redondas vistas de lado (frascos, tubos), com fundo branco ou transparente.", caixa: "A imagem vira a frente da caixa.", plana: "Para imagens com fundo transparente." };
  const m = $("#imM"), dz = () => { $("#imD").textContent = D[m.value]; }; m.onchange = dz; dz();
  $("#imB").onclick = e => com(e.currentTarget, async () => {
    const a = $("#imA").files[0]; if (!a) throw new Error("Escolha o arquivo da imagem."); const j = await enviarFoto(await reduzir(a, 1400));
    adicionar({ t: "img", foto: j.id, modo: m.value, alt: Math.min(3, Math.max(0.01, (+$("#imH").value || 20) / 100)) }, a.name.replace(/\.\w+$/, ""));
  });
}
const MB = n => (n / 1048576).toFixed(1).replace(".", ",") + " MB";
function bibModelos(L, bate){
  L.innerHTML = `<h3>Enviar um modelo pronto</h3><label class="cp"><span>Arquivo .glb (até 25 MB)</span><input type="file" id="gbA" accept=".glb,model/gltf-binary"></label><label class="cp"><span>Altura real (cm), se souber</span><input type="number" id="gbH" min="0.5" max="500" placeholder="a do arquivo"></label><button type="button" class="bt pri cheio" id="gbB">Enviar modelo</button><div class="barra" id="gbP" hidden><i></i></div>
    <p class="nota">Serve para modelos feitos no Blender, digitalizados com o celular ou baixados da internet. Confira a licença antes de publicar.</p>
    <div class="bl"><h3 style="margin-top:0">Criar modelo a partir de uma foto (IA)</h3>${ia ? `<label class="cp"><span>Foto do objeto, com fundo liso</span><input type="file" id="iaA" accept="image/*"></label><label class="cp"><span>Nome</span><input id="iaN" maxlength="80"></label><button type="button" class="bt cheio" id="iaB">Gerar modelo 3D</button><p class="nota" id="iaE" role="status">A foto é enviada ao serviço Meshy, que cobra créditos da sua conta. Leva alguns minutos.</p>`
      : `<p class="nota">Desligado. Para ligar, contrate o serviço <a href="https://www.meshy.ai" target="_blank" rel="noopener">Meshy</a> (pago) e coloque a chave <b>MESHY_CHAVE</b> no arquivo segredos.php do servidor.</p>`}</div>`;
  const l = arquivos.filter(a => bate(a.nome)); if (l.length) { titulo(L, "Modelos guardados"); const d = document.createElement("div"); d.className = "objs"; l.forEach(a => {
    const li = document.createElement("li"); li.style.display = "flex"; li.style.gap = "4px"; li.innerHTML = `<button type="button" class="li"><span>${esc(a.nome.replace(/\.glb$/i, ""))} <small class="nota">${MB(a.tamanho)}</small></span></button><button type="button" class="ol" aria-label="Excluir ${esc(a.nome)}" title="Excluir do servidor">🗑</button>`;
    $(".li", li).onclick = e => com(e.currentTarget, () => porModelo(a)); $(".ol", li).onclick = e => { if (confirm(`Excluir “${a.nome}” do servidor?`)) com(e.currentTarget, async () => { if (S.cena.objetos.some(o => +o.arq === a.id)) throw new Error("Este modelo está na cena aberta."); await api({ acao: "arquivo-excluir", id: a.id }); arquivos = arquivos.filter(x => x !== a); biblioteca(); }); }; d.appendChild(li); }); L.appendChild(d); }
  $("#gbB").onclick = e => com(e.currentTarget, enviarGlb); if (ia) $("#iaB").onclick = e => com(e.currentTarget, gerarIa);
}
const alturaDe = g => new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
async function porModelo(a, cm = 0, g = null){
  if (!g) { const r = await fetch(`${API}?arq=${a.id}`, { credentials: "same-origin" }); if (!r.ok) throw new Error("Não consegui abrir o modelo."); g = await lerGlb(await r.arrayBuffer()); }
  const t = alturaDe(g), m = Math.max(t.x, t.y, t.z), plaus = m > 0.01 && m < 3; if (!m) throw new Error("O modelo está vazio.");
  adicionar({ t: "glb", arq: a.id, alt: r3(cm ? cm / 100 : plaus ? t.y : 0.25 * t.y / m) }, a.nome.replace(/\.glb$/i, "")); if (!cm && !plaus) avisar("O tamanho do arquivo não parecia real: ajustei para 25 cm. Mude em Objeto.");
}
async function enviarGlb(){
  const f = $("#gbA").files[0]; if (!f) throw new Error("Escolha o arquivo .glb."); if (f.size > 26214400) throw new Error("O modelo passa de 25 MB. Reduza as texturas ou os polígonos.");
  const bin = new Uint8Array(await f.arrayBuffer()), g = await lerGlb(bin.slice().buffer).catch(() => { throw new Error("Não é um arquivo .glb válido. No Blender, exporte como glTF Binário (.glb)."); });
  const b = $("#gbP"); b.hidden = false; const { id, parte } = await api({ acao: "arquivo-novo", nome: f.name, tamanho: bin.length });
  for (let n = 0; n * parte < bin.length; n++) { const p = bin.subarray(n * parte, (n + 1) * parte); let s = ""; for (let i = 0; i < p.length; i += 32768) s += String.fromCharCode.apply(null, p.subarray(i, i + 32768)); await api({ acao: "arquivo-parte", id, n, dados: btoa(s) }); $("i", b).style.width = Math.min(100, (n + 1) * parte / bin.length * 100) + "%"; }
  const { arquivo } = await api({ acao: "arquivo-fim", id }), cm = +$("#gbH").value || 0; arquivos.unshift(arquivo); await porModelo(arquivo, cm, g); biblioteca();
}
async function gerarIa(){
  const f = $("#iaA").files[0], nome = $("#iaN").value.trim(); if (!f) throw new Error("Escolha a foto do objeto."); if (!nome) throw new Error("Dê um nome ao modelo.");
  if (!confirm("A foto será enviada ao serviço externo Meshy e vai gastar créditos da sua conta. Continuar?")) return;
  let u = await reduzir(f, 1400, false, 0.9); if (u.length > 900000) u = await reduzir(f, 1024, false, 0.8); const { tarefa } = await api({ acao: "ia-criar", imagem: u }); sessionStorage.setItem("est3d_ia", JSON.stringify({ tarefa, nome })); await acompanharIa(tarefa, nome);
}
async function acompanharIa(tarefa, nome){
  const diz = t => { const e = $("#iaE"); if (e) e.textContent = t; };
  for (let i = 0; i < 150; i++) {
    const r = await api({ acao: "ia-ver", tarefa, nome });
    if (r.estado === "pronto") { sessionStorage.removeItem("est3d_ia"); arquivos.unshift(r.arquivo); diz("Modelo pronto."); await porModelo(r.arquivo); if (tipo === "glb") biblioteca(); return; }
    if (r.estado === "falhou") { sessionStorage.removeItem("est3d_ia"); throw new Error("O Meshy não conseguiu gerar o modelo. " + (r.motivo || "Tente uma foto mais nítida, com fundo liso.")); }
    diz(`Gerando o modelo: ${r.progresso || 0}%. Pode continuar montando a cena.`); await new Promise(ok => setTimeout(ok, 8000));
  }
  throw new Error("O Meshy está demorando. Recarregue a página mais tarde para buscar o modelo.");
}

/* ---------- painéis ---------- */
$$("[data-ir]").forEach(b => b.onclick = () => { aba = b.dataset.ir; desenharPainel(); });
const campo = (r, h) => `<label class="cp"><span>${r}</span>${h}</label>`, opts = (l, v) => l.map(([a, b]) => `<option value="${esc(a)}"${a === v ? " selected" : ""}>${esc(b)}</option>`).join("");
const faixa = (id, v, a, b, p) => `<input type="range" id="${id}" min="${a}" max="${b}" step="${p}" value="${v}">`;
function desenharPainel(){
  $("#app").dataset.aba = aba; const vis = aba === "add" && innerWidth > 1000 ? "obj" : aba; $$("[data-ir]").forEach(b => b.setAttribute("aria-selected", b.dataset.ir === vis));
  const P = $("#pProp"), y = P.dataset.vis === vis ? P.scrollTop : 0; P.dataset.vis = vis; ({ add: () => { P.innerHTML = ""; }, obj: pObjeto, amb: pAmbiente, foto: pFoto, pub: pPublicar })[vis](P); P.scrollTop = y;
}
const num1 = v => String(Math.round(v * 10) / 10);
function numeros(g){ const G = 180 / Math.PI, v = { p0: g.position.x * 100, p1: g.position.y * 100, p2: g.position.z * 100, r0: g.rotation.x * G, r1: g.rotation.y * G, r2: g.rotation.z * G }; for (const k in v) { const e = $("#" + k); if (e) e.value = num1(v[k]); } const t = $("#tam"); if (t) t.value = Math.round(g.scale.y * 100); medidas(); }
function medidas(){ const n = nos.get(sel), e = $("#med"); if (!n || !e) return; n.g.updateMatrixWorld(true); const t = new THREE.Box3().setFromObject(n.g).getSize(new THREE.Vector3()), c = v => (v * 100).toFixed(v < 0.1 ? 1 : 0).replace(".", ",") + " cm"; e.textContent = `${c(t.y)} de altura, ${c(t.x)} de largura, ${c(t.z)} de profundidade`; }
function pObjeto(P){
  const o = obj(sel), L = S.cena.objetos;
  const lista = L.length ? `<h3>Objetos da cena (${L.length})</h3><ul class="objs">${L.map(x => `<li><button type="button" class="li" data-k="${x.k}" aria-pressed="${x.k === sel}"><span>${esc(x.nome)}</span></button><button type="button" class="ol" data-olho="${x.k}" aria-label="${x.oculto ? "Mostrar" : "Esconder"} ${esc(x.nome)}" title="${x.oculto ? "Mostrar" : "Esconder"}">${x.oculto ? "◌" : "👁"}</button></li>`).join("")}</ul>` : "";
  if (!o) { P.innerHTML = `<h2>Objeto</h2><p class="nota">${L.length ? "Toque num objeto da cena para mudar posição, tamanho, cor e outros detalhes." : "A cena está vazia."}</p>${lista}`; ligarLista(P); return; }
  let h = "";
  if (o.t === "peca") {
    if (COM_LIQUIDO.includes(o.id) || SO_COR.includes(o.id)) h += `<h3>Líquido</h3>${campo("Substância", `<select id="liqS"><option value="">Escolher</option>${SUBSTANCIAS.filter(s => s.o.t === "peca").map(s => `<option value="${s.cor}"${s.cor === o.op?.cor ? " selected" : ""}>${esc(s.nome)}</option>`).join("")}</select>`)}${campo("Cor", `<input type="color" id="liqC" value="${o.op?.cor || "#19b3a2"}">`)}${COM_LIQUIDO.includes(o.id) ? campo(`Quantidade`, faixa("liqN", Math.round((o.op?.nivel ?? 0.5) * 100), 0, 97, 1)) : ""}`;
    if (COM_VISOR[o.id]) h += `<h3>Visor</h3>${campo("O que aparece no visor", `<input id="visT" maxlength="8" placeholder="${COM_VISOR[o.id]}" value="${esc(o.op?.leitura || "")}">`)}`;
  }
  if (o.t === "mol") h += campo("Representação", `<select id="molE">${opts(ESTILOS, o.estilo)}</select>`);
  if (o.t === "nucleo") h += campo("Representação", `<select id="nucE">${opts(ESTILOS_NUC, o.estilo)}</select>`) + `<label class="cp"><span><input type="checkbox" id="nucR"${o.rotulo !== false ? " checked" : ""}> Mostrar a notação (ᴬ_Z X) em cima</span></label>`;
  if (o.t === "subst") h += campo("Cor", `<input type="color" data-cor="cor" value="${o.cor}">`);
  if (o.t === "img") h += campo("Como aparece", `<select id="imgM">${opts(MODOS_IMG, o.modo)}</select>`) + (["quadro", "caixa"].includes(o.modo) ? campo(o.modo === "caixa" ? "Cor da caixa" : "Cor da moldura", `<input type="color" data-cor="cor" value="${o.cor || (o.modo === "caixa" ? "#f2f2ee" : "#3b2a1c")}">`) : "");
  if (o.t === "forma") h += campo("Material", `<select id="forM">${opts(MATERIAIS, o.mat)}</select>`) + campo("Cor", `<input type="color" data-cor="cor" value="${o.cor}">`);
  if (o.t === "texto") h += campo("Texto", `<textarea id="texT" maxlength="300">${esc(o.txt)}</textarea>`) + `<div class="duo">${campo("Letra", `<input type="color" data-cor="cor" value="${o.cor}">`)}${campo("Fundo", `<input type="color" data-cor="fundo" value="${o.fundo || "#ffffff"}">`)}</div><label class="ck"><input type="checkbox" id="texF" ${o.fundo ? "checked" : ""}> Com fundo</label>`;
  P.innerHTML = `<h2>Objeto</h2>${campo("Nome", `<input id="obN" maxlength="90" value="${esc(o.nome)}">`)}<p class="nota" id="med"></p>
    <div class="bts"><button type="button" class="bt" id="obD">Duplicar</button><button type="button" class="bt" id="obA">Apoiar na bancada</button><button type="button" class="bt per" id="obX">Excluir</button></div>${h}
    <h3>Tamanho</h3>${campo("Escala em % (100 = tamanho real)", `<input type="number" id="tam" min="2" max="4000" value="${Math.round(o.e[1] * 100)}">`)}
    <h3>Posição (cm)</h3><div class="tres">${["Lado", "Altura", "Fundo"].map((r, i) => campo(r, `<input type="number" step="0.5" id="p${i}" value="${num1(o.p[i] * 100)}">`)).join("")}</div>
    <h3>Giro (graus)</h3><div class="tres">${["Frente", "Em pé", "Lado"].map((r, i) => campo(r, `<input type="number" step="5" id="r${i}" value="${num1(o.r[i])}">`)).join("")}</div>${lista}`;
  medidas(); ligarLista(P);
  const em = (s, ev, fn) => { const e = $(s, P); if (e) e.addEventListener(ev, () => fn(e)); }, mud = (op = {}) => mudou({ painel: false, ...op });
  em("#obN", "change", e => { o.nome = e.value.trim() || o.nome; mudou(); }); $("#obD").onclick = duplicar; $("#obA").onclick = () => apoiar(); $("#obX").onclick = excluir;
  em("#tam", "change", e => { const k = Math.min(40, Math.max(0.02, (+e.value || 100) / 100)), f = k / (o.e[1] || 1); o.e = o.e.map(x => r3(x * f)); mud(); medidas(); });
  [0, 1, 2].forEach(i => { em("#p" + i, "change", e => { o.p[i] = r3((+e.value || 0) / 100); mud(); }); em("#r" + i, "change", e => { o.r[i] = +e.value || 0; mud(); medidas(); }); });
  const op = (k, v) => { o.op = { ...o.op, [k]: v }; if (v === "" || v === undefined) delete o.op[k]; };
  em("#liqS", "change", e => { if (!e.value) return; op("cor", e.value); if (o.op.nivel === undefined && COM_LIQUIDO.includes(o.id)) op("nivel", 0.5); mudou(); }); em("#liqC", "input", e => { op("cor", e.value); sincronizar(); }); em("#liqC", "change", () => mudou()); em("#liqN", "input", e => { op("nivel", +e.value / 100); sincronizar(); }); em("#liqN", "change", () => mud()); em("#visT", "change", e => { op("leitura", e.value.trim()); mud(); });
  em("#molE", "change", e => { o.estilo = e.value; mud(); medidas(); }); em("#nucE", "change", e => { o.estilo = e.value; mud(); medidas(); }); em("#nucR", "change", e => { o.rotulo = e.checked; mud(); medidas(); }); em("#imgM", "change", e => { o.modo = e.value; delete o.cor; mudou(); }); em("#forM", "change", e => { o.mat = e.value; mud(); }); em("#texT", "change", e => { if (e.value.trim()) { o.txt = e.value; mud(); } }); em("#texF", "change", e => { o.fundo = e.checked ? "#ffffff" : ""; mudou(); });
  $$("[data-cor]", P).forEach(e => { e.oninput = () => { o[e.dataset.cor] = e.value; sincronizar(); }; e.onchange = () => mudou(); });
}
function ligarLista(P){ $$("[data-k]", P).forEach(b => b.onclick = () => { selecionar(b.dataset.k, false); desenharPainel(); }); $$("[data-olho]", P).forEach(b => b.onclick = () => { const o = obj(b.dataset.olho); o.oculto ? delete o.oculto : o.oculto = true; mudou(); }); }

function pAmbiente(P){
  const c = S.cena, f = c.fundo = { ...AMBIENTE.fundo, ...c.fundo }, l = c.luz = { ...AMBIENTE.luz, ...c.luz };
  P.innerHTML = `<h2>Cena</h2>${campo("Fundo", `<select id="fT">${opts([["degrade", "Degradê"], ["cor", "Cor lisa"], ["lab", "Parede do laboratório com a logo"], ["transp", "Transparente"]], f.tipo)}</select>`)}
    ${["degrade", "cor"].includes(f.tipo) ? `<div class="duo">${campo(f.tipo === "cor" ? "Cor" : "Em cima", `<input type="color" id="f1" value="${f.cor}">`)}${f.tipo === "degrade" ? campo("Embaixo", `<input type="color" id="f2" value="${f.cor2}">`) : ""}</div>` : ""}
    ${campo("Bancada", `<select id="pS">${opts(Object.entries(PISOS), c.piso)}</select>`)}
    <h3>Luz</h3>${campo("Intensidade", faixa("lF", l.forca, 0.3, 1.8, 0.05))}${campo("Direção", faixa("lA", l.ang, -180, 180, 5))}
    <h3>Câmera</h3><div class="bts">${[["Frente", 0, 0.12], ["Três quartos", 0.5, 0.36], ["Lado", Math.PI / 2, 0.12], ["De cima", 0, 1.45]].map(([t, a, e]) => `<button type="button" class="bt" data-v="${a},${e}">${t}</button>`).join("")}</div>
    <button type="button" class="bt cheio" id="cG">Usar esta vista como inicial</button><label class="ck"><input type="checkbox" id="gi" ${c.girar ? "checked" : ""}> Girar sozinha ao abrir</label>`;
  const m = (p = false) => mudou({ refazer: false, painel: p }), pinta = () => palco.ambientar(S.cena);
  $("#fT").onchange = e => { f.tipo = e.target.value; pinta(); m(true); }; [["#f1", "cor"], ["#f2", "cor2"]].forEach(([s, k]) => { const e = $(s); if (e) { e.oninput = () => { f[k] = e.value; pinta(); }; e.onchange = () => m(); } });
  $("#pS").onchange = e => { c.piso = e.target.value; pinta(); m(); }; [["#lF", "forca"], ["#lA", "ang"]].forEach(([s, k]) => { const e = $(s); e.oninput = () => { l[k] = +e.value; pinta(); }; e.onchange = () => m(); });
  $$("[data-v]", P).forEach(b => b.onclick = () => { const [a, e] = b.dataset.v.split(",").map(Number); palco.enquadrar(a, e); }); $("#cG").onclick = () => { c.camera = palco.lerCamera(); m(); avisar("A cena vai abrir nesta vista."); }; $("#gi").onchange = e => { c.girar = e.target.checked; pinta(); m(); };
}

/* ---------- foto, vídeo e arquivo 3D ---------- */
const TAMS = [["tela", "Igual à tela", 0, 0], ["fhd", "Full HD deitado (1920 × 1080)", 1920, 1080], ["4k", "4K deitado (3840 × 2160)", 3840, 2160], ["quad", "Quadrado (2160 × 2160)", 2160, 2160], ["vert", "Em pé (1080 × 1920)", 1080, 1920], ["slide", "Slide 4:3 (2400 × 1800)", 2400, 1800]];
const pref = { tam: "fhd", transp: false, marca: true, vtam: "fhd", volta: 10, voz: false }, MARCA = "Estúdio 3D · GEPTEC/IFAL";
const arquivo = () => (sem(S.nome || "cena-3d").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "cena-3d") + "-" + carimbo();
let gravacao = null;
function pFoto(P){
  P.innerHTML = `<h2>Foto</h2>${campo("Tamanho", `<select id="ftT">${opts(TAMS, pref.tam)}</select>`)}<label class="ck"><input type="checkbox" id="ftF" ${pref.transp ? "checked" : ""}> Fundo transparente</label><label class="ck"><input type="checkbox" id="ftM" ${pref.marca ? "checked" : ""}> Assinar com GEPTEC/IFAL</label>
    <button type="button" class="bt pri cheio" id="ftB">Tirar foto (PNG)</button>
    <div class="bl"><h2>Vídeo</h2>${campo("Tipo", `<select id="vdT">${opts([["10", "Uma volta completa, 10 s"], ["20", "Uma volta completa, 20 s"], ["0", "Livre: eu movo a câmera"]], String(pref.volta))}</select>`)}${campo("Tamanho", `<select id="vdS">${opts(TAMS.filter(t => ["fhd", "vert"].includes(t[0])).concat([["q", "Quadrado (1080 × 1080)", 1080, 1080]]), pref.vtam)}</select>`)}<label class="ck"><input type="checkbox" id="vdV" ${pref.voz ? "checked" : ""}> Gravar minha voz</label>
    <button type="button" class="bt pri cheio" id="vdB">Gravar vídeo</button><p class="nota">Até 3 minutos. Foto e vídeo são baixados para o seu aparelho.</p></div>
    <div class="bl"><h2>Arquivo 3D</h2><button type="button" class="bt cheio" id="exG">Baixar a cena em .glb</button><p class="nota">Abre no Blender, no PowerPoint e em visualizadores 3D.</p></div>`;
  $("#ftT").onchange = e => { pref.tam = e.target.value; }; $("#ftF").onchange = e => { pref.transp = e.target.checked; }; $("#ftM").onchange = e => { pref.marca = e.target.checked; }; $("#vdT").onchange = e => { pref.volta = +e.target.value; }; $("#vdS").onchange = e => { pref.vtam = e.target.value; }; $("#vdV").onchange = e => { pref.voz = e.target.checked; };
  const tem = () => { if (!S.cena.objetos.length) throw new Error("Adicione um objeto à cena primeiro."); if (gravacao) throw new Error("Termine a gravação primeiro."); };
  $("#ftB").onclick = e => com(e.currentTarget, async () => { tem(); const [, , w, h] = TAMS.find(t => t[0] === pref.tam); baixar(await palco.foto({ w, h, transp: pref.transp, marca: pref.marca ? MARCA : "" }), arquivo() + ".png"); avisar("Foto salva no aparelho."); });
  $("#vdB").onclick = e => com(e.currentTarget, async () => {
    tem(); const [w, h] = { fhd: [1920, 1080], vert: [1080, 1920], q: [1080, 1080] }[pref.vtam] || [1920, 1080], nome = arquivo();
    gravacao = await palco.gravar({ w, h, volta: pref.volta, voz: pref.voz, marca: pref.marca ? MARCA : "", aoTempo: s => { $("#gravT").textContent = `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`; } });
    $("#grav").hidden = false; try { const { blob, ext, interrompida, s } = await gravacao.fim; baixar(blob, nome + "." + ext); avisar(interrompida ? `O aparelho interrompeu a gravação aos ${s} s. O que foi gravado está salvo. Tente um tamanho menor.` : "Vídeo salvo no aparelho.", interrompida); } finally { gravacao = null; $("#grav").hidden = true; }
  });
  $("#exG").onclick = e => com(e.currentTarget, async () => {
    tem(); const { GLTFExporter } = await import("../../vidrariasequipamentos/lib/three/addons/exporters/GLTFExporter.js"), g = montarCena(S.cena); await g.userData.pronto; paraExportar(g);
    const fora = []; g.traverse(x => { if (x.isSprite) fora.push(x); }); fora.forEach(x => x.removeFromParent()); g.updateMatrixWorld(true);
    baixar(new Blob([await new GLTFExporter().parseAsync(g, { binary: true })], { type: "model/gltf-binary" }), arquivo() + ".glb"); avisar(fora.length ? "Arquivo 3D salvo (sem o vapor, que não existe neste formato)." : "Arquivo 3D salvo no aparelho.");
  });
}
$("#bParar").onclick = () => gravacao?.parar();

/* ---------- publicar ---------- */
const linkCena = () => new URL(`index.html?id=${S.id}`, location.href).href;
function pPublicar(P){
  const ligado = S.id && S.publicado && foto() === salvo;
  P.innerHTML = `<h2>Publicar</h2>${S.capa ? `<img class="capa" src="${esc(S.capa)}" alt="Capa da cena">` : ""}<button type="button" class="bt cheio" id="cpB" style="margin-top:.4rem">${S.capa ? "Trocar a capa pela vista atual" : "Usar a vista atual como capa"}</button>
    ${campo("Descrição curta", `<textarea id="puD" maxlength="600">${esc(S.descricao)}</textarea>`)}
    <h3>Em quais projetos aparece</h3>${PROJETOS.map(([k, n]) => `<label class="ck"><input type="checkbox" data-p="${k}" ${S.projetos.includes(k) ? "checked" : ""}> ${n}</label>`).join("")}
    <h3>Usar como modelo 3D de um material do LABQUIM</h3>${campo("Material", `<select id="puM"><option value="">Nenhum</option>${ACERVO().map(m => `<option value="${m.id}"${m.id === S.material ? " selected" : ""}>${esc(m.nome)}</option>`).join("")}</select>`)}
    ${S.material ? campo("E a capa desta cena", `<select id="puF">${opts([["", "Não muda a foto do material"], ["imagem", "Vira a foto principal"], ["img2d", "Vira a imagem da Visão 2D"]], S.foto_em || "")}</select>`) + `<p class="nota">A cena substitui o modelo do material no visor 3D, na RA e na RV. Para voltar ao original, escolha “Nenhum” e salve.</p>` : ""}
    <label class="ck" style="margin-top:.8rem"><input type="checkbox" id="puP" ${S.publicado ? "checked" : ""}> Publicada (os estudantes podem ver)</label>
    <button type="button" class="bt pri cheio" id="puS">Salvar</button>
    ${ligado ? `<div class="ligado"><b>No ar.</b> Abra no celular para ver em RA e RV:<div style="margin:.5rem 0">${qrSvg(linkCena(), 112)}</div><div class="bts"><a class="bt" href="${linkCena()}" target="_blank" rel="noopener">Abrir</a><button type="button" class="bt" id="puL">Copiar link</button></div></div>` : ""}`;
  const m = p => mudou({ refazer: false, painel: !!p });
  $("#cpB").onclick = e => com(e.currentTarget, async () => { if (!S.cena.objetos.length) throw new Error("A cena está vazia."); await fazerCapa(); m(true); avisar("Capa atualizada. Salve para valer."); });
  $("#puD").onchange = e => { S.descricao = e.target.value.trim(); m(); }; $$("[data-p]", P).forEach(c => c.onchange = () => { S.projetos = $$("[data-p]:checked", P).map(x => x.dataset.p); m(); }); $("#puM").onchange = e => { S.material = e.target.value; S.foto_em = ""; m(true); }; if ($("#puF")) $("#puF").onchange = e => { S.foto_em = e.target.value; m(); }; $("#puP").onchange = e => { S.publicado = e.target.checked; m(); };
  $("#puS").onclick = e => salvar(e.currentTarget); if ($("#puL")) $("#puL").onclick = () => navigator.clipboard.writeText(linkCena()).then(() => avisar("Link copiado."), () => prompt("Copie o link:", linkCena()));
}
const marcaCapa = () => JSON.stringify([S.cena.objetos, S.cena.fundo, S.cena.piso, S.cena.luz]);
async function fazerCapa(){
  const b = await palco.foto({ w: 960, h: 720, tipo: "image/jpeg", qualidade: 0.86 }), u = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); S.capa = (await enviarFoto(u)).foto; S.capaDe = marcaCapa();
}
const salvar = b => com(b, async () => {
  S.nome = $("#nome").value.trim(); if (!S.nome) { $("#nome").focus(); throw new Error("Dê um nome à cena, no alto da página."); } if (!S.cena.objetos.length) throw new Error("A cena está vazia.");
  if (S.publicado && !S.projetos.length && !S.material && !confirm("Nenhum projeto escolhido: a cena só abre por quem tiver o link. Salvar assim?")) return;
  S.cena.camera ||= palco.lerCamera(); await Promise.all([...nos.values()].map(n => n.g.userData.pronto)); if (!S.capa) await fazerCapa();
  const { cena } = await api({ acao: "salvar", id: S.id, nome: S.nome, descricao: S.descricao, projetos: S.projetos, material: S.material, foto_em: S.foto_em, publicado: S.publicado, capa: S.capa, dados: { ...S.cena, objetos: S.cena.objetos } });
  S.id = cena.id; S.foto_em = ""; hist[pos] = salvo = foto(); cenas = [cena, ...cenas.filter(c => c.id !== cena.id)]; try { localStorage.removeItem(RASC); } catch (e) {} history.replaceState(null, "", "?id=" + S.id);
  estado(); desenharPainel(); avisar(S.publicado ? "Salva e publicada. Os projetos mostram em até um minuto." : "Salva como rascunho: só o administrador vê.");
});
$("#bSalvar").onclick = e => { if (!S.id && aba !== "pub" && S.cena.objetos.length) { aba = "pub"; desenharPainel(); avisar("Escolha onde a cena aparece e toque em Salvar no painel."); return; } salvar(e.currentTarget); };
$("#nome").onchange = e => { S.nome = e.target.value.trim(); mudou({ refazer: false, painel: false }); };
const perder = () => !S.cena.objetos.length || foto() === salvo || confirm("As mudanças não salvas desta cena serão perdidas. Continuar?");
$("#bNova").onclick = () => { if (!perder()) return; history.replaceState(null, "", location.pathname); try { localStorage.removeItem(RASC); } catch (e) {} S = vazia(); S.material = ""; aba = "add"; abrir(S, false); };
$("#bDesf").onclick = () => voltar(-1); $("#bRef").onclick = () => voltar(1); $("#bEnq").onclick = () => palco.enquadrar(anguloAtual());

/* ---------- minhas cenas ---------- */
async function abrirCena(id, copia = false){
  const c = await buscarCena(id, true); if (!c.dados) throw new Error("A cena não tem dados.");
  abrir({ ...vazia(), id: copia ? null : c.id, nome: copia ? c.nome + " (cópia)" : c.nome, descricao: c.descricao, projetos: copia ? [] : c.projetos, material: copia ? "" : c.material || "", publicado: copia ? false : !!c.publicado, capa: copia ? "" : c.capa, cena: { ...clone(AMBIENTE), ...c.dados } }, !copia);
  aba = "obj"; desenharPainel(); history.replaceState(null, "", copia ? location.pathname : "?id=" + id);
}
$("#bCenas").onclick = () => {
  const D = $("#dlg"), nomeP = Object.fromEntries(PROJETOS.map(p => [p[0], p[1]]));
  D.innerHTML = `<h2>Minhas cenas</h2>${cenas.length ? `<div class="cenas">${cenas.map(c => `<article><img class="capa" alt="" loading="lazy" src="${esc(c.capa || BRANCO)}"><b>${esc(c.nome)}</b><small>${c.publicado ? "Publicada" : "Rascunho"}${c.projetos.length ? " · " + esc(c.projetos.map(p => nomeP[p]).join(", ")) : ""}</small><div class="bts"><button type="button" class="bt pri" data-a="${c.id}">Abrir</button><button type="button" class="bt" data-c="${c.id}">Duplicar</button><button type="button" class="bt per" data-x="${c.id}">Excluir</button></div></article>`).join("")}</div>` : `<p>Você ainda não salvou nenhuma cena.</p>`}<div class="bts"><button type="button" class="bt" id="dF">Fechar</button></div>`;
  $("#dF").onclick = () => D.close(); $$("[data-a],[data-c]", D).forEach(b => b.onclick = () => { if (perder()) com(b, async () => { await abrirCena(+(b.dataset.a || b.dataset.c), !!b.dataset.c); D.close(); }); });
  $$("[data-x]", D).forEach(b => b.onclick = () => { const c = cenas.find(x => x.id === +b.dataset.x); if (!confirm(`Excluir “${c.nome}”? Ela sai dos projetos e não dá para desfazer.`)) return; com(b, async () => { await api({ acao: "excluir", id: c.id }); cenas = cenas.filter(x => x !== c); if (S.id === c.id) { S.id = null; S.publicado = false; salvo = ""; estado(); desenharPainel(); history.replaceState(null, "", location.pathname); } D.close(); $("#bCenas").click(); }); });
  D.showModal();
};

/* ---------- início: só com a conta de administrador ---------- */
let ligado = false;
async function entrar(){
  if (ligado || !window.GEPTEC_AUTH?.usuario?.admin) return; ligado = true; $("#trava").hidden = true; $("#app").hidden = false;
  try { iniciarPalco(); } catch (e) { $("#tela").innerHTML = `<p style="padding:1rem">Este aparelho não abriu o 3D (WebGL). Ative a aceleração gráfica do navegador ou use outro aparelho.</p>`; console.warn(e); return; }
  const tudo = api(null, API + "?tudo=1").then(j => { cenas = j.cenas; arquivos = j.arquivos; ia = j.ia; if (tipo === "glb") biblioteca(); }).catch(e => avisar(e.message, true));
  biblioteca(); abrir(vazia(), false);
  if (+PAR.get("id")) await com(null, () => abrirCena(+PAR.get("id")));
  else { let r = null; try { r = JSON.parse(localStorage.getItem(RASC)); } catch (e) {} if (r?.cena?.objetos?.length) { abrir({ ...vazia(), ...r }, false); aba = "obj"; desenharPainel(); avisar("Recuperei a cena que não tinha sido salva. Para começar do zero, toque em Nova."); } }
  await tudo; const t = JSON.parse(sessionStorage.getItem("est3d_ia") || "null"); if (t && ia) com(null, () => acompanharIa(t.tarefa, t.nome));
}
document.addEventListener("labquim:conteudo", () => { if (ligado && tipo === "peca") biblioteca(); });
document.addEventListener("geptec:login", entrar); window.GEPTEC_AUTH?.pronto?.(entrar); entrar();
addEventListener("beforeunload", e => { if (S.cena.objetos.length && foto() !== salvo) e.preventDefault(); });
let larga = innerWidth > 1000; addEventListener("resize", () => { const l = innerWidth > 1000; if (l !== larga) { larga = l; desenharPainel(); } });
window.EST3D = { get S(){ return S; }, get palco(){ return palco; }, get tc(){ return tc; } };   // para testes
