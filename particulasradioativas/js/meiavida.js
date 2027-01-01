/* RadioLab 3D · Simulador de meia-vida (V7.0, seção 23). #/meiavida e #/meiavida/<id do nuclídeo>
   A curva teórica vem da fórmula; as repetições vêm do sorteio de cada núcleo (dados simulados). */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { meiaVida } from "./motor.js";
import * as MV from "./lab/mv.js";
import { linhas, COR } from "./lab/grafico.js";
import * as CAD from "./lab/caderno.js";

const PADRAO = "i-131";
export const comMeiaVida = D => D.nuclideos.filter(n => n.meiaVida && n.meiaVida.segundos > 0);

export function montar(el, ctx, [id]){
  const D = ctx.D, lista = comMeiaVida(D), ini = lista.find(n => n.id === id) || lista.find(n => n.id === PADRAO);
  el.innerHTML = `
  <div class="cab"><h1>Simulador de meia-vida</h1><p>Uma população de núcleos decai ao acaso, núcleo por núcleo. Compare a curva da fórmula com o que o sorteio produz. <span class="simul">os resultados das repetições são dados simulados</span></p></div>
  <form class="painel mv-f" id="mvF">
    <label class="campo">Radionuclídeo <select name="n">${lista.map(n => `<option value="${n.id}"${n.id === ini.id ? " selected" : ""}>${esc(n.nome)} · T½ = ${esc(meiaVida(n.meiaVida))}</option>`).join("")}<option value="">Outro (meia-vida livre)</option></select></label>
    <label class="campo">População inicial (N₀) <input name="N0" type="number" min="10" max="10000" step="1" value="1000" required></label>
    <fieldset class="campo mv-t"><legend>Meia-vida (T½)</legend><input name="T" type="number" min="0" step="any" required aria-label="Valor da meia-vida"> <select name="u" aria-label="Unidade de tempo">${MV.UNIDADES.map(u => `<option value="${u.id}">${u.nome}</option>`).join("")}</select></fieldset>
    <label class="campo">Tempo total (na mesma unidade) <input name="tMax" type="number" min="0" step="any" required></label>
    <label class="campo">Repetições da simulação <select name="rep">${[1, 2, 3, 5, 10].map(n => `<option${n === 5 ? " selected" : ""}>${n}</option>`).join("")}</select></label>
    <label class="chk"><input type="checkbox" name="log"> Eixo vertical em escala logarítmica (a curva vira reta)</label>
    <p class="linha"><button class="btn">▶ Simular</button> <button type="button" class="btn sec" id="mvNovo">🎲 Sortear de novo</button> <button type="button" class="btn sec" id="mvCad">📓 Guardar no caderno</button></p>
    <p class="dica" id="mvAviso" role="status"></p>
  </form>
  <section class="painel"><div id="mvG"></div></section>
  <section class="painel" id="mvR" aria-live="polite"></section>
  <section class="painel"><h2>Um núcleo sozinho × uma população</h2>
    <p>Um núcleo não tem relógio: a chance de ele decair no próximo instante é sempre a mesma, tenha ele acabado de se formar ou existido por bilhões de anos. Por isso ninguém consegue prever <b>quando</b> um núcleo vai decair. Numa população grande, as diferenças se compensam: a <b>fração</b> que decai em cada meia-vida fica perto de metade, e a curva fica previsível. Quanto maior N₀, mais as repetições se parecem com a curva teórica.</p>
    <p><button type="button" class="btn" id="mvUm">🎲 Sortear a vida de 10 núcleos</button></p><div id="mvUmR" aria-live="polite"></div>
  </section>
  <section class="painel"><h2>As relações usadas</h2>
    <ul class="formulas"><li>N(t) = N₀ × (1/2)<sup>t/T½</sup></li><li>N(t) = N₀ × e<sup>−λt</sup></li><li>λ = ln 2 / T½</li><li>Atividade = λ × N (em becquerel, Bq = 1 decaimento por segundo)</li><li>Vida média = 1/λ = T½ / ln 2 ≈ 1,44 × T½</li></ul>
    <p class="dica">Meias-vidas da base do RadioLab (IAEA LiveChart of Nuclides). <a href="#/laboratorio">Experimentos do laboratório</a> · <a href="#/caderno">Caderno científico</a></p>
  </section>`;
  const f = $("#mvF", el), G = linhas($("#mvG", el), { titulo: "Núcleos restantes ao longo do tempo", x: { rot: "tempo" }, y: { rot: "núcleos restantes" }, series: [{ nome: "", cor: COR.teoria, pts: [{ x: 0, y: 1 }] }], simulado: true });
  let seed = 1 + (Date.now() % 9973), ultimo = null;
  const preencher = n => {
    if (!n) return;
    const u = MV.melhorUnidade(n.meiaVida.segundos);
    f.u.value = u.id; f.T.value = +(n.meiaVida.segundos / u.s).toPrecision(6); f.tMax.value = +(5 * n.meiaVida.segundos / u.s).toPrecision(6);
  };
  preencher(ini);
  f.n.addEventListener("change", () => { const n = D.porId.get(f.n.value); if (n) { preencher(n); history.replaceState(null, "", `#/meiavida/${n.id}`); } rodar(); });
  f.addEventListener("submit", e => { e.preventDefault(); rodar(); });
  f.log.addEventListener("change", rodar);
  $("#mvNovo", el).onclick = () => { seed++; rodar(); };

  function rodar(){
    const N0 = Math.round(+f.N0.value), Tv = +f.T.value, tv = +f.tMax.value, rep = +f.rep.value, u = MV.unidade(f.u.value), aviso = $("#mvAviso", el);
    if (!(N0 >= 10 && N0 <= 10000)) return aviso.textContent = "Use uma população entre 10 e 10 000 núcleos.";
    if (!(Tv > 0) || !(tv > 0)) return aviso.textContent = "A meia-vida e o tempo total precisam ser maiores que zero.";
    if (tv / Tv > 60) return aviso.textContent = "O tempo total passa de 60 meias-vidas: quase nada sobraria. Use um tempo menor.";
    const n = D.porId.get(f.n.value), T = Tv * u.s, tMax = tv * u.s;
    const editada = n && Math.abs(T - n.meiaVida.segundos) / n.meiaVida.segundos > 1e-4;
    aviso.textContent = editada ? `Meia-vida editada: a simulação usa ${MV.num(Tv, 4)} ${u.nome}, não o valor do ${n.nome}.` : "";
    const R = MV.repetir({ N0, T, tMax, passos: 40, rep, seed }), teo = MV.curva(N0, T, tMax, 40), un = v => v / u.s;
    const series = [
      ...R.runs.map((r, k) => ({ nome: `Repetição ${k + 1}`, legenda: rep > 1 ? "Repetições simuladas" : "Simulação", semLegenda: k > 0, cor: COR.s1, fina: true, opac: rep > 1 ? 0.55 : 1, pts: r.map(p => ({ x: un(p.t), y: p.N })) })),
      ...(rep > 1 ? [{ nome: "Média das repetições", cor: COR.s2, pts: R.media.map(p => ({ x: un(p.t), y: p.N })) }] : []),
      { nome: "Curva teórica", cor: COR.teoria, tracejado: true, pts: teo.map(p => ({ x: un(p.t), y: p.N })) }
    ];
    G.atualizar({ x: { rot: `tempo (${u.nome})` }, y: { rot: "núcleos restantes", log: f.log.checked }, series, linhaY: { y: N0 / 2, rot: "metade de N₀" }, fmtY: v => MV.num(v, v < 10 ? 1 : 0) });
    const lam = MV.lambda(T), Nf = R.mediaFim, A0 = MV.atividade(T, N0), Af = MV.atividade(T, R.teoFim);
    const mvs = R.runs.map(r => MV.meiaVidaDosDados(r));
    ultimo = { n, N0, Tv, tv, u, rep, R, mvs, lam };
    $("#mvR", el).innerHTML = `<h2>Resultados em t = ${MV.num(tv, 3)} ${esc(u.nome)} (${MV.num(tv / Tv, 2)} meias-vidas)</h2>
      <dl class="mv-dl">
        <div><dt>Restantes (fórmula)</dt><dd>${MV.num(R.teoFim, 1)}</dd></div>
        <div><dt>Restantes (${rep > 1 ? "média simulada" : "simulado"})</dt><dd>${MV.num(Nf, 1)}</dd></div>
        <div><dt>Transformados (média)</dt><dd>${MV.num(N0 - Nf, 1)}</dd></div>
        <div><dt>Porcentagem restante (fórmula)</dt><dd>${MV.pct(R.teoFim / N0, 2)}</dd></div>
        <div><dt>Constante λ</dt><dd>${MV.num(lam * u.s, 4)} por ${esc(u.um)} (${MV.num(lam, 4)} s⁻¹)</dd></div>
        <div><dt>Atividade no início (λN₀)</dt><dd>${MV.num(A0, 3)} Bq</dd></div>
        <div><dt>Atividade no fim (λN, fórmula)</dt><dd>${MV.num(Af, 3)} Bq</dd></div>
      </dl>
      <p class="dica">A atividade aqui é a de ${MV.num(N0, 0)} núcleos, um número minúsculo: uma amostra real tem bilhões de bilhões de núcleos, e a atividade cresce na mesma proporção.</p>
      <h3>Comparação entre as simulações</h3>
      <div class="tab-rol"><table class="tab"><thead><tr><th>Repetição</th><th>Restantes no fim</th><th>Diferença da fórmula</th><th>Meia-vida estimada dos dados</th></tr></thead><tbody>
        ${R.fim.map((x, k) => `<tr><td>${k + 1}</td><td>${MV.num(x, 0)}</td><td>${x - R.teoFim >= 0 ? "+" : ""}${MV.num(x - R.teoFim, 1)}</td><td>${mvs[k] == null ? "a população não chegou à metade" : `${MV.num(un(mvs[k]), 3)} ${esc(u.nome)}`}</td></tr>`).join("")}
      </tbody></table></div>
      ${rep > 1 ? `<p>Média ${MV.num(R.mediaFim, 1)} · desvio padrão ${MV.num(R.desvio, 1)} · menor ${MV.num(R.minFim, 0)} · maior ${MV.num(R.maxFim, 0)}. Com N₀ = ${MV.num(N0, 0)}, a flutuação típica em torno da fórmula é de alguns ${N0 >= 1000 ? "por cento" : "núcleos a dezenas de núcleos"}; aumente ou diminua N₀ e compare.</p>` : ""}`;
  }
  $("#mvUm", el).onclick = () => {
    const n = D.porId.get(f.n.value), u = MV.unidade(f.u.value), T = +f.T.value * u.s, r = MV.sorteio(Date.now() % 100000 + 7);
    if (!(T > 0)) return;
    const v = Array.from({ length: 10 }, () => MV.tempoDeVida(r, T)), med = v.reduce((s, x) => s + x, 0) / 10;
    $("#mvUmR", el).innerHTML = `<p>Tempos de vida sorteados${n ? ` para núcleos de ${esc(n.nome)}` : ""} (${esc(u.nome)}): ${v.map(x => MV.num(x / u.s, 2)).join(" · ")}</p>
      <p>Menor ${MV.num(Math.min(...v) / u.s, 2)}, maior ${MV.num(Math.max(...v) / u.s, 2)}, média ${MV.num(med / u.s, 2)}. A vida média teórica é T½ / ln 2 = ${MV.num(MV.vidaMedia(T) / u.s, 2)} ${esc(u.nome)}. Cada núcleo é uma surpresa; só a média de muitos é previsível. <span class="simul">dados simulados</span></p>`;
  };
  $("#mvCad", el).onclick = () => {
    if (!ultimo) return;
    const o = ultimo, ok = CAD.guardar("sim:" + (o.n ? o.n.id : "livre"), { tipo: "simulador", titulo: `Simulação: ${o.n ? o.n.nome : "meia-vida livre"}`, rota: `#/meiavida/${o.n ? o.n.id : ""}`, campos: {
      "Parâmetros": `N₀ = ${o.N0}; T½ = ${MV.num(o.Tv, 4)} ${o.u.nome}; tempo total = ${MV.num(o.tv, 4)} ${o.u.nome}; ${o.rep} repetição(ões).`,
      "Dados simulados (restantes no fim)": o.R.fim.join("; ") + ` (fórmula: ${MV.num(o.R.teoFim, 1)})`,
      "Meias-vidas estimadas dos dados": o.mvs.map(x => x == null ? "—" : MV.num(x / o.u.s, 3)).join("; ") + ` ${o.u.nome}` } });
    $("#mvAviso", el).textContent = ok ? "Guardado no caderno científico deste aparelho." : "Não foi possível guardar (o navegador bloqueou o armazenamento).";
  };
  rodar();
}
