/* RadioLab 3D · ficha de um nuclídeo: dados, modos e ramificações, a conta do balanço ao lado da transição documentada,
   a fonte e a revisão científica (o administrador registra o parecer; o histórico fica no servidor). */
import { $, esc, api } from "../../geometriamolecular/js/util.js";
import { balanco, documentada, contar, meiaVida, GAMA_INDETERMINADA } from "./motor.js";
import { simb, emissao } from "./nuclideos.js";

const pct = p => (p >= 1 ? String(+p.toFixed(3)) : String(p)).replace(".", ",") + " %";
const STATUS = ["a revisar", "revisado", "necessita correção"];
let revisoes = null; // cache da sessão: { id: {status, nota, em} }
async function carregarRevisoes(){
  if (revisoes) return revisoes;
  try { const j = await api("revisoes", null, "radiolab.php"); revisoes = Object.fromEntries((j.revisoes || []).map(r => [r.nuclideo, r])); }
  catch (e) { revisoes = null; throw e; }
  return revisoes;
}
const selo = st => `<span class="selo${st === "revisado" ? " ok" : st === "necessita correção" ? " corr" : ""}">Revisão científica: ${esc(st)}</span>`;

export function montar(el, ctx, [id]){
  const D = ctx.D, por = D.porId, n = por.get(id);
  if (!n) { el.innerHTML = `<p class="vazio">Nuclídeo não encontrado. <a href="#/nuclideos">Ver todos</a></p>`; return; }
  ctx.progresso.marcar(n.id);
  const series = n.series.map(s => D.series.find(x => x.id === s));
  /* destinos para a lousa: os nuclídeos de A menor ou igual; o primeiro é o fim da série */
  const fim = series[0] ? series[0].fim : null;
  const destinos = D.nuclideos.filter(x => x.id !== n.id && x.A <= n.A).sort((a, b) => (b.id === fim) - (a.id === fim) || b.A - a.A || b.Z - a.Z);
  el.innerHTML = `
  <div class="cab"><div class="f-cab">${simb(n, true)}<div><h1>${esc(n.nome)}</h1><p style="margin:6px 0 8px"><sup>${n.A}${n.estado !== "fundamental" ? "m" : ""}</sup><sub>${n.Z}</sub>${esc(n.simbolo)} · ${esc(n.estado)}</p><span id="seloRev">${selo(n.revisao.status)}</span></div></div></div>
  <div class="f-grade">
    <section class="painel"><h2>Dados</h2><dl class="dados">
      <dt>Número de massa (A)</dt><dd>${n.A}</dd><dt>Número atômico (Z)</dt><dd>${n.Z} (${esc(n.simbolo)})</dd><dt>Nêutrons (N = A − Z)</dt><dd>${n.N}</dd>
      <dt>Meia-vida</dt><dd>${n.estavel ? "estável" : esc(meiaVida(n.meiaVida)) + (n.meiaVida.incerteza ? ` <span class="dica">(incerteza ${esc(n.meiaVida.incerteza)} no último algarismo)</span>` : "")}</dd>
      <dt>Família de massa</dt><dd>${esc(n.familia)} <span class="dica">(resto de A ÷ 4)</span></dd>
      ${n.abundancia !== null ? `<dt>Abundância natural</dt><dd>${String(n.abundancia).replace(".", ",")} %</dd>` : ""}
      <dt>Séries</dt><dd>${series.length ? series.map(s => `<a href="#/series/${s.id}">${esc(s.nome)}</a>`).join(", ") : "não faz parte das quatro séries"}</dd>
    </dl></section>
    <section class="painel"><h2>Modos de decaimento</h2>${n.estavel ? `<p><span class="em em-estavel"><i>✓</i>estável</span> Este nuclídeo não decai: é um fim de cadeia.</p>` : `<ul class="modos">${n.modos.map(m => `<li>${emissao(m)}<span class="pct">${pct(m.pct)}</span><span class="barra-pct" aria-hidden="true"><i style="width:${Math.max(1, m.pct)}%"></i></span><span>→ ${m.produto ? `<a href="#/nuclideo/${m.produto}">${esc(por.get(m.produto).nome)}</a>` : `${esc(m.produtoNotacao)} <span class="dica">(fora da base)</span>`}</span>${m.nota ? `<span class="dica" style="flex-basis:100%">${esc(m.nota)}</span>` : ""}</li>`).join("")}</ul>
      ${n.outros.length ? `<p class="dica" style="margin-top:10px">Também: ${n.outros.map(o => `${esc(o.nome)} (${pct(o.pct)})`).join("; ")}. São ramos raros, fora das cadeias deste jogo.</p>` : ""}
      ${n.modos.length > 1 ? `<p class="dica" style="margin-top:10px">Ramificação: cada núcleo segue <b>um</b> desses caminhos. As porcentagens dizem quantos núcleos, em média, seguem cada um.</p>` : ""}`}
      <p class="dica" style="margin-top:10px">γ não é um modo de decaimento à parte: é a saída de energia de um núcleo em estado excitado. Um modo de espectroscopia, com os níveis de energia, só entra quando a base tiver esses dados do IAEA (hoje ela tem só o nível do Pa-234m).</p>
    </section>
  </div>
  ${destinos.length ? `<section class="lousa" style="margin-top:16px" aria-labelledby="lousaT"><h2 id="lousaT">Balanço nuclear</h2>
    <label class="campo" style="color:#cfe0ef;max-width:420px;margin-top:8px">Até qual nuclídeo?<select id="alvo">${destinos.map(x => `<option value="${x.id}">${esc(x.nome)}${x.id === fim ? " (fim da série)" : ""}</option>`).join("")}</select></label>
    <div id="conta" aria-live="polite"></div></section>` : ""}
  <div class="f-grade" style="margin-top:16px">
    <section class="painel"><h2>Fonte</h2><p class="fonte">${esc(n.fonte.nome)}. Corte da avaliação ENSDF: ${esc(n.fonte.corteEnsdf)}${n.fonte.autoresEnsdf ? `, por ${esc(n.fonte.autoresEnsdf)}` : ""}. Consultado em 31/12/2026.</p><p class="fonte"><a href="${esc(n.fonte.url)}" target="_blank" rel="noopener">Abrir no LiveChart do IAEA</a> · <a href="${esc(n.fonte.api)}" target="_blank" rel="noopener">dado bruto (API)</a></p></section>
    <section class="painel revisao"><h2>Revisão científica</h2><div id="rev"><p class="dica">${esc(n.revisao.nota)}</p></div></section>
  </div>
  <p style="margin-top:18px"><a href="#/nuclideos">← Todos os nuclídeos</a></p>`;

  const conta = () => {
    const alvo = por.get($("#alvo", el).value), b = balanco(n, alvo), d = documentada(D, n.id, alvo.id);
    const k = d.caminhos[0] ? contar(d.caminhos[0].passos.filter(p => p !== "ti")) : null;
    $("#conta", el).innerHTML = `<p style="margin:12px 0 4px"><b><sup>${n.A}</sup>${esc(n.simbolo)} → <sup>${alvo.A}</sup>${esc(alvo.simbolo)}</b>: A ${n.A} → ${alvo.A}, Z ${n.Z} → ${alvo.Z}</p>
      <ol>${b.passos.map(p => `<li${p.startsWith("γ") ? ' class="gama"' : ""}>${esc(p)}</li>`).join("")}</ol>
      ${b.ok ? `<p style="margin:10px 0 0"><b>A conta fecha: ${b.alfa} α e ${b.betaMenos} β⁻.</b> γ: ${esc(GAMA_INDETERMINADA)}</p>` : `<p class="aviso" style="margin:10px 0 0">⚠️ ${esc(b.texto)}</p>`}
      <h3 style="color:#fff;margin-top:14px">Na base científica</h3>
      ${d.existe ? `<p style="margin:6px 0">Existe transição documentada: ${d.caminhos.length === 1 ? "um caminho" : `${d.caminhos.length} caminhos, pelas ramificações`}. O mais provável:</p>
        <ol class="cadeia">${d.caminhos[0].ids.map((x, i) => `<li>${i ? `<span class="seta" aria-label="${esc(d.caminhos[0].passos[i - 1])}">${esc({ alfa: "α", betaMenos: "β⁻", captura: "CE/β⁺", ti: "TI" }[d.caminhos[0].passos[i - 1]])} →</span>` : ""}<a href="#/nuclideo/${x}"><sup>${por.get(x).A}${x.endsWith("m") ? "m" : ""}</sup>${esc(por.get(x).simbolo)}</a></li>`).join("")}</ol>
        <p class="dica" style="color:#cfe0ef;margin:8px 0 0">${k ? `Esse caminho tem ${k.alfa} α e ${k.betaMenos} β⁻${b.ok ? ", igual à conta" : ""}.` : ""} ${d.caminhos.length > 1 ? `Somando todos os caminhos: ${pct(d.prob * 100)} dos núcleos chegam aqui.` : ""}</p>`
      : `<p style="margin:6px 0">${b.ok ? "⚠️ A conta fecha, mas a base não tem nenhuma cadeia de decaimentos que ligue os dois. <b>Uma conta que fecha não prova que a transição aconteça.</b>" : "Não há transição documentada entre os dois."}</p>`}`;
  };
  if (destinos.length) { $("#alvo", el).addEventListener("change", conta); conta(); }

  /* revisão: status do servidor (se houver) e, para o administrador, o formulário e o histórico */
  const rev = $("#rev", el), seloEl = $("#seloRev", el);
  const pintar = r => { const st = r ? r.status : n.revisao.status; seloEl.innerHTML = selo(st); rev.innerHTML = r ? `<p>Último parecer (${esc(r.em)}): <b>${esc(r.status)}</b>${r.nota ? `. ${esc(r.nota)}` : ""}</p>` : `<p class="dica">${esc(n.revisao.nota)}</p>`; };
  let vivo = true;
  carregarRevisoes().then(R => { if (!vivo) return; pintar(R[n.id]); if (ctx.admin()) formulario(); }).catch(() => { if (!vivo) return; rev.insertAdjacentHTML("beforeend", `<p class="dica">Os pareceres do servidor não carregaram agora (sem conexão ou fora do site publicado).</p>`); });
  async function formulario(){
    rev.insertAdjacentHTML("beforeend", `<form id="fRev" style="display:grid;gap:10px;margin-top:10px"><label class="campo">Parecer<select name="status">${STATUS.map(s => `<option>${s}</option>`).join("")}</select></label><label class="campo">Nota e referência<textarea name="nota" maxlength="600" placeholder="Ex.: conferido com o NuDat 3, 31/12/2026."></textarea></label><div class="linha"><button class="btn pri">Registrar parecer</button><span class="dica" id="revMsg" role="status"></span></div></form><h3 style="margin-top:14px">Histórico</h3><ul class="historico" id="hist"><li class="dica">Carregando…</li></ul>`);
    const hist = async () => { try { const j = await api("historico", null, "radiolab.php", "&id=" + encodeURIComponent(n.id)); $("#hist", el).innerHTML = j.historico.length ? j.historico.map(h => `<li><b>${esc(h.status)}</b> · ${esc(h.em)} · ${esc(h.por)}${h.nota ? `<br>${esc(h.nota)}` : ""}</li>`).join("") : `<li class="dica">Nenhum parecer ainda.</li>`; } catch (e) { $("#hist", el).innerHTML = `<li class="dica">${esc(e.message)}</li>`; } };
    hist();
    $("#fRev", el).addEventListener("submit", async e => {
      e.preventDefault(); const f = e.target, msg = $("#revMsg", el);
      try { await api("revisar", { id: n.id, status: f.status.value, nota: f.nota.value }, "radiolab.php"); revisoes[n.id] = { status: f.status.value, nota: f.nota.value.trim(), em: new Date().toISOString().slice(0, 10) }; pintar(revisoes[n.id]); formulario(); }
      catch (er) { msg.textContent = er.message; }
    });
  }
  let palco = null;
  el.querySelector(".f-grade").insertAdjacentHTML("beforebegin", `<section class="c3d-slot" id="n3d" aria-label="O núcleo em 3D"></section>`);
  Promise.all([import("./palco3d.js"), import("./cenas3d.js")]).then(([Pc, C]) => { if (!vivo) return; palco = Pc.montarCena($("#n3d", el), { titulo: `O núcleo de ${n.nome} em 3D`, itens: [{ rot: n.nome, f: C.cNucleo, a: { D, id: n.id } }] }); })
    .catch(e => { $("#n3d", el).innerHTML = `<p class="vazio">O 3D não carregou neste aparelho (${esc(e.message)}).</p>`; });
  return { desmontar(){ vivo = false; if (palco) palco.destruir(); } };
}
