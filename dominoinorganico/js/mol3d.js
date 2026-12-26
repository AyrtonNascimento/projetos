/* =========================================================
   Dominó Inorgânico · visor de moléculas em 3D, RA e RV (Aprender)
   O Three.js só é carregado quando o visor aparece na tela. Sem WebGL, fica o desenho 2D.
   Cada átomo tem cor (padrão CPK) + símbolo escrito; a descrição em texto acompanha o modelo.
   ========================================================= */
import { COMPOSTOS, FUNCOES } from "./dados.js?v=20261226m";
import { ELEM, estrutura, descrever, svg2D, tipoTexto, bonitaF, cargaSob } from "./moleculas.js?v=20261226m";

const $ = (s, el = document) => el.querySelector(s);
const escH = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let P3 = null;   // módulo palco3d.js (Three.js), carregado sob demanda
const carregar3D = () => P3 ? Promise.resolve(P3) : import("./palco3d.js?v=20261226m").then(m => (P3 = m));
const temWebGL = () => { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } };

/* monta o modelo 3D; construir({ estatico }) também serve à RA e à RV */
export function construtor(formula, { rotulos = true } = {}) {
  return ({ estatico = false } = {}) => {
    const { THREE, matBola, rotulo, esfera } = P3, e = estrutura(formula), grupo = new THREE.Group(), mol = new THREE.Group(); grupo.add(mol);
    const pos = e.atomos.map(a => new THREE.Vector3(...a.p));
    e.atomos.forEach((a, i) => {
      const el = ELEM[a.el], m = new THREE.Mesh(esfera(el.r, 40), matBola(new THREE.Color(el.cor), a.el === "H" ? { roughness: 0.3 } : {}));
      m.position.copy(pos[i]); mol.add(m);
      if (rotulos && !estatico) { const s = rotulo(a.el + (a.q ? cargaSob(a.q) : ""), { tamanho: Math.max(0.34, el.r * 0.95) }); s.position.copy(pos[i]); mol.add(s); /* no centro do átomo, sempre à frente */ }
    });
    const cinza = new THREE.MeshStandardMaterial({ color: 0x8d98a6, roughness: 0.35, metalness: 0.1 });
    const fina = new THREE.MeshStandardMaterial({ color: 0x9fb4cc, roughness: 0.6, transparent: true, opacity: 0.45 });
    const cil = (a, b, r, mat) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 18), c = new THREE.Mesh(g, mat);
      c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); mol.add(c); };
    e.ligacoes.forEach(([i, j, o]) => {
      const a = pos[i], b = pos[j];
      if (!o) return cil(a, b, 0.035, fina);
      const d = b.clone().sub(a).normalize(), aux = Math.abs(d.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0), perp = d.clone().cross(aux).normalize();
      for (let n = 0; n < o; n++) { const s = (n - (o - 1) / 2) * 0.17, off = perp.clone().multiplyScalar(s); cil(a.clone().add(off), b.clone().add(off), o > 1 ? 0.06 : 0.1, cinza); }
    });
    return { grupo, raio: e.raio, cam: [0, e.raio * 0.5, e.raio * 3.1], descricao: descrever(formula),
      atualizar: estatico ? null : (dt) => { mol.rotation.y += dt * 0.35; } };
  };
}

/* legenda: cor + símbolo + nome de cada elemento do modelo (a cor nunca vem sozinha) */
const legenda = f => `<ul class="mol-legenda" aria-label="Elementos do modelo">${[...new Set(estrutura(f).atomos.map(a => a.el))].map(el => `<li><i style="background:${ELEM[el].cor}"></i><b>${el}</b> ${ELEM[el].nome}</li>`).join("")}</ul>`;

/* visores abertos: a troca de tela desliga o 3D (o app chama parar()) */
const ATIVOS = new Set();
export function parar() { ATIVOS.forEach(v => v.destruir()); ATIVOS.clear(); }

/* visor completo: lista → modelo → descrição. lista = fórmulas; aoMudar recebe a fórmula escolhida */
export function visor(el, lista, { inicial, ler, titulo = "Moléculas em 3D, RA e RV" } = {}) {
  let atual = lista.includes(inicial) ? inicial : lista[0], palco = null, rotulos = true;
  const so2D = !temWebGL();
  el.innerHTML = `<section class="cartao mol-visor" aria-label="${escH(titulo)}">
    <h2>🔬 ${escH(titulo)}</h2>
    <label class="campo">Substância<select class="mol-sel">${lista.map(f => `<option value="${f}" ${f === atual ? "selected" : ""}>${bonitaF(f)} · ${escH(COMPOSTOS[f].nome)} (${FUNCOES[COMPOSTOS[f].funcao].nome.toLowerCase()})</option>`).join("")}</select></label>
    <div class="mol-area">
      <div class="mol-palco" ${so2D ? "hidden" : ""}></div>
      <div class="mol-2d" ${so2D ? "" : "hidden"}></div>
    </div>
    <div class="mol-barra"></div>
    <p class="linha"><label><input type="checkbox" class="mol-rot" checked> Mostrar os símbolos nos átomos</label>
      ${so2D ? "" : `<button type="button" class="bt mini mol-ver2d" aria-pressed="false">🖼 Ver em 2D</button>`}</p>
    <div class="mol-info" aria-live="polite"></div>
    ${so2D ? `<p class="msg">Este aparelho não mostra 3D (WebGL desligado): veja o desenho e a descrição. A RA e a RV também precisam de 3D.</p>` : ""}
  </section>`;
  const sel = $(".mol-sel", el), info = $(".mol-info", el), d2 = $(".mol-2d", el), pd = $(".mol-palco", el), barra = $(".mol-barra", el);
  const textoInfo = f => { const c = COMPOSTOS[f], e = estrutura(f);
    return `<h3>${bonitaF(f)} · ${escH(c.nome)} <span class="selo fn fn-${c.funcao}"><span aria-hidden="true">${FUNCOES[c.funcao].simbolo}</span>${FUNCOES[c.funcao].nome}</span></h3>
      <p><b>${escH(tipoTexto(e))}</b></p><p>Geometria: ${escH(e.geo)}.</p>${e.nota ? `<p class="msg">ℹ️ ${escH(e.nota)}</p>` : ""}
      <p>🌍 No cotidiano: ${escH(c.cotidiano)}</p>${legenda(f)}
      <p class="linha"><button type="button" class="bt mini mol-ouvir">🔊 Ouvir a descrição</button><a class="bt mini" href="#/biblioteca/${encodeURIComponent(f)}">📚 Ficha na biblioteca</a></p>`; };
  const mostrar = async f => {
    atual = f; info.innerHTML = textoInfo(f); d2.innerHTML = svg2D(f, { largura: 300, rotulos });
    $(".mol-ouvir", el).addEventListener("click", () => ler && ler(descrever(f)));
    if (so2D || pd.hidden) return;
    try {
      await carregar3D();
      if (!palco) {
        palco = new P3.Palco(pd, { estrelas: false, rotuloAria: descrever(f) });
        barra.innerHTML = P3.barraPalco({ ra: true, rv: true, falar: true });
        P3.ligarBarra(barra.firstElementChild, palco, { construir: o => construtor(atual, { rotulos })(o), titulo: () => `${bonitaF(atual)} · ${COMPOSTOS[atual].nome}`, descrever: () => ler && ler(descrever(atual)) });
      }
      palco.mostrar(construtor(f, { rotulos })());
    } catch (x) { pd.hidden = true; d2.hidden = false; info.insertAdjacentHTML("beforeend", `<p class="msg">⚠️ O 3D não abriu (${escH(x.message)}): ficou o desenho 2D.</p>`); }
  };
  sel.addEventListener("change", () => mostrar(sel.value));
  $(".mol-rot", el).addEventListener("change", e => { rotulos = e.target.checked; mostrar(atual); });
  const b2 = $(".mol-ver2d", el); b2 && b2.addEventListener("click", () => { const em2d = d2.hidden; d2.hidden = !em2d; pd.hidden = em2d; barra.hidden = em2d; b2.setAttribute("aria-pressed", String(em2d)); b2.textContent = em2d ? "🧊 Ver em 3D" : "🖼 Ver em 2D"; mostrar(atual); });
  /* o 3D só começa quando o visor aparece na tela (economiza bateria e dados) */
  if (!so2D && "IntersectionObserver" in window) {
    info.innerHTML = textoInfo(atual); d2.innerHTML = svg2D(atual, { largura: 300 });
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); mostrar(atual); } }, { rootMargin: "200px" }); io.observe(el);
  } else mostrar(atual);
  const api = {
    escolher(f) { if (!lista.includes(f)) return; sel.value = f; mostrar(f); el.scrollIntoView({ behavior: "smooth", block: "start" }); },
    destruir() { if (palco) palco.destruir(); palco = null; }
  };
  ATIVOS.add(api);
  return api;
}
export const carregar = carregar3D;
