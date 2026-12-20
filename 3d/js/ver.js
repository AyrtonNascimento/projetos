/* =========================================================
   GEPTEC Estúdio 3D · visor público: ?id=N abre a cena (3D, RA e RV); ?p=projeto lista as cenas do projeto.
   A RA e a RV são as do LABQUIM (rarv.js): as cenas entram na lista como se fossem materiais.
   ========================================================= */
import * as THREE from "three";
import { suporta3D, usdzDe } from "../../vidrariasequipamentos/js/visor3d.js?v=20261220a";
import { suportaXR, iniciarWebXR, iniciarRV } from "../../vidrariasequipamentos/js/rarv.js?v=20261220a";
import { qrSvg } from "../../vidrariasequipamentos/js/marcador.js?v=20261220a";
import { barraCaptura } from "../../captura.js?v=5";
import { buscarCena, montarCena } from "./cena.js?v=20261220a";
import { Palco } from "./palco.js?v=20261220a";
import { PROJETOS } from "./dados.js?v=4";

const $ = s => document.querySelector(s), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const API = new URL("../../api/estudio3d.php", import.meta.url).href, par = new URLSearchParams(location.search), proj = PROJETOS.find(p => p[0] === par.get("p"));
const num = +par.get("id") || 0, cod = n => "cena" + n;
if (proj) { $("#volta").href = `../${proj[2]}/`; $("#volta").textContent = proj[1]; $("#marca").href = "index.html?p=" + proj[0]; }
const adm = () => { $("#lkEst").hidden = !window.GEPTEC_AUTH?.usuario?.admin; if (num) $("#lkEst").href = "estudio.html?id=" + num; };
document.addEventListener("geptec:login", adm); window.GEPTEC_AUTH?.pronto?.(adm); adm();
const lista = await fetch(`${API}?lista=1${proj ? "&p=" + proj[0] : ""}`, { credentials: "same-origin" }).then(r => r.json()).then(j => j.cenas || []).catch(() => null);

if (num) abrir(); else galeria();

function galeria(){
  $("#galeria").hidden = false; $("#sub").textContent = proj ? `Modelos do projeto ${proj[1].replace(/^\S+\s/, "")}. Abra na tela, na sua mesa (RA) ou nos óculos (RV).` : "Abra na tela, na sua mesa (RA) ou nos óculos (RV).";
  $("#galeria").innerHTML = !lista ? `<p class="vazio">Não foi possível carregar os modelos. Recarregue a página.</p>` : lista.length ? lista.map(c => `<a href="?id=${c.id}${proj ? "&p=" + proj[0] : ""}"><img src="${esc(c.capa)}" alt="" loading="lazy"><div><b>${esc(c.nome)}</b>${c.descricao ? `<p>${esc(c.descricao)}</p>` : ""}</div></a>`).join("") : `<p class="vazio">Ainda não há modelos publicados aqui.</p>`;
}

async function abrir(){
  let c; try { c = await buscarCena(num); } catch (e) { $("#sub").textContent = e.message; galeria(); $("#sub").textContent = e.message; return; }
  document.title = `${c.nome} · 3D, RA e RV · GEPTEC`; $("#tit").textContent = c.nome; $("#sub").textContent = c.descricao; $("#ver").hidden = false;
  const outras = (lista || []).filter(x => x.id !== num);
  window.LABQUIM_CATS = { "Modelos 3D": {} }; window.LABQUIM_ACERVO = [c, ...outras].map(x => ({ id: cod(x.id), nome: x.nome, categoria: "Modelos 3D", modelo3d: "estudio:" + x.id }));
  $("#qr").innerHTML = qrSvg(new URL(`?id=${num}`, location.href).href, 96);
  if (!suporta3D()) { $("#visor").innerHTML = `<p style="padding:1rem">Este aparelho não exibe gráficos 3D (WebGL).</p>`; document.querySelectorAll(".modo").forEach(b => { b.disabled = true; }); return; }

  const palco = new Palco($("#visor")), g = montarCena(c.dados); palco.conteudo.add(g); palco.ambientar(c.dados); palco.porCamera(c.dados.camera);
  const enquadrar = () => {   // câmera salva numa tela larga: no celular em pé, afasta até caber
    palco.porCamera(c.dados.camera); const a = palco.camera.aspect; if (c.dados.camera && a < 1.2) { const t = palco.controles.target; palco.camera.position.sub(t).multiplyScalar(1.2 / a).add(t); palco.controles.update(); }
  };
  await g.userData.pronto; palco.ambientar(c.dados); enquadrar();
  const t = palco.caixa().getSize(new THREE.Vector3()), cm = v => v >= 1 ? v.toFixed(2).replace(".", ",") + " m" : (v * 100).toFixed(v < 0.1 ? 1 : 0).replace(".", ",") + " cm"; $("#med").textContent = `Tamanho: ${cm(t.y)} de altura e ${cm(Math.max(t.x, t.z))} de largura`;
  window.VER3D = { palco };

  let stream = null;
  const fecharCam = () => { if (stream) stream.getTracks().forEach(x => x.stop()); stream = null; $("#video").hidden = $("#seloCam").hidden = true; $("#palco").classList.remove("com-camera"); palco.ambientar(c.dados); $("#mCam b").textContent = "Câmera sobreposta"; };
  $("#mCam").onclick = async () => {
    if (stream) return fecharCam();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }); const v = $("#video"); v.srcObject = stream; v.hidden = false; await v.play();
      $("#seloCam").hidden = false; $("#palco").classList.add("com-camera"); palco.ambientar({ ...c.dados, fundo: { tipo: "transp" }, piso: "nenhum", girar: false }); $("#mCam b").textContent = "Fechar a câmera"; $("#palco").scrollIntoView({ block: "center" });
    } catch (e) { alert("Não foi possível abrir a câmera: " + (e.name === "NotAllowedError" ? "permissão negada." : e.message)); }
  };
  barraCaptura($("#palco"), () => ({ canvas: palco.renderer.domElement, renderer: palco.renderer, camera: palco.camera, video: stream ? $("#video") : null, fundo: "#ffffff" }), () => `geptec-${cod(num)}-${stream ? "ra" : "3d"}`, { marca: `${proj ? proj[1].replace(/^\S+\s/, "") : "Estúdio 3D"} · GEPTEC/IFAL` });

  suportaXR("immersive-ar").then(ok => { $("#mXR").disabled = !ok; $("#tXR").textContent = ok ? "Fica preso à mesa, em tamanho real." : "Requer Android com ARCore e o Chrome."; });
  $("#mXR").onclick = async () => { try { fecharCam(); await iniciarWebXR(cod(num)); } catch (e) { alert("Não foi possível iniciar a RA: " + (e.message || e)); } };
  let ql = false; try { ql = document.createElement("a").relList.supports("ar"); } catch (e) {} $("#mQL").hidden = !ql;
  $("#mQL").onclick = async () => {
    const b = $("#mQL"), x = $("#tQL"), antes = x.textContent; b.disabled = true; x.textContent = "Gerando o modelo…";
    try { const a = document.createElement("a"); a.rel = "ar"; a.href = URL.createObjectURL(await usdzDe(cod(num))) + "#allowsContentScaling=1"; a.appendChild(document.createElement("img")); document.body.appendChild(a); a.click(); a.remove(); } catch (e) { alert("Não foi possível gerar o modelo: " + e.message); }
    b.disabled = false; x.textContent = antes;
  };
  suportaXR("immersive-vr").then(ok => { $("#mVR").hidden = !ok; });
  let rv = null; const abrirRV = modo => { if (rv) return; fecharCam(); palco.renderer.setAnimationLoop(null); rv = iniciarRV(window.LABQUIM_ACERVO.map(m => m.id), cod(num), modo, () => { rv = null; palco.renderer.setAnimationLoop(palco.quadro); }); };
  $("#mBox").onclick = () => abrirRV("caixa"); $("#mTela").onclick = () => abrirRV("tela"); $("#mVR").onclick = () => abrirRV("xr");
}
