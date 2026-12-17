/* =========================================================
   Realidade Aumentada. Cinco modos, cada um liberado só onde funciona de verdade:
   WebXR com rastreamento (Android), AR Quick Look (iPhone/iPad), cartão impresso, câmera de fundo e 3D na tela.
   #/ra/ler abre o leitor de cartões (é o endereço do QR do cartão).
   ========================================================= */
import { $, $$, esc, msgErro } from "../../geometriamolecular/js/util.js";
import { CATEGORIAS } from "./estrutura.js";
import { suporta3D, controles, ligarControles, explicador } from "./molecula.js";
import { abrirLeitor, botoesModelo, mudarModelo, opcoesRA } from "./marcador.js";

const ESCALA = 0.04; // 1 Å = 4 cm na mesa
export const opcoesMoleculas = (ctx, sel) => (sel && sel !== "minha" && !ctx.D.porId.has(sel) && ctx.mol3d(sel) ? `<option value="${esc(sel)}" selected>Da unidade: ${esc(ctx.mol3d(sel).nome)}</option>` : "") + (ctx.minha ? `<option value="minha" ${sel === "minha" ? "selected" : ""}>Do construtor: ${esc(ctx.minha.nome)}</option>` : "") + Object.entries(CATEGORIAS).map(([k, c]) => `<optgroup label="${c.nome}">${ctx.D.moleculas.filter(m => m.cat === k).map(m => `<option value="${m.id}" ${m.id === sel ? "selected" : ""}>${esc(m.nome)} (${m.formula})</option>`).join("")}</optgroup>`).join("");

async function detectar(){
  const c = { gl: suporta3D(), cam: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia), xr: false, ql: false };
  try { if (navigator.xr) c.xr = await Promise.race([navigator.xr.isSessionSupported("immersive-ar"), new Promise(r => setTimeout(() => r(false), 2500))]); } catch (e) { /* sem WebXR */ }
  try { c.ql = document.createElement("a").relList.supports("ar"); } catch (e) { /* sem Quick Look */ }
  return c;
}

export async function montar(el, ctx, [id]){
  await ctx.estruturas().catch(() => {}); const cap = await detectar(), ini = id && ctx.mol3d(id) ? id : "etanol", semCam = isSecureContext ? "Este navegador não dá acesso à câmera." : "A câmera só funciona com a página em HTTPS.";
  const modo = (k, t, ok, sim, nao) => `<button type="button" class="modo" data-m="${k}" ${ok ? "" : "disabled"}><b>${t}</b><small>${ok ? sim : "Indisponível aqui. " + nao}</small></button>`;
  el.innerHTML = `<div class="cab"><h1>Realidade Aumentada</h1><p>Coloque a molécula sobre a mesa ou sobre um cartão impresso e ande em volta dela.</p></div>
  <div class="lateral"><section class="painel"><label class="campo">Molécula<select id="raS">${opcoesMoleculas(ctx, ini)}</select></label>
    <div class="modos">${modo("cartao", "Ler um cartão impresso", cap.cam && cap.gl, "Aponte a câmera para o cartão. Funciona em Android, iPhone e computador com câmera.", cap.cam ? "Este navegador não mostra 3D." : semCam)}
      ${modo("xr", "Na mesa, com rastreamento", cap.xr && cap.gl, "A molécula fica presa ao lugar onde você tocar.", "Exige Android com Google Play Services para RA e Chrome.")}
      ${modo("ql", "Na mesa, no iPhone ou iPad", cap.ql && cap.gl, "Abre no visualizador de RA do próprio aparelho.", "Exige iPhone ou iPad com Safari.")}
      ${modo("cam", "Câmera de fundo", cap.cam && cap.gl, "A câmera aparece atrás do modelo. Ele não fica preso ao ambiente.", cap.cam ? "Este navegador não mostra 3D." : semCam)}
      ${modo("tela", "3D na tela", cap.gl, "O modelo ao lado, sem câmera.", "Use a descrição em texto.")}</div>
    <p class="linha"><a class="btn peq" id="raC" href="#/cartoes/${ini}">Cartão desta molécula</a><a class="btn peq" id="raV" href="#/rv/${ini}">Ver em RV</a></p>
    <p class="dica" style="margin:0">A imagem da câmera é usada só no seu aparelho. Nada é gravado nem enviado.</p></section>
  <section><div class="palco" id="raP"><video playsinline muted hidden></video>${cap.gl ? `<div class="visor" id="raVis"></div>` : `<div class="visor sem3d"><p>Este navegador não mostra 3D.</p></div>`}<span class="selo" role="status" hidden>Câmera de fundo, sem rastreamento</span></div>${cap.gl ? controles() : ""}
    <details><summary>Descrição em texto</summary><p id="raD"></p></details></section></div>`;
  const mv = await import("./visor.js"), v = $("video", el), selo = $(".selo", el); let visor = null, stream = null, leitor = null, sessao = null, captura = null, saiu = false;
  if (cap.gl) { visor = new mv.Visor($("#raVis")); ligarControles(el, visor); explicador($("#raP"), visor, mv.angulosDe); captura = mv.capturarVisor($("#raP"), visor, () => `organica-${$("#raS").value}-ra`, () => stream && v); }
  const modelo = () => ctx.modelo(ctx.mol3d($("#raS").value));
  const carregar = () => { const i = $("#raS").value, M = modelo(); $("#raD").textContent = mv.descricao(M); if (visor) { visor.mostrar(M); visor.enquadrar(); } $("#raV").href = "#/rv/" + i; $("#raC").href = "#/cartoes/" + i; $("#raC").hidden = !ctx.D.porId.has(i); if (id !== "ler") history.replaceState(null, "", "#/ra/" + i); };
  $("#raS").onchange = () => { id = null; carregar(); }; carregar();
  const pararCam = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; v.hidden = selo.hidden = true; };
  const ler = async () => { try { pararCam(); const l = await abrirLeitor(ctx); if (saiu) l.fechar(); else leitor = l; } catch (e) { msgErro(new Error("Não foi possível abrir o leitor: " + e.message)); } };
  const acoes = {
    cartao: ler, tela: pararCam,
    async cam(){
      if (stream) return;
      try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }); if (saiu) return s.getTracks().forEach(t => t.stop()); stream = s; v.srcObject = s; v.hidden = selo.hidden = false; await v.play(); }
      catch (e) { pararCam(); msgErro(new Error("Não foi possível abrir a câmera: " + (e.name === "NotAllowedError" ? "a permissão foi negada." : e.name === "NotFoundError" ? "nenhuma câmera encontrada." : e.message))); }
    },
    async ql(b){
      b.disabled = true;
      try { const blob = await visor.exportarUSDZ(ESCALA), a = document.createElement("a"), u = URL.createObjectURL(blob); a.rel = "ar"; a.href = u + "#allowsContentScaling=1"; a.appendChild(document.createElement("img")); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } catch (e) { msgErro(e); }
      b.disabled = false;
    },
    async xr(){ try { pararCam(); sessao = await iniciarXR(modelo(), visor.opcoes, () => { sessao = null; }); } catch (e) { msgErro(new Error("Não foi possível iniciar a RA: " + (e.message || e))); } }
  };
  $$("[data-m]", el).forEach(b => b.onclick = () => acoes[b.dataset.m](b));
  if (id === "ler" && cap.cam && cap.gl) ler();
  return { desmontar(){ saiu = true; pararCam(); if (captura) captura.remover(); if (leitor) leitor.fechar(); if (sessao) sessao.end().catch(() => {}); if (visor) visor.destruir(); } };
}

/* WebXR immersive-ar: toque para colocar na superfície encontrada */
async function iniciarXR(M, opcoes, aoSair){
  const THREE = await import("three"), { construirGrupo, limpar, placaNome } = await import("./visor.js"), op = opcoesRA({ ...opcoes, angulos: false });
  const PROCURE = "Aponte para a mesa ou o chão e mova o aparelho devagar. Quando o anel aparecer, toque na tela.";
  const ov = document.createElement("div"); ov.className = "xr-ov";
  ov.innerHTML = `<p class="xr-status" role="status">${PROCURE}</p><div class="xr-baixo"><div class="mk-info"><span><b>${esc(M.nome)}</b>, ${M.formula}. 1 Å equivale a uns 4 cm.</span></div><div class="xr-bot"><button type="button" data-x="girar">Girar</button>${botoesModelo(op)}<button type="button" data-x="mover">Mover</button><button type="button" data-x="sair" class="sair">Sair</button></div></div>`;
  document.body.appendChild(ov); ov.addEventListener("beforexrselect", e => { if (e.target.closest("button")) e.preventDefault(); });
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(devicePixelRatio); renderer.setSize(innerWidth, innerHeight); renderer.xr.enabled = true;
  let sessao;
  try { sessao = await navigator.xr.requestSession("immersive-ar", { requiredFeatures: ["hit-test"], optionalFeatures: ["dom-overlay"], domOverlay: { root: ov } }); } catch (e) { ov.remove(); renderer.dispose(); throw e; }
  const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.01, 40), luz = new THREE.DirectionalLight(0xffffff, 1.4); cena.add(new THREE.HemisphereLight(0xffffff, 0x53606a, 1.5)); luz.position.set(0.5, 1, 0.3); cena.add(luz);
  const suporte = new THREE.Group(), giro = new THREE.Group(); const placa = placaNome(M, 1.5, 9); suporte.add(giro, placa); suporte.visible = false; cena.add(suporte); let escala = ESCALA, por = true;
  const baixo = Math.max(...M.atomos.map(a => -a.pos[1])) + 1.8; // a molécula fica logo acima da superfície
  const refazer = () => { limpar(giro); const g = construirGrupo(M, op); giro.add(g); giro.position.y = baixo; placa.position.y = baixo + Math.max(...M.atomos.map(a => Math.hypot(a.pos[1]))) + 2.2; suporte.scale.setScalar(escala); }; refazer();
  const anel = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.065, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b9c72 })); anel.matrixAutoUpdate = false; anel.visible = false; cena.add(anel);
  let fonte = null;
  sessao.addEventListener("end", () => { renderer.setAnimationLoop(null); try { if (fonte) fonte.cancel(); } catch (e) { /* já encerrada */ } renderer.dispose(); ov.remove(); aoSair(); });
  renderer.xr.setReferenceSpaceType("local"); await renderer.xr.setSession(sessao); fonte = await sessao.requestHitTestSource({ space: await sessao.requestReferenceSpace("viewer") });
  const ctrl = renderer.xr.getController(0); cena.add(ctrl);
  ctrl.addEventListener("select", () => { if (!anel.visible || !por) return; suporte.position.setFromMatrixPosition(anel.matrix); suporte.visible = true; por = anel.visible = false; $(".xr-status", ov).textContent = "Ande em volta da molécula. Use Mover para colocá-la em outro lugar."; });
  ov.addEventListener("click", e => {
    const b = e.target.closest("[data-x]"); if (!b) return; const x = b.dataset.x;
    if (x === "sair") return sessao.end();
    if (x === "girar") giro.rotation.y += Math.PI / 8;
    if (x === "maior" || x === "menor") { escala = Math.min(0.2, Math.max(0.01, escala * (x === "maior" ? 1.25 : 0.8))); suporte.scale.setScalar(escala); }
    if (x === "mover") { por = true; $(".xr-status", ov).textContent = PROCURE; }
    if (mudarModelo(b, op)) refazer();
  });
  renderer.setAnimationLoop((t, quadro) => {
    if (quadro && por && fonte) { const h = quadro.getHitTestResults(fonte)[0], pose = h && h.getPose(renderer.xr.getReferenceSpace()); anel.visible = !!pose; if (pose) anel.matrix.fromArray(pose.transform.matrix); }
    renderer.render(cena, camera);
  });
  return sessao;
}
