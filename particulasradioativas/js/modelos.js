/* RadioLab 3D · Modelos 3D (V5.0, seção 18 do prompt)
   Os quatro estilos de visualização (esferas, esquemático, transformação, antes e depois), a comparação entre
   dois núcleos quaisquer e o Nuclídeo em 3D. Cada cena tem RA, RV, desenho 2D e descrição em texto (palco3d.js).
   Endereços: #/modelos/<id>/<estilo> e #/modelos/comparar/<id A>/<id B>. */
import { esc } from "../../geometriamolecular/js/util.js";

export const ESTILOS = [["esferas", "⚛ Esferas"], ["esquema", "🧱 Esquemático"], ["transf", "➡ Transformação"], ["antesdepois", "⚖ Antes e depois"]];
const AVISO = "Os modelos são representações didáticas: não são imagens reais do núcleo e não reproduzem a escala nem a estrutura quântica. Prótons em vermelho e nêutrons em azul, com o nome escrito no toque e na legenda.";

/* a lista de nuclídeos agrupada por série, para os seletores */
export function opcoesNuclideos(D, sel){
  const usados = new Set(), grupos = D.series.map(s => { const l = s.membros.map(id => D.porId.get(id)).filter(n => n && !usados.has(n.id)); l.forEach(n => usados.add(n.id)); return [s.nome, l]; });
  grupos.push(["Outros exemplos (cotidiano)", D.nuclideos.filter(n => !usados.has(n.id))]);
  return grupos.filter(g => g[1].length).map(([t, l]) => `<optgroup label="${esc(t)}">${l.map(n => `<option value="${n.id}"${n.id === sel ? " selected" : ""}>${esc(n.nome)}${n.estavel ? " (estável)" : ""}</option>`).join("")}</optgroup>`).join("");
}

export function montar(el, ctx, params = []){
  const D = ctx.D, palcos = [], ehAdmin = () => !!(ctx.admin && ctx.admin());
  const comparar = params[0] === "comparar";
  let id = !comparar && D.porId.has(params[0]) ? params[0] : "u-238", estilo = ESTILOS.some(e => e[0] === params[1]) ? params[1] : "esferas";
  let ca = comparar && D.porId.has(params[1]) ? params[1] : "u-238", cb = comparar && D.porId.has(params[2]) ? params[2] : "u-235";
  el.innerHTML = `
  <div class="cab"><h1>Modelos 3D</h1><p>O núcleo em quatro estilos de visualização, a comparação entre dois núcleos e o Nuclídeo em 3D. Gire com o dedo ou o mouse, aproxime com dois dedos ou a roda, mova arrastando com dois dedos ou o botão direito, e toque num próton ou nêutron para identificá-lo. Cada cena abre em RA e RV.</p></div>
  <p class="dica" id="md-aviso">${esc(AVISO)}</p>
  <section class="painel md-esc">
    <label class="md-l">Núcleo <select id="md-n">${opcoesNuclideos(D, id)}</select></label>
    <div class="md-est" role="group" aria-label="Estilo de visualização">${ESTILOS.map(([k, t]) => `<button type="button" class="btn peq" data-e="${k}" aria-pressed="${k === estilo}">${t}</button>`).join("")}</div>
    <p class="mini" id="md-info" aria-live="polite"></p>
  </section>
  <div class="c3d-slot" id="md-p"></div>
  <h2 id="md-comp">Comparar dois núcleos</h2>
  <section class="painel md-esc">
    <label class="md-l">Primeiro <select id="md-a">${opcoesNuclideos(D, ca)}</select></label>
    <label class="md-l">Segundo <select id="md-b">${opcoesNuclideos(D, cb)}</select></label>
    <p class="mini">Exemplos: U-238 e U-235 (isótopos, mesmo Z); Pb-214 e Bi-214 (isóbaros, mesmo A).</p>
  </section>
  <div class="c3d-slot" id="md-c"></div>
  <h2>O Nuclídeo em 3D</h2>
  <div class="c3d-slot" id="md-m"></div>
  <section class="painel" id="md-adm" hidden><h2>Administração</h2>
    <p>Os núcleos da base também estão no <a href="../3d/estudio.html">Estúdio 3D</a> (aba Núcleos), para montar cenas com equipamentos, textos e imagens e direcioná-las ao RadioLab.
    Cartões, infográficos e carrosséis para divulgação ficam em <a href="#/divulgar">Divulgação</a>. Foto e gravação (até 3 minutos, horizontal ou vertical) ficam no alto de cada cena.</p></section>`;
  const $ = q => el.querySelector(q);
  $("#md-adm").hidden = !ehAdmin();
  const endereco = () => history.replaceState(null, "", comparar ? `#/modelos/comparar/${ca}/${cb}` : `#/modelos/${id}/${estilo}`);
  function itensPrincipal(C){
    const n = D.porId.get(id), modos = C.decaiveisDe(D, n);
    if (estilo === "esferas" || estilo === "esquema") return [{ rot: n.nome, f: C.cNucleo, a: { D, id, estilo: estilo === "esquema" ? "blocos" : "bolas" } }];
    if (estilo === "transf") return (modos.length ? modos : [{ tipo: "gama", rotulo: "γ (ilustração)" }]).map(m => ({ rot: `${m.rotulo}${m.pct != null ? ` · ${String(m.pct).replace(".", ",")} %` : ""}`, f: C.cTransformacao, a: { D, id, tipo: m.tipo } }));
    return (modos.length ? modos : []).map(m => ({ rot: `${m.rotulo}: antes e depois`, f: C.cComparar, a: { D, a: n, b: C.produtoDe(D, n, m) } }));
  }
  function info(){
    const n = D.porId.get(id), modos = (n.modos || []).filter(m => m.tipo !== "gama");
    $("#md-info").textContent = `${n.nome}: ${n.Z} prótons e ${n.N} nêutrons (A = ${n.A}). ${n.estavel ? "É estável: não tem transformação nem antes e depois." : `Modos na base: ${modos.map(m => m.rotulo).join(", ") || "nenhum"}.`}`;
    el.querySelectorAll("[data-e]").forEach(b => { const vazio = n.estavel && (b.dataset.e === "antesdepois"); b.disabled = vazio; b.setAttribute("aria-pressed", String(b.dataset.e === estilo)); });
  }
  import("./cenas3d.js").then(async C => {
    const { montarCena } = await import("./palco3d.js");
    if (!el.isConnected) return;
    if (D.porId.get(id).estavel && estilo === "antesdepois") estilo = "esferas";
    const principal = montarCena($("#md-p"), { titulo: "Modelo 3D do núcleo", itens: itensPrincipal(C) });
    palcos.push(principal);
    const trocar = () => { if (D.porId.get(id).estavel && estilo === "antesdepois") estilo = "esferas"; info(); principal.trocar(itensPrincipal(C)); if (!comparar) endereco(); };
    $("#md-n").onchange = e => { id = e.target.value; trocar(); };
    el.querySelectorAll("[data-e]").forEach(b => b.onclick = () => { estilo = b.dataset.e; trocar(); });
    const comp = montarCena($("#md-c"), { titulo: "Comparar dois núcleos", itens: [{ rot: "Comparação", f: C.cComparar, a: { D, a: ca, b: cb } }] });
    palcos.push(comp);
    const trocarC = () => { comp.trocar([{ rot: "Comparação", f: C.cComparar, a: { D, a: ca, b: cb } }]); if (comparar) endereco(); };
    $("#md-a").onchange = e => { ca = e.target.value; trocarC(); };
    $("#md-b").onchange = e => { cb = e.target.value; trocarC(); };
    palcos.push(montarCena($("#md-m"), { titulo: "Nuclídeo, o mediador", itens: [{ rot: "Nuclídeo", f: C.cMascote, a: {} }] }));
    info();
    if (comparar) $("#md-comp").scrollIntoView();
  }).catch(e => el.querySelectorAll(".c3d-slot").forEach(s => { s.innerHTML = `<p class="vazio">O 3D não carregou neste aparelho (${esc(e.message)}).</p>`; }));
  const login = () => { $("#md-adm").hidden = !ehAdmin(); };
  document.addEventListener("geptec:login", login);
  return { desmontar(){ document.removeEventListener("geptec:login", login); palcos.forEach(p => p.destruir()); } };
}
