/* =========================================================
   GeoMol Quest · Laboratório 3D (explorar moléculas)
   ========================================================= */
import { $, $$, esc, num, ler, baixar, msgErro, toast } from "./util.js";
import { lewisSvg } from "./lewis.js";
import { EL, tipoLigacao } from "./quimica.js";
import { SINONIMOS } from "./vsepr.js";
import { barraCaptura } from "../../captura.js?v=1";

/* 📸 Foto e ⏺️ Gravar de um visor 3D (só administrador) */
export const MARCA_CAP = "GeoMol Quest · GEPTEC/IFAL";
export const capturarVisor = (onde, visor, nome, video = () => null) =>
  barraCaptura(onde, () => ({ canvas: visor.renderer.domElement, video: video(), fundo: ["#22345f", "#14213D"] }), nome, { marca: MARCA_CAP });

const CHAVE_OP = "gm_visor_op";
export function opcoesSalvas(){ try { return JSON.parse(localStorage.getItem(CHAVE_OP) || "{}"); } catch (e) { return {}; } }
function salvarOpcoes(o){ try { localStorage.setItem(CHAVE_OP, JSON.stringify(o)); } catch (e) {} }

export function suporta3D(){
  try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; }
}

/* Barra de controles do visor (reaproveitada na RA e no construtor). */
export function controlesHtml({ animacao = true, exportar = true, ra = true } = {}){
  return `<div class="ctrl" role="group" aria-label="O que mostrar no modelo">
    <label class="tg"><input type="checkbox" data-op="pares"> Pares isolados</label>
    <label class="tg"><input type="checkbox" data-op="paresTerminais"> Pares dos ligantes</label>
    <label class="tg"><input type="checkbox" data-op="rotulos"> Rótulos</label>
    <label class="tg"><input type="checkbox" data-op="dipolo"> Polaridade</label>
    <label class="sel">Ângulos <select data-op="angulos"><option value="ambos">real e ideal</option><option value="medido">só o real</option><option value="ideal">só o ideal</option><option value="">ocultar</option></select></label>
    <label class="sel">Poliedro <select data-op="poliedro"><option value="nenhum">nenhum</option><option value="eletronico">geometria eletrônica</option><option value="molecular">geometria molecular</option></select></label>
    <label class="sel">Modelo <select data-op="estilo"><option value="bolas">bolas e varetas</option><option value="palitos">varetas</option><option value="espaco">preenchimento</option></select></label>
  </div>
  <div class="ctrl acoes">
    ${animacao ? `<button type="button" class="btn peq" data-acao="animar">🌀 Animar repulsão</button>
    <label class="sel">Velocidade <select data-acao-vel><option value="0.4">lenta</option><option value="1" selected>normal</option><option value="2.2">rápida</option></select></label>` : ""}
    <button type="button" class="btn peq" data-acao="vista">↺ Vista inicial</button>
    <button type="button" class="btn peq" data-acao="ouvir">🔊 Ouvir descrição</button>
    ${ra ? `<a class="btn peq" data-acao="ra" href="#/ra">🕶️ Ver em RA</a> <a class="btn peq" data-acao="rv" href="#/rv">🥽 Ver em RV</a>` : ""}
    ${exportar ? `<button type="button" class="btn peq" data-acao="glb" title="Modelo 3D para outros programas">⬇️ GLB</button>
    <button type="button" class="btn peq" data-acao="stl" title="Arquivo para impressão 3D (escala 1 Å = 10 mm)">🖨️ STL</button>` : ""}
  </div>
  <p class="legenda-anim" aria-live="polite" hidden></p>
  <p class="atalhos dica">Arraste para girar, use dois dedos ou a roda para aproximar. Teclado: clique no modelo e use as setas, + e −, R para reiniciar.</p>`;
}

/* Liga os controles a um visor. */
export function ligarControles(raiz, visor, { G, aoMudar } = {}){
  const op = { ...visor.opcoes, ...opcoesSalvas() };
  visor.definir(op);
  $$("[data-op]", raiz).forEach(inp => {
    const k = inp.dataset.op;
    if (inp.type === "checkbox") inp.checked = !!op[k]; else inp.value = op[k] || "";
    inp.addEventListener("change", () => {
      const val = inp.type === "checkbox" ? inp.checked : (inp.value || false);
      visor.definir({ [k]: val });
      salvarOpcoes({ ...opcoesSalvas(), [k]: val });
      if (aoMudar) aoMudar(k, val);
    });
  });
  const leg = $(".legenda-anim", raiz);
  const btnAnim = $("[data-acao=animar]", raiz);
  if (btnAnim) btnAnim.addEventListener("click", () => {
    if (visor.anim) { visor.pararAnimacao(); btnAnim.textContent = "🌀 Animar repulsão"; leg.hidden = true; return; }
    leg.hidden = false;
    btnAnim.textContent = "⏹ Parar animação";
    visor.animarRepulsao({
      velocidade: +($("[data-acao-vel]", raiz)?.value || 1),
      aoLegenda: t => { leg.textContent = t; },
      aoFim: () => {
        btnAnim.textContent = "🔁 Repetir animação";
        if (G) G.registrar("animacao");
        setTimeout(() => { if (!visor.anim) { visor.reconstruir(); } }, 2600);
      }
    });
  });
  $("[data-acao=vista]", raiz)?.addEventListener("click", () => { visor.pivo.rotation.set(0, 0, 0); visor.enquadrar(); });
  $("[data-acao=ouvir]", raiz)?.addEventListener("click", async () => { const { descricao } = await import("./visor3d.js"); ler(descricao(visor.mol)); });
  $("[data-acao=glb]", raiz)?.addEventListener("click", async () => {
    try { baixar(await visor.exportarGLB(), `${visor.mol.id || "molecula"}.glb`); toast("⬇️ Modelo GLB baixado.", "ok"); } catch (e) { msgErro(e); }
  });
  $("[data-acao=stl]", raiz)?.addEventListener("click", () => {
    try { baixar(visor.exportarSTL(10), `${visor.mol.id || "molecula"}.stl`); toast("🖨️ STL baixado (1 Å = 10 mm; os pares isolados não vão para a impressão).", "ok", 6000); } catch (e) { msgErro(e); }
  });
}

/* ---------- ficha científica ---------- */
const nomeGeo = g => g ? g.nome : "—";
function linhasPolaridade(mol){
  const vistos = new Set(), out = [];
  mol.ligacoes.forEach(l => {
    const a = mol.atomos[l.a].el, b = mol.atomos[l.b].el, k = [a, b].sort().join("–");
    if (vistos.has(k)) return; vistos.add(k);
    const d = Math.abs((EL[a]?.en ?? 0) - (EL[b]?.en ?? 0));
    out.push(`<li><b>${esc(a)}–${esc(b)}</b>: Δχ = ${num(d, 2)} → ligação ${tipoLigacao(d)}</li>`);
  });
  return out.join("");
}
export function fichaHtml(mol, D, nivel){
  const sup = nivel === "superior";
  const c = mol.centros[0];
  const centralEl = mol.atomos[c.atomo].el;
  const refs = (mol.referencias || []).map(k => (D.refs && (D.refs[k] || (Array.isArray(D.refs) && D.refs.find(r => r.id === k)?.texto))) || k);
  const pol = mol.polaridade || {};
  const sin = id => (SINONIMOS[id] || []).length ? ` <small class="sin">(também: ${SINONIMOS[id].join(", ")})</small>` : "";
  const contagem = mol.multicentro
    ? `<table class="tab"><thead><tr><th>Centro</th><th>AXE</th><th>Regiões</th><th>Forma em volta</th></tr></thead><tbody>
       ${mol.centros.map(cc => `<tr><td>${esc(mol.atomos[cc.atomo].el)}</td><td>${cc.axeHtml}</td><td>${cc.D}</td><td>${esc(cc.geo_molecular.nome)}</td></tr>`).join("")}</tbody></table>
       <p class="dica">Moléculas com mais de um átomo central: aplique o VSEPR a cada centro separadamente.</p>`
    : `<dl class="cont">
        <div><dt>Átomo central</dt><dd>${esc(centralEl)} <small>${esc(EL[centralEl]?.nome || "")}</small></dd></div>
        <div><dt>Regiões de elétrons</dt><dd>${mol.dominios}</dd></div>
        <div><dt>Pares ligantes (átomos ligados)</dt><dd>${mol.pares_ligantes}</dd></div>
        <div><dt>Pares isolados no central</dt><dd>${mol.pares_isolados_central}${mol.eletron_desemparelhado ? " + 1 elétron desemparelhado" : ""}</dd></div>
        <div><dt>Notação</dt><dd class="axe">${mol.axeHtml}</dd></div>
      </dl>`;
  return `
  <header class="ficha-cab">
    <p class="formula-g">${esc(mol.formula)}</p>
    <h2>${esc(mol.nome)}</h2>
    ${mol.carga ? `<p class="tag">Íon com carga ${mol.carga > 0 ? "+" : "−"}${Math.abs(mol.carga) > 1 ? Math.abs(mol.carga) : ""}</p>` : ""}
  </header>
  <section class="cartao"><h3>Estrutura de Lewis</h3>${lewisSvg(mol, { tamanho: 250 })}
    ${mol.ressonancia ? `<p class="dica">🔁 Há <b>ressonância</b>: a ligação dupla se distribui entre ${mol.atomos.length - 1 > 2 ? "as" : "as duas"} posições. No 3D, a linha tracejada mostra a ligação parcial (ordem média ${num(mol.ligacoes.find(l => l.ordem_media)?.ordem_media ?? 1.5, 2)}).</p>` : ""}
    ${mol.lewis.obs ? `<p class="dica">${esc(mol.lewis.obs)}</p>` : ""}
    ${sup && mol.atomos.some(a => a.fc) ? `<p class="dica">Cargas formais: ${mol.atomos.map((a, i) => a.fc ? `${esc(a.el)}${i ? "" : " (central)"} ${a.fc > 0 ? "+" : "−"}${Math.abs(a.fc)}` : "").filter(Boolean).join(" · ")}. A soma é igual à carga da espécie.</p>` : ""}
  </section>
  <section class="cartao"><h3>Contagem VSEPR</h3>${contagem}</section>
  ${mol.multicentro ? "" : `<section class="cartao geos">
    <div class="geo-el"><h4>Geometria eletrônica</h4><p class="geo-n">${esc(nomeGeo(mol.geo_eletronica))}${mol.geo_eletronica ? sin(mol.geo_eletronica.id) : ""}</p>
      <p class="dica">Arranjo de <b>todas</b> as ${mol.dominios} regiões de elétrons (ligações e pares isolados).</p></div>
    <div class="geo-mol"><h4>Geometria molecular</h4><p class="geo-n">${esc(nomeGeo(mol.geo_molecular))}${sin(mol.geo_molecular.id)}</p>
      <p class="dica">Só a posição dos <b>átomos</b>. ${mol.pares_isolados_central ? "Os pares isolados ocupam espaço, mas não entram no nome da forma." : "Sem pares isolados no central: as duas geometrias coincidem."}</p></div>
  </section>`}
  <section class="cartao"><h3>Ângulos de ligação</h3>
    <table class="tab"><thead><tr><th>Ângulo</th><th>Ideal (modelo)</th><th>Real (medido)</th></tr></thead><tbody>
    ${(mol.angulos || []).map(a => `<tr><td>${esc(a.rotulo)}</td><td>${num(a.ideal, 1)}°</td><td>${a.experimental != null ? num(a.experimental, 1) + "°" : "—"}${a.fonte ? ` <small>${esc(a.fonte)}</small>` : ""}</td></tr>`).join("")}
    </tbody></table>
    ${(mol.angulos || []).some(a => a.experimental != null && a.experimental < a.ideal - 0.5) ? `<p class="dica">O ângulo real é <b>menor</b> que o ideal porque os pares isolados (ou ligações múltiplas) repelem mais e “empurram” os átomos.</p>` : ""}
  </section>
  <section class="cartao"><h3>Polaridade</h3>
    <p class="pol ${pol.polar === true ? "polar" : pol.polar === false ? "apolar" : ""}">${pol.polar === null || pol.polar === undefined ? "Íon: a classificação de molécula polar/apolar não se aplica." : pol.polar ? "Molécula <b>polar</b>" : "Molécula <b>apolar</b>"}
      ${pol.dipolo_D != null ? ` · μ = ${num(pol.dipolo_D, 2)} D <small>${esc(pol.fonte || "")}</small>` : ""}</p>
    <ul class="lst">${linhasPolaridade(mol)}</ul>
    <p class="dica">Ligação polar não significa molécula polar: ${pol.polar === false ? "aqui a forma simétrica faz os dipolos das ligações se anularem." : "a forma decide se os dipolos se somam ou se cancelam."}</p>
  </section>
  <section class="cartao"><h3>Por que essa forma?</h3><p>${esc(mol.detalhe || "")}</p>
    ${mol.cotidiano ? `<p class="cot">🌍 <b>No dia a dia:</b> ${esc(mol.cotidiano)}</p>` : ""}
    ${sup ? `<p class="dica">⚠️ <b>Limites do modelo:</b> o VSEPR prevê formas e tendências de ângulos, mas não dá valores exatos nem descreve a energia das ligações; para isso usam-se a teoria da ligação de valência e a dos orbitais moleculares.</p>` : ""}
  </section>
  <section class="cartao refs"><h3>Fontes</h3><ul class="lst">${refs.map(r => `<li>${esc(r)}</li>`).join("")}</ul>
    ${mol.pdf ? `<p class="dica">Material de apoio: ${esc(mol.pdf)}.</p>` : ""}</section>`;
}

/* ---------- página ---------- */
export async function montar(el, ctx, params){
  const { D, S, G } = ctx;
  const tem3D = suporta3D();
  el.innerHTML = `
  <div class="tit-linha"><h1>🧪 Laboratório 3D</h1><p class="sub">Explore ${D.moleculas.length} moléculas e íons. Ligue e desligue pares isolados, ângulos, poliedros e polaridade.</p></div>
  <div class="lab">
    <aside class="lab-lista" aria-label="Lista de moléculas">
      <label class="busca"><span class="sr">Buscar molécula</span><input type="search" id="lbBusca" placeholder="Buscar: H₂O, amônia, gangorra…" autocomplete="off"></label>
      <label class="sel bloco">Geometria <select id="lbGeo"><option value="">todas</option>${D.geometrias.map(g => `<option value="${g.id}">${esc(g.nome)}</option>`).join("")}</select></label>
      ${S.nivel === "medio" ? `<label class="tg"><input type="checkbox" id="lbTodas"> Mostrar também as do Ensino Superior</label>` : ""}
      <ul id="lbItens" class="mol-itens"></ul>
    </aside>
    <section class="lab-visor">
      ${tem3D ? `<div class="visor" id="lbVisor"></div>` : `<div class="visor sem3d"><p>Seu navegador não mostra 3D (WebGL indisponível). Use a descrição em texto e a estrutura de Lewis ao lado.</p></div>`}
      <div id="lbCtrl">${tem3D ? controlesHtml() : ""}</div>
      <details class="desc-txt"><summary>📝 Descrição em texto do modelo</summary><p id="lbDesc"></p></details>
    </section>
    <article class="lab-ficha" id="lbFicha" aria-live="polite"></article>
  </div>`;

  let visor = null, cap = null;
  if (tem3D) {
    const { Visor } = await import("./visor3d.js");
    visor = new Visor($("#lbVisor"));
    cap = capturarVisor($("#lbVisor"), visor, () => `geomol-${atual}-3d`);
    ligarControles($("#lbCtrl"), visor, { G });
  }
  const { descricao } = await import("./visor3d.js");

  const filtrar = () => {
    const q = $("#lbBusca").value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const geo = $("#lbGeo").value, todas = !$("#lbTodas") || $("#lbTodas").checked;
    const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[₀-₉]/g, d => "0123456789"["₀₁₂₃₄₅₆₇₈₉".indexOf(d)]);
    const lista = D.moleculas.filter(m =>
      (todas || m.destaque_medio) && (!geo || m.geo_molecular.id === geo || (m.centros || []).some(c => c.geo_molecular.id === geo)) &&
      (!q || norm(m.formula + " " + m.nome + " " + m.geo_molecular.nome + " " + m.id).includes(norm(q))));
    $("#lbItens").innerHTML = lista.length ? lista.map(m => `<li><a href="#/laboratorio/${encodeURIComponent(m.id)}" data-id="${esc(m.id)}" ${m.id === atual ? 'aria-current="true"' : ""}>
      <b class="formula">${esc(m.formula)}</b><span>${esc(m.nome)}</span><small>${esc(m.multicentro ? "vários centros" : m.geo_molecular.nome)}${G.s.exploradas.includes(m.id) ? " · ✓" : ""}</small></a></li>`).join("")
      : `<li class="vazio">Nenhuma molécula encontrada.</li>`;
  };
  let atual = params[0] && ctx.molecula(params[0]) ? params[0] : "h2o";
  let timer = null;
  const mostrar = id => {
    const mol = ctx.molecula(id); if (!mol) return;
    atual = id;
    $("#lbFicha").innerHTML = fichaHtml(mol, D, S.nivel);
    $("#lbDesc").textContent = descricao(mol);
    if (visor) { visor.mostrar(mol); visor.enquadrar(); const ra = $("[data-acao=ra]", el); if (ra) ra.href = "#/ra/" + encodeURIComponent(id); const rv = $("[data-acao=rv]", el); if (rv) rv.href = "#/rv/" + encodeURIComponent(id); }
    $$("#lbItens a").forEach(a => a.toggleAttribute("aria-current", a.dataset.id === id));
    clearTimeout(timer);
    timer = setTimeout(() => { G.registrar("explorar", { id }); filtrar(); }, 2500);
  };
  $("#lbBusca").addEventListener("input", filtrar);
  $("#lbGeo").addEventListener("change", filtrar);
  $("#lbTodas")?.addEventListener("change", filtrar);
  $("#lbItens").addEventListener("click", e => {
    const a = e.target.closest("a[data-id]"); if (!a) return;
    e.preventDefault();
    history.replaceState(null, "", "#/laboratorio/" + a.dataset.id);
    mostrar(a.dataset.id);
    if (matchMedia("(max-width: 900px)").matches) $(".lab-visor").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  filtrar();
  mostrar(atual);
  const aoSessao = () => { $("#lbFicha").innerHTML = fichaHtml(ctx.molecula(atual), D, S.nivel); };
  document.addEventListener("gm:sessao", aoSessao);
  return { desmontar(){ clearTimeout(timer); document.removeEventListener("gm:sessao", aoSessao); if (cap) cap.remover(); if (visor) visor.destruir(); } };
}
