/* =========================================================
   LABQUIM · "Deixar mais real": o administrador troca o modelo 3D de um material sem sair da ficha
   (index.html) nem da página de RA e RV (ra.html). Três caminhos: arquivo .glb, foto → 3D por IA
   (Meshy, só com a chave no servidor) e o Estúdio 3D. Sempre com prévia antes de valer para todos.
   O modelo vira uma cena do Estúdio ligada ao material (api/estudio3d.php): vale no 3D, na RA,
   na RV e nos cartões QR.
   ========================================================= */
import * as THREE from "three";
import { Visor } from "./visor3d.js?v=20261217a";
import { assentar, modoModelo, temModelo } from "./modelos3d.js?v=20261217a";
import { montarCena, lerGlb, esquecerCena } from "../../3d/js/cena.js?v=20261217a";

const API = new URL("../../api/estudio3d.php", import.meta.url).href, MARCA = " (modelo do LABQUIM)", MAX = 26214400;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const espera = ms => new Promise(ok => setTimeout(ok, ms));
export const ehAdmin = () => !!(window.GEPTEC_AUTH && window.GEPTEC_AUTH.usuario && window.GEPTEC_AUTH.usuario.admin);

async function api(corpo){
  const r = await fetch(corpo ? API : API + "?tudo=1", corpo ? { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) } : { credentials: "same-origin" });
  const j = await r.json().catch(() => null); if (!j) throw new Error(`O servidor não respondeu como esperado (código ${r.status}).`);
  if (String(j.success) !== "true") throw new Error(j.message || "Não foi possível concluir."); return j;
}
/* foto → JPEG com fundo branco, no tamanho que o servidor aceita */
async function fotoJpeg(origem){
  const url = origem instanceof Blob ? URL.createObjectURL(origem) : origem, img = new Image(); img.crossOrigin = "anonymous";
  await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error("Não consegui abrir a foto.")); img.src = url; });
  for (const [lado, q] of [[1400, 0.9], [1024, 0.82], [800, 0.75]]) {
    const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const u = c.toDataURL("image/jpeg", q); if (u.length < 900000) return u;
  }
  throw new Error("A foto ficou grande demais. Use uma menor.");
}
async function enviarGlb(f, andamento){
  if (f.size > MAX) throw new Error("O modelo passa de 25 MB. Reduza as texturas ou os polígonos.");
  const bin = new Uint8Array(await f.arrayBuffer());
  await lerGlb(bin.slice().buffer).catch(() => { throw new Error("Não é um arquivo .glb válido. Se vier em outro formato, exporte como glTF Binário (.glb)."); });
  const { id, parte } = await api({ acao: "arquivo-novo", nome: f.name, tamanho: bin.length });
  for (let n = 0; n * parte < bin.length; n++) {
    const p = bin.subarray(n * parte, (n + 1) * parte); let s = ""; for (let i = 0; i < p.length; i += 32768) s += String.fromCharCode.apply(null, p.subarray(i, i + 32768));
    await api({ acao: "arquivo-parte", id, n, dados: btoa(s) }); andamento(Math.min(100, Math.round((n + 1) * parte / bin.length * 100)));
  }
  return (await api({ acao: "arquivo-fim", id })).arquivo;
}

const CSS = `.a3{margin:auto;border:2px solid #14213d;border-radius:18px;padding:0;width:min(860px,calc(100vw - 20px));max-height:calc(100dvh - 20px);color:#14213d;background:#fff;font:500 .95rem/1.45 system-ui,"Segoe UI",sans-serif}
.a3::backdrop{background:rgba(20,33,61,.6)}.a3 *{box-sizing:border-box}.a3 h2{margin:0;font-size:1.2rem}.a3 h3{margin:0 0 .3rem;font-size:1rem}.a3 p{margin:.25rem 0 .6rem}
.a3-c{position:sticky;top:0;z-index:2;display:flex;gap:.6rem;align-items:center;justify-content:space-between;padding:.8rem 1rem;background:#fff;border-bottom:1px solid #d8dee6}.a3-m{padding:1rem}
.a3-d{display:grid;grid-template-columns:1fr 1fr;gap:.8rem}.a3-d figure{margin:0}.a3-d figcaption{font-size:.82rem;color:#4d5a6e;margin-top:.25rem}
.a3-q{height:250px;border:1px solid #c9d2dc;border-radius:12px;overflow:hidden;background:radial-gradient(circle at 50% 35%,#fff 0,#e7eef2 70%);display:grid;place-items:center}.a3-q img{width:100%;height:250px;object-fit:contain}.a3-q>div{width:100%;height:100%}
.a3 section{border-top:1px solid #d8dee6;padding-top:.9rem;margin-top:.9rem}.a3 label{display:block;font-weight:700;margin:.5rem 0}.a3 label small{font-weight:500;color:#4d5a6e}
.a3 input{display:block;width:100%;min-height:44px;margin-top:.2rem;padding:.5rem .6rem;border:1px solid #8794a5;border-radius:10px;font:inherit;background:#fff;color:inherit}
.a3-l{display:flex;flex-wrap:wrap;gap:.5rem;align-items:end}.a3-l label{flex:1 1 200px;margin:0}.a3 button,.a3 a.b{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:.4rem .95rem;border:2px solid #14213d;border-radius:12px;background:#fff;color:#14213d;font-family:inherit;font-weight:700;font-size:.92rem;line-height:1.2;cursor:pointer;text-decoration:none}
.a3 button.p{background:#0a7d70;color:#fff}.a3 button:disabled{opacity:.5;cursor:wait}.a3 :focus-visible{outline:3px solid #e07a1f;outline-offset:2px}.a3-n{font-size:.86rem;color:#4d5a6e}.a3-e{min-height:1.4em;font-weight:700;color:#0a7d70}.a3-e.erro{color:#b3261e}
@media(max-width:560px){.a3-d{gap:.5rem}.a3-q,.a3-q img{height:170px}.a3-l label{flex-basis:100%}.a3-l button{flex:1 1 auto;padding:.4rem .6rem}}`;

/* abre a janela do material; aoMudar() roda depois que o modelo novo (ou o original) passa a valer */
export async function atualizarModelo(m, aoMudar = () => {}){
  if (!ehAdmin()) { alert("Entre como administrador para trocar o modelo."); return; }
  if (!document.getElementById("a3css")) { const s = document.createElement("style"); s.id = "a3css"; s.textContent = CSS; document.head.appendChild(s); }
  const d = document.createElement("dialog"); d.className = "a3"; d.setAttribute("aria-labelledby", "a3t"); document.body.appendChild(d);
  const $ = s => d.querySelector(s); let visor = null, novo = null, objeto = null, ocupado = false, tudo = null;
  const diz = (t, erro = false) => { const e = $(".a3-e"); if (e) { e.textContent = t; e.className = "a3-e" + (erro ? " erro" : ""); } };
  const com = async (fn) => { if (ocupado) return; ocupado = true; d.querySelectorAll("button:not(.x)").forEach(b => b.disabled = true);
    try { await fn(); } catch (e) { console.warn(e); diz(e.message || "Não foi possível concluir.", true); } finally { ocupado = false; d.querySelectorAll("button:not(.x)").forEach(b => b.disabled = false); } };
  const descartar = async () => { const a = novo; novo = objeto = null; if (a && !a.guardado) await api({ acao: "arquivo-excluir", id: a.id }).catch(() => {}); };
  const foto = new URL(encodeURI(m.imagem || "sem-foto.svg"), location.href).href;
  d.innerHTML = `<div class="a3-c"><h2 id="a3t">✨ Deixar mais real: ${esc(m.nome)}</h2><button type="button" class="x" aria-label="Fechar">✕</button></div><div class="a3-m">
    <div class="a3-d"><figure><div class="a3-q"><img src="${esc(foto)}" alt="Foto do material"></div><figcaption>Foto de referência</figcaption></figure><figure><div class="a3-q"><div id="a3v"></div></div><figcaption id="a3r">Modelo em uso</figcaption></figure></div>
    <p class="a3-e" role="status"></p><div id="a3p"></div></div>`;
  $(".x").onclick = () => d.close(); const calar = e => e.stopPropagation(); d.addEventListener("close", () => { window.removeEventListener("keydown", calar, true); if (visor) visor.destruir(); descartar(); d.remove(); }); d.showModal();
  window.addEventListener("keydown", calar, true);   // Esc e setas não mexem na ficha que está atrás
  visor = new Visor($("#a3v")); visor.mostrar(m.id);
  const alturaAtual = () => Math.round(visor.obj.userData.tamanho.y * 1000) / 10;

  async function inicio(){
    const modo = modoModelo(m), cena = /^estudio:/.test(m.modelo3d || "") ? tudo.cenas.find(c => "estudio:" + c.id === m.modelo3d) : null;
    $("#a3p").innerHTML = `
      ${cena ? `<section><h3>Modelo em uso: ${esc(cena.nome.replace(MARCA, ""))}</h3><p class="a3-n">${temModelo(m.id) ? "Você pode voltar ao modelo original do LABQUIM a qualquer momento." : "Sem ele, o material volta a ser montado a partir da foto."}</p><button type="button" id="a3o">↩️ Voltar ao modelo original</button></section>` : modo !== "original" ? `<p class="a3-n">Hoje este material é montado a partir da foto. Um modelo próprio fica bem mais real.</p>` : ""}
      <section><h3>📦 Usar um modelo pronto (.glb)</h3><p class="a3-n">Serve para modelos baixados, feitos no Blender ou digitalizados com o celular, de até 25 MB. <a href="https://sketchfab.com/search?features=downloadable&type=models&q=${encodeURIComponent(m.nome)}" target="_blank" rel="noopener">Procurar modelos para baixar no Sketchfab</a> (confira a licença de cada um).</p>
        <div class="a3-l"><label>Arquivo .glb<input type="file" id="a3a" accept=".glb,model/gltf-binary"></label><button type="button" class="p" id="a3b">Enviar e ver como fica</button></div></section>
      <section><h3>🤖 Gerar a partir da foto, por IA</h3>${tudo.ia ? `<p class="a3-n">A foto vai para o serviço externo Meshy, que cobra créditos da sua conta. Use uma foto só do objeto, sem pessoas e com fundo liso. Leva alguns minutos.</p>
        <div class="a3-l"><label>Outra foto <small>(sem escolher, vai a foto de referência)</small><input type="file" id="a3f" accept="image/*"></label><button type="button" class="p" id="a3i">Gerar modelo</button></div>`
        : `<p class="a3-n">Desligado. Para ligar, contrate o serviço <a href="https://www.meshy.ai" target="_blank" rel="noopener">Meshy</a> (pago) e coloque a chave <b>MESHY_CHAVE</b> no arquivo segredos.php do servidor.</p>`}</section>
      <section><h3>🧊 Montar no Estúdio 3D</h3><p class="a3-n">Combine peças, formas e modelos e ligue a cena a este material em “Publicar”.</p><a class="b" href="../3d/estudio.html?p=labquim&material=${esc(m.id)}">Abrir o Estúdio 3D</a></section>`;
    if ($("#a3o")) $("#a3o").onclick = () => com(async () => {
      if (!confirm("Voltar ao modelo original? Vale para todos os visitantes.")) return;
      await (cena.nome.endsWith(MARCA) ? api({ acao: "excluir", id: cena.id }) : api({ acao: "desligar", id: cena.id }));
      delete m.modelo3d; await pronto("Pronto: o modelo original voltou.");
    });
    $("#a3b").onclick = () => com(async () => {
      const f = $("#a3a").files[0]; if (!f) throw new Error("Escolha o arquivo .glb.");
      diz("Conferindo o arquivo…"); await previa(await enviarGlb(f, p => diz(`Enviando: ${p}%`)));
    });
    if ($("#a3i")) $("#a3i").onclick = () => com(async () => {
      const f = $("#a3f").files[0]; if (!confirm("A foto será enviada ao serviço externo Meshy e vai gastar créditos da sua conta. Continuar?")) return;
      diz("Enviando a foto…"); const { tarefa } = await api({ acao: "ia-criar", imagem: await fotoJpeg(f || foto) });
      for (let i = 0; i < 150 && d.open; i++) {
        const r = await api({ acao: "ia-ver", tarefa, nome: m.nome });
        if (r.estado === "pronto") { await previa({ ...r.arquivo, guardado: true }); return; }   // já foi pago: nunca é apagado
        if (r.estado === "falhou") throw new Error("O Meshy não conseguiu gerar o modelo. " + (r.motivo || "Tente uma foto mais nítida, com fundo liso."));
        diz(`Gerando o modelo: ${r.progresso || 0}%. Deixe esta janela aberta.`); await espera(8000);
      }
      if (d.open) throw new Error("O Meshy está demorando. Quando ficar pronto, o modelo pode ser buscado no Estúdio 3D.");
    });
  }
  async function pronto(txt){ await descartar(); tudo = await api(); visor.mostrar(m.id); $("#a3r").textContent = "Modelo em uso"; await inicio(); diz(txt); try { localStorage.removeItem("labquim_edicoes_v2"); } catch (e) {} aoMudar(); }

  async function previa(arquivo){
    novo = arquivo; const cm = +m.altura_cm || alturaAtual() || 20;
    objeto = { t: "glb", arq: arquivo.id, alt: 0.2, nome: m.nome, p: [0, 0, 0], r: [0, 0, 0], e: [1, 1, 1] };
    $("#a3p").innerHTML = `<section><h3>Compare com a foto e ajuste</h3><div class="a3-l"><label>Altura real, em cm<input type="number" id="a3h" min="0.5" max="300" step="0.1" value="${cm}"></label>
      <button type="button" data-g="1">↻ Girar de lado</button><button type="button" data-g="0">⤒ Tombar</button><button type="button" data-g="2">⟳ Inclinar</button></div>
      <label>Autoria e licença do modelo <small>(por exemplo: “Nome do autor, CC BY 4.0”)</small><input id="a3l" maxlength="200"></label>
      <div class="a3-l" style="margin-top:.8rem"><button type="button" class="p" id="a3s">✅ Usar este modelo</button><button type="button" id="a3x">Descartar</button></div>
      <p class="a3-n">Ao usar, ele passa a valer para todos no 3D, na RA, na RV e nos cartões QR.</p></section>`;
    $("#a3r").textContent = "Modelo novo (prévia)";
    const desenhar = async () => {
      const alvo = Math.min(300, Math.max(0.5, +$("#a3h").value || cm)) / 100;
      for (let i = 0; i < 2; i++) {   // mede, corrige a altura depois dos giros e desenha de novo
        const o = assentar(montarCena({ objetos: [objeto] }), m.id); await o.userData.pronto; const y = o.userData.tamanho.y;
        if (!(y > 0)) throw new Error("O modelo está vazio.");
        if (i || Math.abs(y - alvo) < 1e-5) { visor.mostrar(m.id, o); break; } objeto.alt = Math.min(5, Math.max(0.005, objeto.alt * alvo / y));
      }
      $("#a3r").textContent = "Modelo novo (prévia): " + visor.medida();
    };
    $("#a3h").onchange = () => desenhar().catch(e => diz(e.message, true));   // sem travar os botões: o toque que tirou o foco do campo ainda vale
    d.querySelectorAll("[data-g]").forEach(b => b.onclick = () => com(() => { const k = +b.dataset.g, G = Math.PI / 180, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...objeto.r.map(v => v * G)));
      q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(+(k === 0), +(k === 1), +(k === 2)), Math.PI / 2)); const e = new THREE.Euler().setFromQuaternion(q); objeto.r = [e.x, e.y, e.z].map(v => Math.round(v / G)); return desenhar(); }));
    $("#a3x").onclick = () => com(async () => { await descartar(); visor.mostrar(m.id); $("#a3r").textContent = "Modelo em uso"; await inicio(); diz("Modelo descartado. Nada mudou no site."); });
    $("#a3s").onclick = () => com(async () => {
      await desenhar(); const antes = tudo.cenas.find(c => c.material === m.id && c.nome.endsWith(MARCA)), { AMBIENTE } = await import("../../3d/js/palco.js?v=20261217a");
      const { cena } = await api({ acao: "salvar", id: antes ? antes.id : null, nome: m.nome.slice(0, 90) + MARCA, descricao: $("#a3l").value.trim(), projetos: [], material: m.id, publicado: true, capa: "", dados: { v: 1, objetos: [objeto], ...AMBIENTE } });
      novo.guardado = true; esquecerCena(cena.id); m.modelo3d = "estudio:" + cena.id; await pronto("Pronto: o modelo novo já vale para todos.");
    });
    await desenhar(); diz("Veja a prévia: gire o modelo e confira a altura.");
  }
  await com(async () => { diz("Carregando…"); tudo = await api(); await inicio(); diz(""); });
}
