/* =========================================================
   GeoMol Quest · Biblioteca das 12 geometrias + comparação
   ========================================================= */
import { $, $$, esc } from "./util.js";
import { controlesHtml, ligarControles, suporta3D } from "./lab.js";
import { capturarVisor } from "./captura-gm.js?v=3";
import { v, angulosRepresentativos, SINONIMOS } from "./vsepr.js";

/* Miniatura em SVG (projeção simples) — não gasta contexto WebGL. */
export function miniatura(tipo, { tam = 96 } = {}){
  const ry = 28 * Math.PI / 180, rx = -16 * Math.PI / 180;
  const proj = p => {
    let [x, y, z] = p;
    [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
    [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
    return [50 + x * 34, 50 - y * 34, z];
  };
  const itens = [
    ...tipo.ligantes.map(d => ({ t: "L", p: proj(v.norm(d)) })),
    ...tipo.pares.map(d => ({ t: "E", p: proj(v.mul(v.norm(d), 0.62)) }))
  ].sort((a, b) => a.p[2] - b.p[2]);
  const c = proj([0, 0, 0]);
  const atras = itens.filter(i => i.p[2] < 0), frente = itens.filter(i => i.p[2] >= 0);
  const desenhar = i => i.t === "L"
    ? `<line x1="${c[0]}" y1="${c[1]}" x2="${i.p[0].toFixed(1)}" y2="${i.p[1].toFixed(1)}" class="mv-l"/><circle cx="${i.p[0].toFixed(1)}" cy="${i.p[1].toFixed(1)}" r="${(8 + i.p[2] * 1.5).toFixed(1)}" class="mv-x"/>`
    : `<ellipse cx="${((c[0] + i.p[0]) / 2 + (i.p[0] - c[0]) * 0.25).toFixed(1)}" cy="${((c[1] + i.p[1]) / 2 + (i.p[1] - c[1]) * 0.25).toFixed(1)}" rx="9" ry="6" class="mv-e" transform="rotate(${(Math.atan2(i.p[1] - c[1], i.p[0] - c[0]) * 180 / Math.PI).toFixed(0)} ${((c[0] + i.p[0]) / 2 + (i.p[0] - c[0]) * 0.25).toFixed(1)} ${((c[1] + i.p[1]) / 2 + (i.p[1] - c[1]) * 0.25).toFixed(1)})"/>`;
  return `<svg viewBox="0 0 100 100" width="${tam}" height="${tam}" class="mini-geo" aria-hidden="true">
    ${atras.map(desenhar).join("")}<circle cx="${c[0]}" cy="${c[1]}" r="10" class="mv-a"/>${frente.map(desenhar).join("")}</svg>`;
}

function angulosTipo(t){
  const r = angulosRepresentativos(t.ligantes);
  return r.length ? r.map(a => Math.round(a.valor * 10) / 10 + "°").join(", ") : "—";
}

export async function montar(el, ctx, params){
  const { D, G } = ctx;
  const tem3D = suporta3D();
  let selId = params[0] && D.geometrias.find(g => g.id === params[0]) ? params[0] : "tetraedrica";
  let tipoIdx = 0, comparando = false;
  el.innerHTML = `
  <div class="tit-linha"><h1>📐 Biblioteca de geometrias</h1>
    <p class="sub">As 12 formas do modelo VSEPR. A forma molecular depende só da posição dos <b>átomos</b>; os pares isolados (E) mudam a forma sem aparecer no nome.</p></div>
  <div class="geo-grade" id="bgGrade" role="list"></div>
  <div class="bib">
    <section class="painel bib-detalhe" id="bgDet"></section>
    <section class="bib-visor">
      <div class="bib-abas" role="tablist"><button type="button" role="tab" id="bgUm" aria-selected="true">Uma geometria</button><button type="button" role="tab" id="bgDois" aria-selected="false">⚖️ Comparar duas</button></div>
      <div id="bgUnico">${tem3D ? `<div class="visor" id="bgVisor"></div><div id="bgCtrl">${controlesHtml({ exportar: true, ra: false })}</div>` : `<p class="sem3d">3D indisponível neste navegador. As miniaturas e a tabela mostram as mesmas informações.</p>`}</div>
      <div id="bgComp" hidden>
        <div class="comp-sel">
          <label class="sel">A <select id="bgA"></select></label><label class="sel">B <select id="bgB"></select></label>
        </div>
        <div class="comp-visores">${tem3D ? `<div class="visor peq" id="bgVA"></div><div class="visor peq" id="bgVB"></div>` : ""}</div>
        <div id="bgTab"></div>
      </div>
    </section>
  </div>`;

  const opts = D.geometrias.map(g => g.tipos.map((t, i) => `<option value="${g.id}|${i}">${esc(g.nome)} (${esc(t.axe)})</option>`).join("")).join("");
  $("#bgA").innerHTML = opts; $("#bgB").innerHTML = opts;
  $("#bgA").value = "tetraedrica|0"; $("#bgB").value = "piramidal_trigonal|0";

  const { Visor, molDeTipo } = await import("./visor3d.js");
  let visor = null, vA = null, vB = null, cap = null, capAB = [];
  if (tem3D) { visor = new Visor($("#bgVisor"), { autoGirar: true }); ligarControles($("#bgCtrl"), visor, { G }); cap = capturarVisor($("#bgVisor"), visor, () => "geomol-geometria-3d"); }

  $("#bgGrade").innerHTML = D.geometrias.map(g => `<button type="button" role="listitem" class="geo-card" data-id="${g.id}">
    ${miniatura(g.tipos[0])}<b>${esc(g.nome)}</b><small>${g.tipos.map(t => esc(t.axe)).join(" · ")}</small>${G.s.geometrias.includes(g.id) ? '<span class="visto" title="Já estudada">✓</span>' : ""}</button>`).join("");

  const detalhe = () => {
    const g = D.geometrias.find(x => x.id === selId), t = g.tipos[tipoIdx];
    $$(".geo-card", el).forEach(b => b.setAttribute("aria-pressed", b.dataset.id === selId ? "true" : "false"));
    $("#bgDet").innerHTML = `
      <h2>${miniatura(t, { tam: 64 })} ${esc(g.nome)}</h2>
      ${(SINONIMOS[g.id] || []).length ? `<p class="dica">Também chamada de: ${SINONIMOS[g.id].map(esc).join(", ")}.</p>` : ""}
      ${g.tipos.length > 1 ? `<div class="tipos" role="group" aria-label="Fórmulas AXE com esta forma">${g.tipos.map((x, i) => `<button type="button" class="chip" data-t="${i}" aria-pressed="${i === tipoIdx}">${esc(x.axe)}</button>`).join("")}</div>` : ""}
      <p>${esc(g.texto)}</p>
      <dl class="cont">
        <div><dt>Notação</dt><dd class="axe">${t.axeHtml}</dd></div>
        <div><dt>Átomos ligados (X)</dt><dd>${t.n}</dd></div>
        <div><dt>Pares isolados (E)</dt><dd>${t.E}</dd></div>
        <div><dt>Regiões de elétrons</dt><dd>${t.n + t.E}</dd></div>
        <div><dt>Geometria eletrônica</dt><dd>${esc(t.geo_eletronica ? t.geo_eletronica.nome : "—")}</dd></div>
        <div><dt>Ângulos ideais</dt><dd>${esc((t.angulos_ideais || []).join(", "))}</dd></div>
      </dl>
      ${t.E ? `<p class="dica">🔎 Diferença importante: os ${t.n + t.E} pares se arrumam numa forma ${esc((t.geo_eletronica?.nome || "").toLowerCase())} (geometria eletrônica), mas, como ${t.E} ${t.E > 1 ? "são pares isolados" : "é par isolado"}, a forma dos átomos é ${esc(g.nome.toLowerCase())}.</p>` : `<p class="dica">Sem pares isolados: a geometria eletrônica e a molecular têm o mesmo nome.</p>`}
      <h3>Exemplos no laboratório</h3>
      <p class="chips-rapidos">${g.exemplos.map(id => ctx.molecula(id)).filter(Boolean).filter(m => m.centros.some(c => c.n === t.n && c.E + (c.radical || 0) === t.E) || g.tipos.length === 1)
        .map(m => `<a class="chip" href="#/laboratorio/${encodeURIComponent(m.id)}">${esc(m.formula)}</a>`).join("") || "—"}</p>`;
    $$("[data-t]", $("#bgDet")).forEach(b => b.addEventListener("click", () => { tipoIdx = +b.dataset.t; detalhe(); }));
    if (visor) { visor.mostrar(molDeTipo(t, { nomeForma: g.nome })); visor.enquadrar(); }
    G.registrar("geometria", { id: g.id });
  };
  $("#bgGrade").addEventListener("click", e => {
    const b = e.target.closest(".geo-card"); if (!b) return;
    selId = b.dataset.id; tipoIdx = 0;
    history.replaceState(null, "", "#/biblioteca/" + selId);
    if (comparando) $("#bgUm").click();
    detalhe();
    if (matchMedia("(max-width: 900px)").matches) $("#bgDet").scrollIntoView({ behavior: "smooth" });
  });

  const tipoDe = val => { const [id, i] = val.split("|"); const g = D.geometrias.find(x => x.id === id); return { g, t: g.tipos[+i] }; };
  const comparar = () => {
    const A = tipoDe($("#bgA").value), B = tipoDe($("#bgB").value);
    if (tem3D) {
      if (!vA) { vA = new Visor($("#bgVA"), { autoGirar: true }); vB = new Visor($("#bgVB"), { autoGirar: true }); capAB = [["#bgVA", vA], ["#bgVB", vB]].map(([s, v]) => capturarVisor($(s), v, () => "geomol-comparacao-3d")); }
      const op = { ...visor.opcoes }; vA.definir(op); vB.definir(op);
      vA.mostrar(molDeTipo(A.t, { nomeForma: A.g.nome })); vA.enquadrar(); vB.mostrar(molDeTipo(B.t, { nomeForma: B.g.nome })); vB.enquadrar();
    }
    const linha = (rot, fa, fb) => { const a = fa(A), b = fb ? fb(B) : fa(B); return `<tr class="${a !== b ? "dif" : ""}"><th scope="row">${rot}</th><td>${a}</td><td>${b}</td></tr>`; };
    $("#bgTab").innerHTML = `<table class="tab comp"><thead><tr><th></th><th>A: ${esc(A.g.nome)}</th><th>B: ${esc(B.g.nome)}</th></tr></thead><tbody>
      ${linha("Notação", x => x.t.axe)}
      ${linha("Átomos ligados", x => String(x.t.n))}
      ${linha("Pares isolados", x => String(x.t.E))}
      ${linha("Regiões de elétrons", x => String(x.t.n + x.t.E))}
      ${linha("Geometria eletrônica", x => x.t.geo_eletronica ? x.t.geo_eletronica.nome : "—")}
      ${linha("Geometria molecular", x => x.g.nome)}
      ${linha("Ângulos ideais", x => (x.t.angulos_ideais || []).join(", "))}
      ${linha("Ângulos no modelo", x => angulosTipo(x.t))}
      ${linha("Exemplos", x => x.g.exemplos.slice(0, 3).map(id => ctx.molecula(id)?.formula).filter(Boolean).join(", "))}
      </tbody></table>
      <p class="dica">As linhas destacadas mostram o que muda. ${A.t.n + A.t.E === B.t.n + B.t.E ? "As duas têm o mesmo número de regiões: a mesma geometria eletrônica. A diferença está nos pares isolados." : ""}</p>`;
  };
  ["bgA", "bgB"].forEach(id => $("#" + id).addEventListener("change", () => { comparar(); G.registrar("comparar"); }));
  $("#bgUm").addEventListener("click", () => { comparando = false; $("#bgUm").setAttribute("aria-selected", "true"); $("#bgDois").setAttribute("aria-selected", "false"); $("#bgUnico").hidden = false; $("#bgComp").hidden = true; });
  $("#bgDois").addEventListener("click", () => {
    comparando = true; $("#bgUm").setAttribute("aria-selected", "false"); $("#bgDois").setAttribute("aria-selected", "true");
    $("#bgUnico").hidden = true; $("#bgComp").hidden = false;
    $("#bgA").value = selId + "|" + tipoIdx;
    comparar(); G.registrar("comparar");
  });
  detalhe();
  return { desmontar(){ if (cap) cap.remover(); capAB.forEach(c => c.remover()); [visor, vA, vB].forEach(x => x && x.destruir()); } };
}
