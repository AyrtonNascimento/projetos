/* RadioLab 3D · Construtor Nuclear (V3.0, seção 15 do prompt). A tela; as regras ficam em construtor-motor.js.
   O estudante escolhe um radionuclídeo, identifica prótons e nêutrons, escolhe uma emissão (ou escreve o próximo
   nuclídeo), prevê o produto e monta a equação. Cada passo mostra as duas validações separadas: a conta (A e carga)
   e a base científica (nuclídeo e transição documentados). Vários caminhos, desfazer e refazer, salvar neste aparelho,
   exportar (texto e JSON) e imprimir. Foto e gravação: só o administrador (capdom.js). */
import { $, $$, esc, baixar } from "../../geometriamolecular/js/util.js";
import { capturaHTML } from "../../capdom.js?v=2";
import { PROCESSOS, meiaVida } from "./motor.js";
import { simbolo } from "./elementos.js";
import { nota } from "./partida.js";
import * as C from "./construtor-motor.js";

const CHAVE_RASC = "radiolab-construtor", CHAVE_SALVAS = "radiolab-construcoes", MAX_SALVAS = 20, MAX_CAM = 6, MAX_PASSOS = 40;
const ROT = { alfa: "α", betaMenos: "β⁻", betaMais: "β⁺", captura: "CE", gama: "γ" };
const NOME_EM = { alfa: "Alfa", betaMenos: "Beta menos", betaMais: "Beta mais", captura: "Captura eletrônica", gama: "Gama" };
const pctTxt = p => (p >= 1 ? String(+p.toFixed(2)) : String(+p.toPrecision(3))).replace(".", ",") + " %";
const ler = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

export function montar(el, ctx){
  const D = ctx.D, por = D.porId;
  const radio = D.nuclideos.filter(n => !n.estavel);
  const novo = (inicio = "u-238") => ({ nome: "Minha construção", caminhos: [{ nome: "Caminho 1", inicio, passos: [] }], ativo: 0 });
  /* o rascunho volta refeito pela base (nunca confia no que estava guardado) */
  const rasc = ler(CHAVE_RASC, null), r0 = rasc ? C.importar(D, JSON.stringify({ app: "radiolab", tipo: "construcao", ...rasc })) : null;
  let S = r0 && !r0.erro ? { ...r0, ativo: Math.min(rasc.ativo || 0, r0.caminhos.length - 1) } : novo();
  const H = C.historico(S);
  let modoPasso = "emissao", prever = true, pendente = null, ver3d = false, palco = null, vivo = true, aviso = "";

  const grupos = [...D.series.map(s => ({ rot: s.nome, ids: s.membros.filter(id => !por.get(id).estavel) })), { rot: "Outros radionuclídeos", ids: radio.filter(n => !(n.series || []).length).map(n => n.id) }];
  const opcoes = (sel, soRadio = true) => grupos.map(g => `<optgroup label="${esc(g.rot)}">${g.ids.map(id => `<option value="${id}"${id === sel ? " selected" : ""}>${esc(por.get(id).nome)} (${nota(por.get(id))})</option>`).join("")}</optgroup>`).join("")
    + (soRadio ? "" : `<optgroup label="Estáveis">${D.nuclideos.filter(n => n.estavel).map(n => `<option value="${n.id}"${n.id === sel ? " selected" : ""}>${esc(n.nome)} (${nota(n)})</option>`).join("")}</optgroup>`);

  el.innerHTML = `
  <div class="cab"><h1>Construtor Nuclear</h1>
    <p>Escolha um radionuclídeo, identifique prótons e nêutrons, escolha uma emissão e preveja o produto. Cada passo passa por <b>duas conferências separadas</b>: a <b>conta</b> (A e carga se conservam?) e a <b>base científica</b> (esse decaimento está documentado?). Uma conta que fecha não prova que a natureza faça esse caminho.</p></div>
  <div class="cn-barra painel">
    <label class="campo cn-nome">Nome da construção<input id="cnNome" maxlength="60"></label>
    <div class="cn-bts" role="group" aria-label="Ações">
      <button type="button" class="btn peq" id="cnDesf" title="Desfazer (Ctrl+Z)">↶ Desfazer</button>
      <button type="button" class="btn peq" id="cnRef" title="Refazer (Ctrl+Y)">↷ Refazer</button>
      <button type="button" class="btn peq" id="cnSalvar">💾 Salvar</button>
      <label class="campo cn-abrir"><span class="sr">Abrir uma construção salva</span><select id="cnAbrir"></select></label>
      <button type="button" class="btn peq" id="cnTxt">⬇ Texto</button>
      <button type="button" class="btn peq" id="cnJson">⬇ JSON</button>
      <label class="btn peq cn-imp">⬆ Abrir JSON<input type="file" id="cnImp" accept=".json,application/json" class="sr"></label>
      <button type="button" class="btn peq" id="cnPrint">🖨 Imprimir</button>
      <button type="button" class="btn peq" id="cnNova">✚ Nova</button>
    </div>
    <p class="dica" id="cnAviso" aria-live="polite"></p>
  </div>
  <div id="capC"></div>
  <section id="cnArea" aria-label="Construção">
    <div class="series-bt cn-cams" role="group" aria-label="Caminhos" id="cnCams"></div>
    <div class="cn-grade">
      <div class="cn-col">
        <section class="painel cn-sec"><h2>1. Núcleo inicial</h2>
          <label class="campo">Radionuclídeo<select id="cnIni">${opcoes(S.caminhos[S.ativo].inicio)}</select></label>
          <p class="dica">Trocar o núcleo inicial apaga os passos deste caminho (dá para desfazer).</p></section>
        <section class="painel cn-sec" id="cnAgora"></section>
        <section class="painel cn-sec" id="cnPasso"></section>
      </div>
      <div class="cn-col">
        <section class="lousa cn-sec" id="cnEq" aria-live="polite"></section>
        <figure class="diag cn-sec" id="cnDiag"></figure>
        <section class="painel cn-sec" id="cnComp"></section>
      </div>
    </div>
  </section>`;

  const cap = capturaHTML($("#capC", el), () => $("#cnArea", el), { nome: () => "radiolab-construtor", marca: "RadioLab 3D · GEPTEC/IFAL" });
  const cam = () => S.caminhos[S.ativo];
  const atual = () => { const p = cam().passos, u = p[p.length - 1]; return u ? C.nucleo(D, u.A, u.Z, u.estado) : por.get(cam().inicio); };
  const dizer = t => { aviso = t; $("#cnAviso", el).textContent = t; };
  function fazer(muda, msg){ muda(S); H.fazer(S); gravar(CHAVE_RASC, S); pendente = null; if (msg !== undefined) dizer(msg); desenhar(); }

  /* ---------- 2. o núcleo agora ---------- */
  function esquema(n){
    const r = 4.2, g = 10.4, col = 15, lado = (k, x0, cor) => { let s = ""; for (let i = 0; i < k; i++) s += `<circle cx="${x0 + (i % col) * g + r}" cy="${Math.floor(i / col) * g + r + 22}" r="${r}" fill="${cor}"/>`; return s; };
    const linhas = Math.ceil(Math.max(n.Z, n.N) / col), Hh = linhas * g + 30, W = col * g * 2 + 24;
    return `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Núcleo esquemático: ${n.Z} prótons e ${n.N} nêutrons, em fileiras de ${col}."><text x="0" y="13" font-size="12" fill="#b3211c" font-weight="700">prótons (Z)</text><text x="${col * g + 24}" y="13" font-size="12" fill="#03658f" font-weight="700">nêutrons (N)</text>${lado(n.Z, 0, "#ef4444")}${lado(n.N, col * g + 24, "#00a9e0")}</svg>`;
  }
  function desenharAgora(){
    const n = atual(), naBase = C.daBase(D, n), fim = n.estavel === true;
    const modos = naBase ? (n.modos || []).map(m => `${m.rotulo} ${pctTxt(m.pct)}`).join(" · ") : "";
    $("#cnAgora", el).innerHTML = `<h2>2. O núcleo agora: ${esc(n.nome)} <span class="cn-nota">${nota(n)}</span></h2>
      <p>${naBase ? (fim ? `<b>Estável</b> na base: a cadeia termina aqui.` : `Meia-vida: <b>${esc(meiaVida(n.meiaVida))}</b>. Decai por ${esc(modos) || "—"}.`) : `<span class="selo corr">fora da base</span> ${esc(C.FORA_DA_BASE)}`}
      ${naBase ? ` <a href="#/nuclideo/${n.id}">Ficha</a>` : ""}</p>
      <figure class="cn-esq">${esquema(n)}<figcaption class="dica">Modelo esquemático: cada bolinha é um núcleon, contados em fileiras de 15. Não é a forma real do núcleo.</figcaption></figure>
      <details class="cn-ident"><summary><b>Desafio: identifique prótons e nêutrons</b></summary>
        <p class="dica">Use a notação: Z fica embaixo, A em cima, e N = A − Z.</p>
        <div class="resp-nuc"><label class="campo">Prótons (Z)<input id="idZ" inputmode="numeric"></label><label class="campo">Nêutrons (N)<input id="idN" inputmode="numeric"></label>
        <button type="button" class="btn peq" id="idOk">Conferir</button></div><p id="idRet" aria-live="polite"></p></details>
      <div class="cn-3d-bt">${naBase ? `<button type="button" class="btn peq" id="cn3d" aria-expanded="${ver3d}">${ver3d ? "✕ Fechar o 3D" : "🧊 Ver o núcleo em 3D (RA e RV)"}</button>` : `<span class="dica">O 3D usa os dados da base: não aparece para núcleos fora dela.</span>`}</div>
      <div class="c3d-slot" id="cn3dSlot"${ver3d && naBase ? "" : " hidden"}></div>`;
    $("#idOk", el).onclick = () => {
      const z = Number($("#idZ", el).value), nn = Number($("#idN", el).value), r = $("#idRet", el);
      const ok = z === n.Z && nn === n.N;
      r.className = "ret " + (ok ? "ok" : "erro");
      r.textContent = ok ? `Certo: ${n.Z} prótons e ${n.N} nêutrons (A = ${n.A}).` : `${z !== n.Z ? `Z é o número atômico do ${n.simbolo || simbolo(n.Z)}. ` : ""}${nn !== n.N ? `N = A − Z = ${n.A} − ${n.Z}.` : ""}`;
    };
    const b3 = $("#cn3d", el);
    if (b3) b3.onclick = () => { ver3d = !ver3d; desenharAgora(); };
    if (palco) { palco.destruir(); palco = null; }
    if (ver3d && naBase) Promise.all([import("./palco3d.js"), import("./cenas3d.js")]).then(([Pc, Cn]) => { if (!vivo || !$("#cn3dSlot", el)) return; palco = Pc.montarCena($("#cn3dSlot", el), { titulo: `O núcleo de ${n.nome} em 3D`, itens: [{ rot: n.nome, f: Cn.cNucleo, a: { D, id: n.id } }] }); })
      .catch(e => { const s = $("#cn3dSlot", el); if (s) s.innerHTML = `<p class="vazio">O 3D não carregou neste aparelho (${esc(e.message)}).</p>`; });
  }

  /* ---------- 3. o próximo passo ---------- */
  function desenharPasso(){
    const n = atual(), cheio = cam().passos.length >= MAX_PASSOS, s = C.serieDe(D, cam().inicio);
    /* o alvo é o fim da série; na série do netúnio, o Bi-209 ainda decai (meia-vida enorme) até o Tl-205 */
    const fimSerie = s && (n.id === s.fim && s.fimEstendido ? s.fimEstendido : s.fim);
    /* série completa (XP da V8.0): do primeiro núcleo ao chumbo (ou tálio) estável, passo a passo, sem o "completar pela base" */
    if (s && cam().inicio === s.inicio && cam().passos.length && (n.id === s.fim || n.id === s.fimEstendido) && !cam().passos.some(p => p.auto)) ctx.progresso.conquistar("ser", s.id);
    $("#cnPasso", el).innerHTML = `<h2>3. Próximo passo</h2>
      <div class="series-bt" role="group" aria-label="Como adicionar o passo">
        <button type="button" data-m="emissao" aria-pressed="${modoPasso === "emissao"}">Escolher a emissão</button>
        <button type="button" data-m="nuclideo" aria-pressed="${modoPasso === "nuclideo"}">Escrever o próximo nuclídeo</button></div>
      ${cheio ? `<p class="dica">Este caminho chegou a ${MAX_PASSOS} passos. Crie outro caminho ou apague passos.</p>` : modoPasso === "emissao" ? `
        <label class="chk"><input type="checkbox" id="cnPrev"${prever ? " checked" : ""}> Prever o produto antes (A e Z)</label>
        <div class="cn-em" role="group" aria-label="Emissões">${C.EMISSOES.map(t => `<button type="button" class="btn cn-embt" data-t="${t}" aria-pressed="${pendente === t}"><b>${ROT[t]}</b> <span>${NOME_EM[t]}</span></button>`).join("")}</div>
        <div id="cnPrevArea">${pendente ? `<p>${esc(n.nome)} com <b>${ROT[pendente]}</b>: qual é o produto?</p>
          <div class="resp-nuc"><label class="campo">A<input id="pvA" inputmode="numeric"></label><label class="campo">Z<input id="pvZ" inputmode="numeric"></label>
          <button type="button" class="btn pri peq" id="pvOk">Conferir e adicionar</button><button type="button" class="btn peq sec" id="pvMostrar">Mostrar a resposta</button></div><p id="pvRet" aria-live="polite"></p>` : ""}</div>`
      : `<div class="cn-nuc">
          <label class="campo">Da base<select id="nxSel"><option value="">— escolha —</option>${opcoes("", false)}</select></label>
          <span class="dica">ou</span>
          <div class="resp-nuc"><label class="campo">A<input id="nxA" inputmode="numeric"></label><label class="campo">Z<input id="nxZ" inputmode="numeric"></label></div>
          <button type="button" class="btn pri peq" id="nxOk">Adicionar</button></div><div id="nxRet" aria-live="polite"></div>`}
      ${s && n.id !== fimSerie && !n.estavel && C.daBase(D, n) && por.has(fimSerie) ? `<p class="cn-completar"><button type="button" class="btn peq sec" id="cnComp1">Completar pela base até o ${esc(por.get(fimSerie).nome)}</button> <span class="dica">usa o ramo documentado mais provável da ${esc(s.nome.replace("Série", "série"))}.</span></p>` : ""}`;
    $$("[data-m]", $("#cnPasso", el)).forEach(b => b.onclick = () => { modoPasso = b.dataset.m; pendente = null; desenharPasso(); });
    const pv = $("#cnPrev", el); if (pv) pv.onchange = () => { prever = pv.checked; pendente = null; desenharPasso(); };
    $$(".cn-embt", el).forEach(b => b.onclick = () => {
      const t = b.dataset.t;
      if (!prever) return adicionarEmissao(t);
      pendente = t; desenharPasso(); const a = $("#pvA", el); if (a) a.focus();
    });
    const ok = $("#pvOk", el);
    if (ok) {
      const conferir = () => {
        const r = C.conferirPrevisao(n, pendente, $("#pvA", el).value, $("#pvZ", el).value), out = $("#pvRet", el);
        if (r.certo) { ctx.progresso.conquistar("eq", `${n.id}:${pendente}`); return adicionarEmissao(pendente, `Previsão certa. ${r.texto}`); }
        out.className = "ret erro"; out.textContent = r.texto;
      };
      ok.onclick = conferir; $$("#pvA, #pvZ", el).forEach(i => i.onkeydown = e => { if (e.key === "Enter") conferir(); });
      $("#pvMostrar", el).onclick = () => adicionarEmissao(pendente, "Resposta mostrada; o passo foi adicionado.");
    }
    const nx = $("#nxOk", el);
    if (nx) nx.onclick = () => {
      const sel = $("#nxSel", el).value, A = Number($("#nxA", el).value), Z = Number($("#nxZ", el).value), out = $("#nxRet", el);
      let alvo = sel ? por.get(sel) : null;
      if (!alvo) {
        if (!Number.isInteger(A) || !Number.isInteger(Z) || !$("#nxA", el).value || !$("#nxZ", el).value) { out.innerHTML = `<p class="ret erro">Escolha um nuclídeo da base ou escreva A e Z.</p>`; return; }
        if (Z < 1 || Z > 118 || A < Z) { out.innerHTML = `<p class="ret erro">Z precisa estar entre 1 e 118, e A não pode ser menor que Z.</p>`; return; }
        alvo = C.nucleo(D, A, Z);
      }
      const r = C.passoPorNuclideo(D, n, alvo);
      if (r.erro) {
        out.innerHTML = `<div class="ret erro"><p>${esc(r.erro)}</p><p>${esc(r.balanco)}</p>${r.documentado ? `<p><button type="button" class="btn peq" id="nxDoc">Inserir o caminho documentado (${r.documentado.ids.length - 1} passos)</button></p>` : `<p>${esc(C.NAO_CONFIRMADA)}</p>`}</div>`;
        const bd = $("#nxDoc", el); if (bd) bd.onclick = () => inserirDocumentado(alvo.id);
        return;
      }
      fazer(s => s.caminhos[s.ativo].passos.push(r), `Passo adicionado: ${ROT[r.tipo]} (o motor descobriu a emissão pela variação de A e Z).`);
    };
    const c1 = $("#cnComp1", el); if (c1) c1.onclick = () => inserirDocumentado(fimSerie);
  }
  function adicionarEmissao(t, msg){
    const r = C.passoPorEmissao(D, atual(), t);
    if (r.erro) { dizer(r.erro); return; }
    fazer(s => s.caminhos[s.ativo].passos.push(r), msg || `Passo adicionado: ${ROT[t]}.`);
  }
  function inserirDocumentado(para){
    const d = C.caminhoDocumentado(D, atual().id, para);
    if (!d) { dizer(C.NAO_CONFIRMADA); return; }
    const cabe = Math.max(0, MAX_PASSOS - cam().passos.length);
    fazer(s => s.caminhos[s.ativo].passos.push(...d.passos.slice(0, cabe).map(p => ({ ...p, auto: true }))), `${Math.min(cabe, d.passos.length)} passos documentados inseridos (ramo de ${pctTxt(d.prob * 100)}).`);
  }

  /* ---------- 4. a equação e as duas validações ---------- */
  function desenharEq(){
    const c = cam(), r = C.resumo(D, c);
    $("#cnEq", el).innerHTML = `<h2>4. A equação nuclear · ${esc(c.nome)}</h2>
      ${c.passos.length ? `<ol class="cn-passos">${c.passos.map((p, i) => `<li><div class="cn-eq">${esc(p.eq)}</div>
        <div class="cn-val"><span class="cn-v ${p.mat.ok ? "ok" : "nao"}">${p.mat.ok ? "✔" : "✖"} Conta: ${p.mat.ok ? "A e carga fecham" : "não fecha"}</span>
        <span class="cn-v ${p.fis.ok ? "ok" : "nao"}">${p.fis.ok ? "✔ Base: documentada" + (p.pct != null ? ` (${pctTxt(p.pct)})` : "") : "⚠ Base: não confirmada"}</span></div>
        <details><summary>Por quê</summary><p>${esc(p.mat.texto)}</p><p>${esc(p.fis.texto)}</p></details>
        <div class="cn-pbts"><button type="button" class="btn peq sec" data-ram="${i}"${S.caminhos.length >= MAX_CAM ? " disabled" : ""}>Ramificar aqui</button><button type="button" class="btn peq sec" data-cor="${i}">Apagar daqui em diante</button></div></li>`).join("")}</ol>
        <p><b>Caminho todo:</b> ${esc(r.ini.nome)} → ${esc(r.fim.nome)} · ${Object.entries(r.conta).map(([t, n]) => `${n} ${ROT[t]}`).join(", ")}.</p>
        <p>Conservação: ${esc(r.conservacao.texto)} ${r.conservacao.ok ? "✔" : "✖"}</p>
        <p>${r.tudoDoc ? `Todas as transições estão documentadas. Probabilidade deste ramo: <b>${pctTxt(r.prob * 100)}</b>.` : `<span class="aviso">${r.naoConf} passo(s) com transição não confirmada na base científica disponível.</span>`}${r.estavel ? " Chegou a um núcleo estável." : ""}</p>
        <p class="gama">γ: a quantidade de emissões gama não se determina só com A e Z.</p>`
      : `<p>Ainda sem passos. Escolha uma emissão no passo 3.</p>`}`;
    $$("[data-ram]", $("#cnEq", el)).forEach(b => b.onclick = () => {
      const i = +b.dataset.ram;
      fazer(s => { const base = s.caminhos[s.ativo]; s.caminhos.push({ nome: `Caminho ${s.caminhos.length + 1}`, inicio: base.inicio, passos: base.passos.slice(0, i + 1) }); s.ativo = s.caminhos.length - 1; }, `Novo caminho a partir do passo ${i + 1}. Agora escolha outra emissão para comparar.`);
    });
    $$("[data-cor]", $("#cnEq", el)).forEach(b => b.onclick = () => { const i = +b.dataset.cor; fazer(s => { s.caminhos[s.ativo].passos.splice(i); }, `Passos ${i + 1} em diante apagados.`); });
  }

  /* ---------- 5. o caminho no diagrama N × Z ---------- */
  function desenharDiag(){
    const pts = S.caminhos.map(c => [por.get(c.inicio), ...c.passos.map(p => C.nucleo(D, p.A, p.Z, p.estado))]);
    const todos = pts.flat(), Nmin = Math.min(...todos.map(n => n.N)) - 1, Nmax = Math.max(...todos.map(n => n.N)) + 1, Zmin = Math.min(...todos.map(n => n.Z)) - 1, Zmax = Math.max(...todos.map(n => n.Z)) + 1;
    const Cc = Math.max(16, Math.min(40, Math.floor(620 / Math.max(Nmax - Nmin + 1, Zmax - Zmin + 1)))), M = 34, W = (Nmax - Nmin + 1) * Cc + M * 2, Hh = (Zmax - Zmin + 1) * Cc + M * 2;
    const xy = n => [M + (n.N - Nmin + 0.5) * Cc + (n.estado !== "fundamental" ? Cc * 0.22 : 0), M + (Zmax - n.Z + 0.5) * Cc - (n.estado !== "fundamental" ? Cc * 0.22 : 0)];
    const COR = { alfa: "#d6332c", betaMenos: "#03658f", betaMais: "#6d3fc0", captura: "#6d3fc0", gama: "#a16207" };
    let linhas = "", caixas = "", vistos = new Set();
    S.caminhos.forEach((c, k) => {
      const at = k === S.ativo, ns = pts[k];
      c.passos.forEach((p, i) => { const [x1, y1] = xy(ns[i]), [x2, y2] = xy(ns[i + 1]);
        linhas += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${COR[p.tipo]}" stroke-width="${at ? 3 : 1.6}" opacity="${at ? 1 : 0.35}"${p.tipo !== "alfa" ? ' stroke-dasharray="5 4"' : ""}${p.fis.ok ? "" : ' stroke-linecap="round"'}/>`; });
    });
    pts.forEach((ns, k) => ns.forEach(n => {
      const ch = n.id + n.estado; if (vistos.has(ch) && k !== S.ativo) return; vistos.add(ch);
      const [x, y] = xy(n), w = Cc * 0.74, fora = !C.daBase(D, n);
      caixas += `<rect x="${x - w / 2}" y="${y - w / 2}" width="${w}" height="${w}" rx="5" fill="${fora ? "#fff" : n.estavel ? "#04704f" : "#10253B"}" stroke="${fora ? "#b3211c" : "none"}" stroke-dasharray="${fora ? "3 2" : ""}" stroke-width="1.5"/>`
        + (Cc >= 24 ? `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="${Cc >= 34 ? 10.5 : 8.5}" fill="${fora ? "#b3211c" : "#e6f6fd"}" font-weight="650">${n.A}${esc(n.simbolo || simbolo(n.Z) || "")}${n.estado !== "fundamental" ? "m" : ""}</text>` : "");
    }));
    $("#cnDiag", el).innerHTML = `<div style="overflow-x:auto"><svg viewBox="0 0 ${W} ${Hh}" style="min-width:${Math.min(W, 440)}px" role="img" aria-label="Os caminhos no diagrama de nêutrons por prótons. A lista dos passos, em texto, está na equação nuclear.">${linhas}${caixas}
      <text x="${W / 2}" y="${Hh - 8}" text-anchor="middle" font-size="12" fill="#47566a">nêutrons, N →</text><text x="12" y="${Hh / 2}" text-anchor="middle" font-size="12" fill="#47566a" transform="rotate(-90 12 ${Hh / 2})">prótons, Z →</text></svg></div>
      <figcaption>5. Os caminhos no diagrama N × Z. Linha cheia vermelha: α. Tracejado azul: β⁻; roxo: β⁺ ou CE; amarelo: γ. O caminho escolhido aparece forte; os outros, claros. Quadrado verde: estável; contorno vermelho tracejado: fora da base.</figcaption>`;
  }

  /* ---------- 6. comparar caminhos ---------- */
  function desenharComp(){
    const cmp = C.comparar(D, S.caminhos);
    $("#cnComp", el).innerHTML = `<h2>6. Comparar caminhos</h2>
      <div style="overflow-x:auto"><table class="cn-tab"><thead><tr><th scope="col">Caminho</th><th scope="col">Início → fim</th><th scope="col">Passos</th><th scope="col">α</th><th scope="col">β⁻</th><th scope="col">Outras</th><th scope="col">Não confirmadas</th><th scope="col">Probabilidade</th></tr></thead>
      <tbody>${cmp.linhas.map((r, k) => `<tr${k === S.ativo ? ' class="atual"' : ""}><th scope="row">${esc(r.nome)}</th><td>${esc(r.ini.nome)} → ${esc(r.fim.nome)}</td><td>${r.n}</td><td>${r.conta.alfa || 0}</td><td>${r.conta.betaMenos || 0}</td><td>${(r.conta.betaMais || 0) + (r.conta.captura || 0) + (r.conta.gama || 0)}</td><td>${r.naoConf}</td><td>${r.n && r.tudoDoc ? pctTxt(r.prob * 100) : "—"}</td></tr>`).join("")}</tbody></table></div>
      <p>${esc(cmp.texto)}</p>`;
  }

  function desenharCams(){
    $("#cnCams", el).innerHTML = S.caminhos.map((c, k) => `<button type="button" data-c="${k}" aria-pressed="${k === S.ativo}">${esc(c.nome)}</button>`).join("")
      + `<button type="button" id="cnNovoCam"${S.caminhos.length >= MAX_CAM ? " disabled" : ""}>＋ Novo caminho</button>`
      + (S.caminhos.length > 1 ? `<button type="button" id="cnApCam">✕ Apagar ${esc(cam().nome)}</button>` : "");
    $$("[data-c]", $("#cnCams", el)).forEach(b => b.onclick = () => { S.ativo = +b.dataset.c; gravar(CHAVE_RASC, S); pendente = null; ver3d = false; desenhar(); });
    $("#cnNovoCam", el).onclick = () => fazer(s => { s.caminhos.push({ nome: `Caminho ${s.caminhos.length + 1}`, inicio: s.caminhos[s.ativo].inicio, passos: [] }); s.ativo = s.caminhos.length - 1; }, "Novo caminho, com o mesmo núcleo inicial.");
    const ap = $("#cnApCam", el); if (ap) ap.onclick = () => fazer(s => { s.caminhos.splice(s.ativo, 1); s.caminhos.forEach((c, i) => { if (/^Caminho \d+$/.test(c.nome)) c.nome = `Caminho ${i + 1}`; }); s.ativo = Math.max(0, s.ativo - 1); }, "Caminho apagado (dá para desfazer).");
  }
  function desenharSalvas(){
    const l = ler(CHAVE_SALVAS, []);
    $("#cnAbrir", el).innerHTML = `<option value="">📂 Abrir salva (${l.length})</option>` + l.map((x, i) => `<option value="${i}">${esc(x.nome)} · ${esc(x.quando || "")}</option>`).join("");
  }
  function desenhar(){
    $("#cnNome", el).value = S.nome;
    $("#cnIni", el).value = cam().inicio;
    $("#cnDesf", el).disabled = !H.podeDesfazer; $("#cnRef", el).disabled = !H.podeRefazer;
    desenharCams(); desenharAgora(); desenharPasso(); desenharEq(); desenharDiag(); desenharComp();
    cap.agora();
  }

  /* ---------- barra de ações ---------- */
  const desfazer = () => { if (!H.podeDesfazer) return; S = H.desfazer(); gravar(CHAVE_RASC, S); pendente = null; dizer("Desfeito."); desenhar(); };
  const refazer = () => { if (!H.podeRefazer) return; S = H.refazer(); gravar(CHAVE_RASC, S); pendente = null; dizer("Refeito."); desenhar(); };
  $("#cnDesf", el).onclick = desfazer; $("#cnRef", el).onclick = refazer;
  const tecla = e => { if (!(e.ctrlKey || e.metaKey) || e.target.matches("input,textarea,select")) return; const k = e.key.toLowerCase(); if (k === "z" && !e.shiftKey) { e.preventDefault(); desfazer(); } else if (k === "y" || (k === "z" && e.shiftKey)) { e.preventDefault(); refazer(); } };
  document.addEventListener("keydown", tecla);
  $("#cnNome", el).onchange = e => fazer(s => { s.nome = e.target.value.trim().slice(0, 60) || "Minha construção"; }, "Nome trocado.");
  $("#cnIni", el).onchange = e => { const v = e.target.value; if (!por.has(v)) return; fazer(s => { s.caminhos[s.ativo].inicio = v; s.caminhos[s.ativo].passos = []; }, `Núcleo inicial: ${por.get(v).nome}.`); ver3d = false; };
  $("#cnSalvar", el).onclick = () => {
    const l = ler(CHAVE_SALVAS, []).filter(x => x.nome !== S.nome);
    l.unshift({ nome: S.nome, quando: new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }), caminhos: S.caminhos.map(c => ({ nome: c.nome, inicio: c.inicio, passos: c.passos.map(p => ({ tipo: p.tipo })) })) });
    dizer(gravar(CHAVE_SALVAS, l.slice(0, MAX_SALVAS)) ? `“${S.nome}” salva neste aparelho.` : "Não foi possível salvar: o navegador recusou o armazenamento.");
    desenharSalvas();
  };
  $("#cnAbrir", el).onchange = e => {
    const x = ler(CHAVE_SALVAS, [])[+e.target.value]; e.target.value = ""; if (!x) return;
    const r = C.importar(D, JSON.stringify({ app: "radiolab", tipo: "construcao", ...x }));
    if (r.erro) { dizer(r.erro); return; }
    fazer(s => { Object.assign(s, r); }, `“${r.nome}” aberta.`);
  };
  const nomeArq = ext => `radiolab-${S.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "construcao"}.${ext}`;
  $("#cnTxt", el).onclick = () => baixar(new Blob(["\ufeff" + C.exportarTexto(D, S)], { type: "text/plain;charset=utf-8" }), nomeArq("txt"));
  $("#cnJson", el).onclick = () => baixar(new Blob([C.exportarJSON({ nome: S.nome, caminhos: S.caminhos.map(c => ({ nome: c.nome, inicio: c.inicio, passos: c.passos.map(p => ({ tipo: p.tipo, eq: p.eq })) })) })], { type: "application/json" }), nomeArq("json"));
  $("#cnImp", el).onchange = async e => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    if (f.size > 200000) { dizer("Arquivo grande demais para uma construção."); return; }
    const r = C.importar(D, await f.text());
    if (r.erro) { dizer(r.erro); return; }
    fazer(s => { Object.assign(s, r); }, `“${r.nome}” aberta do arquivo. Os passos foram conferidos de novo pela base.`);
  };
  $("#cnPrint", el).onclick = () => print();
  $("#cnNova", el).onclick = () => fazer(s => { Object.assign(s, novo(s.caminhos[s.ativo].inicio)); }, "Nova construção (dá para desfazer).");

  desenharSalvas(); desenhar();
  return { desmontar(){ vivo = false; document.removeEventListener("keydown", tecla); if (palco) palco.destruir(); cap.remover(); } };
}
