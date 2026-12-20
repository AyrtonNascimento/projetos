/* LABQUIM · página de RA e RV (ra.html?m=<id>) — é o endereço que o QR Code dos cartões abre. */
import { Visor, suporta3D } from "./visor3d.js?v=20261220a";
import { suportaXR, iniciarWebXR, iniciarRV } from "./rarv.js?v=20261220a";
import { qrSvg, enderecoMaterial } from "./marcador.js?v=20261220a";
import { barraCaptura } from "./captura.js?v=20261220a";
import { atualizarModelo, ehAdmin } from "./atualizar3d.js?v=20261220a";

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ACERVO = window.LABQUIM_ACERVO, CATS = window.LABQUIM_CATS;
const params = new URLSearchParams(location.search);
let id = ACERVO.some(m => m.id === params.get("m")) ? params.get("m") : "bequer";
const mat = () => ACERVO.find(m => m.id === id);

// seletor agrupado por categoria
const listarSel = () => $("#sel").innerHTML = Object.keys(CATS).map(c => `<optgroup label="${esc(c)}">${ACERVO.filter(m => m.categoria === c).map(m => `<option value="${m.id}">${esc(m.nome)}${m.novo ? " ✨" : ""}</option>`).join("")}</optgroup>`).join("");
listarSel();

const tem3D = suporta3D();
const visor = tem3D ? new Visor($("#visor"), { foto: true }) : null;
if (!tem3D) $("#visor").innerHTML = `<p style="padding:1rem">Este aparelho não exibe gráficos 3D (WebGL). Veja a ficha com fotos em <a href="index.html?m=${id}">Explorar</a>.</p>`;
const modo = (txt, cls = "") => { $("#modoAtual").innerHTML = `Modo atual: <b>${txt}</b>`; $("#modoAtual").className = "modo-atual " + cls; };

document.addEventListener("labquim:conteudo", () => { listarSel(); if (!ACERVO.some(m => m.id === id)) id = ACERVO[0].id; $("#sel").value = id; carregar(); });
function carregar(){
  const m = mat(), c = CATS[m.categoria];
  $("#sel").value = id;
  if (visor) { visor.mostrar(id); visor.aoMedir = () => { $("#medida").textContent = "📏 Tamanho real ≈ " + visor.medida(); }; }
  history.replaceState(null, "", "?m=" + id);
  document.title = `${m.nome} · RA e RV · LABQUIM`;
  $("#info").innerHTML = `
    <span class="cat" style="background:${c.claro};color:${c.cor}">${esc(m.categoria)}</span>
    <h2>${esc(m.nome)}</h2>
    <p>${esc(m.funcao)}</p>
    ${visor ? `<p class="med" id="medida">📏 Tamanho real ≈ ${esc(visor.medida())}</p>` : ""}
    <div class="rp-acoes">
      <a class="btn-r" href="index.html?m=${id}">📖 Ficha completa</a>
      <a class="btn-r cor" href="cartoes.html?m=${id}">🔳 Cartão deste material</a>
      ${visor ? `<button type="button" class="btn-r pri" id="maisReal" style="display:${ehAdmin() ? "" : "none"}" title="Trocar o modelo 3D por um mais parecido com o real (só administrador)">✨ Deixar mais real</button>` : ""}
    </div>
    <div class="rp-qr">${qrSvg(enderecoMaterial(id), 92)}<p class="dica" style="margin:0">Leia este QR Code com outro celular (ou projete na lousa) para abrir <b>${esc(m.nome)}</b> direto em RA e RV.</p></div>`;
  if ($("#maisReal")) $("#maisReal").onclick = () => { pararCamera(); modo("3D na tela"); atualizarModelo(m, carregar); };
}
const liberar = () => { if ($("#maisReal")) $("#maisReal").style.display = ehAdmin() ? "" : "none"; };
if (window.GEPTEC_AUTH) window.GEPTEC_AUTH.pronto(liberar);
document.addEventListener("geptec:login", liberar);
$("#sel").onchange = e => { pararCamera(); id = e.target.value; carregar(); modo("3D na tela"); };
carregar();

/* ---- modos ---- */
let stream = null;
function pararCamera(){
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null; $("#video").hidden = true; $("#seloCam").hidden = true; $("#palco").classList.remove("com-camera");
  if (visor) visor.controles.autoRotate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
}
const erro = t => alert(t);

// foto e vídeo da vista (só administrador): 3D na tela ou câmera sobreposta
if (visor) barraCaptura($("#palco"), () => ({ canvas: visor.renderer.domElement, renderer: visor.renderer, camera: visor.camera, video: stream ? $("#video") : null, fundo: "#EAF2EF" }),
  () => `labquim-${id}-${stream ? "ra-camera" : "3d"}`);

$("#m3D").onclick = () => { pararCamera(); modo("3D na tela"); };
$("#mCam").onclick = async () => {
  if (!visor) return;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
    const v = $("#video"); v.srcObject = stream; v.hidden = false; await v.play();
    $("#seloCam").hidden = false; $("#palco").classList.add("com-camera"); visor.controles.autoRotate = false;
    modo("Câmera sobreposta (sem rastreamento: o modelo não fica preso à mesa)", "aviso");
  } catch (e) { erro("Não foi possível abrir a câmera: " + (e.name === "NotAllowedError" ? "permissão negada." : e.message)); }
};
$("#mCartao").onclick = async () => {
  try { pararCamera(); const { abrirLeitor } = await import("./marcador.js?v=20261220a"); await abrirLeitor(); }
  catch (e) { erro("Não foi possível abrir o leitor de cartões: " + e.message); }
};

// iPhone/iPad: AR Quick Look com USDZ gerado na hora
let ql = false; try { ql = document.createElement("a").relList.supports("ar"); } catch (e) {}
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
$("#mQL").disabled = !(ql && visor);
$("#tQL").textContent = ql ? "Abre no AR Quick Look (Safari), em tamanho real." : ios ? "Atualize o iOS e use o Safari." : "Só em iPhone/iPad com Safari.";
$("#mQL").onclick = async () => {
  const b = $("#mQL"); b.disabled = true; $("#tQL").textContent = "Gerando o modelo…";
  try {
    const blob = await visor.exportarUSDZ(1);
    const a = document.createElement("a"); a.rel = "ar"; a.href = URL.createObjectURL(blob) + "#allowsContentScaling=1";
    a.appendChild(document.createElement("img")); document.body.appendChild(a); a.click(); a.remove();
    modo("RA no iPhone/iPad (AR Quick Look)", "ok");
  } catch (e) { erro("Não foi possível gerar o modelo: " + e.message); }
  b.disabled = false; $("#tQL").textContent = "Abre no AR Quick Look (Safari), em tamanho real.";
};

// WebXR
suportaXR("immersive-ar").then(ok => {
  $("#mXR").disabled = !ok;
  $("#tXR").textContent = ok ? "Disponível: o material fica preso à mesa, em tamanho real." : "Indisponível aqui. Requer Android com ARCore e Chrome" + (isSecureContext ? "" : ", em página HTTPS") + ".";
});
$("#mXR").onclick = async () => {
  try { pararCamera(); await iniciarWebXR(id, () => modo("3D na tela")); modo("RA com rastreamento (WebXR)", "ok"); }
  catch (e) { erro("Não foi possível iniciar a RA: " + (e.message || e)); }
};
suportaXR("immersive-vr").then(ok => {
  $("#mVR").disabled = !ok;
  $("#tVR").textContent = ok ? "Para visores com navegador (Quest, Pico…). Mire os botões com o olhar ou use o gatilho." : "Este navegador não oferece RV imersiva. Use o modo VR Box.";
});

// RV: começa no material escolhido; o menu pelo olhar percorre todos (e pula de categoria em categoria)
let sessaoRV = null;
const abrirRV = tipo => {
  if (sessaoRV || !tem3D) return;
  pararCamera();
  if (visor) visor.renderer.setAnimationLoop(null);
  const lista = ACERVO.map(m => m.id);
  sessaoRV = iniciarRV(lista, id, tipo, ultimo => {
    sessaoRV = null; if (visor) visor.renderer.setAnimationLoop(visor.quadro);
    if (ultimo && ultimo !== id) { id = ultimo; carregar(); }
  });
  modo({ caixa: "RV com óculos VR Box", xr: "RV no visor (WebXR)", tela: "Bancada em tela inteira" }[tipo], "ok");
};
$("#mBox").onclick = () => abrirRV("caixa");
$("#mTela").onclick = () => abrirRV("tela");
$("#mVR").onclick = () => abrirRV("xr");

if (params.get("modo") === "cartao") $("#mCartao").click();

/* faixa GEPTEC / IFAL com as Linhas de Pesquisa */
if (window.GEPTEC) GEPTEC.init({
  jogo: "LABQUIM – RA e RV", subtitulo: "Vidrarias e equipamentos em Realidade Aumentada e Virtual",
  linhas: [[1, "Tecnologias Educacionais e Jogos"], [3, "Experimentação Científica e Tecnológica"], [4, "Recursos Didáticos e Inovação Pedagógica"]],
  cor: "#0E9F8E", corTexto: "#fff", corTitulo: "#0A7D70", corSuave: "#F6F3EC",
  fonte: "'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif", fonteTitulo: "'Bricolage Grotesque','Segoe UI',system-ui,sans-serif",
  regras: {
    titulo: "🕶️ RA e RV no LABQUIM", intro: "Veja cada vidraria e equipamento em 3D, na sua mesa (RA) ou numa bancada virtual (RV).",
    rotuloBotao: "Como funciona", oQue: "como a RA e a RV funcionam", lembrar: "labquim_rarv_ok",
    blocos: [
      { t: "📱 RA", html: "<ul><li><b>Com rastreamento</b> (Android) ou <b>Quick Look</b> (iPhone): o material fica na mesa, em <b>tamanho real</b>.</li><li><b>Câmera sobreposta</b>: funciona em quase todo celular, sem prender à mesa.</li><li><b>Cartão impresso</b>: aponte para o quadrado do cartão.</li></ul>" },
      { t: "🥽 RV", html: "<ul><li><b>VR Box</b>: tela dividida e giroscópio.</li><li>Troque o material com os óculos: mire um botão com o ponto branco e segure o olhar (ou toque).</li><li>Use por poucos minutos de cada vez.</li></ul>" },
      { t: "🔳 Cartões QR", wide: true, html: "<p>Na página <b>Cartões QR</b> o professor imprime os cartões. O QR Code abre o material aqui; o quadrado preto faz o material aparecer sobre o cartão.</p>" }
    ],
    botao: "Vamos ver em 3D! 🕶️"
  },
  itens: ["Reconheço o material pela forma em 3D.", "Consigo estimar o tamanho real do material.", "Sei como o material fica montado na bancada."],
  perguntaAprendi: "O que você percebeu vendo os materiais em 3D, RA ou RV?",
  semDados: () => "", stats: () => [["Material na tela", mat().nome]], detalhe: () => "RA/RV · " + mat().nome, respostas: () => []
});
