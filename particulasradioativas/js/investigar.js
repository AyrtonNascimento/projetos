/* RadioLab 3D · Investigações orientadas (V7.0, seção 24). #/investigar e #/investigar/<id>
   As nove etapas ficam numa só página; o que o estudante escreve vai para o caderno científico (js/lab/caderno.js).
   As ferramentas usam os dados da base (IAEA); as simulações de sorteio produzem dados simulados. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { marcar } from "./blocos.js";
import { PROCESSOS, emitir } from "./motor.js";
import { nota } from "./partida.js";
import { simbolo, nomeElemento } from "./elementos.js";
import { INVESTIGACOES, ETAPAS } from "./lab/investigacoes.js";
import * as MV from "./lab/mv.js";
import { linhas, barras, COR } from "./lab/grafico.js";
import * as CAD from "./lab/caderno.js";
import { ref } from "./laboratorio.js";
import { comMeiaVida } from "./meiavida.js";

const tabela = (cab, l) => `<div class="tab-rol"><table class="tab"><thead><tr>${cab.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${l.map(r => `<tr>${r.map(c => `<td>${esc(String(c))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
/* os campos que o estudante escreve: etapa → rótulo no caderno */
const CAMPOS = { 1: "Hipótese", 2: "Planejamento", 4: "Coleta de dados", 5: "Análise", 6: "Evidências", 7: "Conclusão", 8: "Reflexão" };

export function montar(el, ctx, [id]){
  const x = INVESTIGACOES.find(i => i.id === id);
  if (!x) return lista(el);
  return investigacao(el, ctx, x);
}

function lista(el){
  el.innerHTML = `
  <div class="cab"><h1>Investigar</h1><p>Oito investigações orientadas. Cada uma segue o caminho da ciência: problema, hipótese, planejamento, simulação, coleta de dados, análise, evidências, conclusão e reflexão. O que você escreve fica no <a href="#/caderno">caderno científico</a>.</p></div>
  <ol class="passos-inv" aria-label="As nove etapas">${ETAPAS.map(e => `<li>${esc(e)}</li>`).join("")}</ol>
  <ul class="lab-g">${INVESTIGACOES.map(i => { const e = CAD.entrada("inv:" + i.id), n = e ? Object.keys(e.campos).length : 0;
    return `<li><a class="lab-c" href="#/investigar/${i.id}"><span class="lab-i" aria-hidden="true">${i.ic}</span><b>${i.n}. ${esc(i.t)}</b>${n ? `<small>📓 ${n} de 7 registros no caderno</small>` : ""}</a></li>`; }).join("")}</ul>`;
}

function investigacao(el, ctx, x){
  const D = ctx.D, chave = "inv:" + x.id, salvo = (CAD.entrada(chave) || { campos: {} }).campos, m = s => marcar(D, s), k = INVESTIGACOES.indexOf(x);
  const campo = (i, dica) => `<label class="campo"><span class="sr">${ETAPAS[i]}</span><textarea data-c="${i}" rows="3" maxlength="3000" placeholder="${esc(dica)}">${esc(salvo[CAMPOS[i]] || "")}</textarea></label>`;
  el.innerHTML = `
  <p class="migalha"><a href="#/investigar">Investigar</a> › investigação ${x.n} de ${INVESTIGACOES.length}</p>
  <div class="cab"><h1>${x.ic} ${esc(x.t)}</h1></div>
  <ol class="inv">
    <li class="painel"><h2><span class="inv-n">1</span> Problema</h2><p>${m(x.problema)}</p></li>
    <li class="painel"><h2><span class="inv-n">2</span> Hipótese</h2><p>${m(x.hipotese)}</p>${campo(1, "A minha hipótese é…")}</li>
    <li class="painel"><h2><span class="inv-n">3</span> Planejamento</h2><ol>${x.plano.map(p => `<li>${m(p)}</li>`).join("")}</ol>${campo(2, "Se quiser, acrescente ou mude passos do plano.")}</li>
    <li class="painel"><h2><span class="inv-n">4</span> Simulação <span class="simul">usa a base do IAEA; sorteios são dados simulados</span></h2><div id="ivS"></div><div id="ivG"></div></li>
    <li class="painel"><h2><span class="inv-n">5</span> Coleta de dados</h2><p>${m(x.coleta)}</p><div id="ivD" aria-live="polite"><p class="dica">Use a simulação: os dados aparecem aqui.</p></div>${campo(4, "Observações sobre os dados.")}</li>
    <li class="painel"><h2><span class="inv-n">6</span> Análise</h2><p>${m(x.analise)}</p>${campo(5, "O que os dados mostram?")}</li>
    <li class="painel"><h2><span class="inv-n">7</span> Evidências</h2><p>${m(x.evidencias)}</p>${campo(6, "As evidências que eu encontrei são…")}</li>
    <li class="painel"><h2><span class="inv-n">8</span> Conclusão</h2>${campo(7, "A minha conclusão é…")}<details><summary>Comparar com a conclusão esperada</summary><p>${m(x.conclusao)}</p></details></li>
    <li class="painel"><h2><span class="inv-n">9</span> Reflexão</h2><p>${m(x.reflexao)}</p>${campo(8, "O que eu aprendi e o que ainda quero saber…")}</li>
  </ol>
  <section class="painel"><p class="linha"><button type="button" class="btn" id="ivCad">📓 Guardar no caderno</button> <a class="btn sec" href="#/caderno">Abrir o caderno</a> <span id="ivR" class="dica" role="status"></span></p>
    <h2>Referências</h2><ul class="refs">${x.refs.map(r => `<li>${esc(ref(r))}</li>`).join("")}</ul></section>
  <nav class="linha pag">${INVESTIGACOES[k - 1] ? `<a class="btn sec" href="#/investigar/${INVESTIGACOES[k - 1].id}">◀ Anterior</a>` : ""}${INVESTIGACOES[k + 1] ? `<a class="btn" href="#/investigar/${INVESTIGACOES[k + 1].id}">Próxima ▶</a>` : `<a class="btn" href="#/caderno">Caderno científico ▶</a>`}</nav>`;
  let dados = salvo["Dados da simulação"] || "";
  const C = { D, area: $("#ivS", el), graf: $("#ivG", el), dados: $("#ivD", el), registrar: t => { dados = t; } };
  FERR[x.ferr](C);
  const guardar = () => {
    const campos = { "Dados da simulação": dados }; $$("textarea[data-c]", el).forEach(t => { campos[CAMPOS[t.dataset.c]] = t.value; });
    return CAD.guardar(chave, { tipo: "investigacao", titulo: x.t, rota: `#/investigar/${x.id}`, campos });
  };
  $("#ivCad", el).onclick = () => { $("#ivR", el).textContent = guardar() ? "Guardado no caderno deste aparelho." : "O navegador não deixou guardar."; };
  /* guarda sozinho ao sair de cada campo */
  $$("textarea[data-c]", el).forEach(t => t.addEventListener("change", guardar));
  /* XP (V8.0): hipótese escrita; reflexão escrita; investigação concluída = dados da simulação + conclusão + reflexão */
  const txt = i => (($(`textarea[data-c="${i}"]`, el) || {}).value || "").trim();
  const xp = () => {
    if (txt(1).length >= 10) ctx.progresso.conquistar("hip", "inv:" + x.id);
    if (txt(8).length >= 20) ctx.progresso.conquistar("refl", "inv:" + x.id);
    if (dados && txt(7).length >= 20 && txt(8).length >= 20) ctx.progresso.conquistar("inv", x.id);
  };
  $$("textarea[data-c]", el).forEach(t => t.addEventListener("change", xp));
}

/* as transições reais da base: { pai, tipo, filho } */
export function transicoes(D){
  const r = [];
  for (const n of D.nuclideos) for (const mo of n.modos || []) if (mo.produto && D.porId.get(mo.produto)) r.push({ pai: n, tipo: mo.tipo, pct: mo.pct, filho: D.porId.get(mo.produto) });
  return r;
}
const ROTE = { alfa: "α", betaMenos: "β⁻", betaMais: "β⁺", captura: "captura eletrônica", ti: "γ (transição isomérica)", gama: "γ" };

const FERR = {
  estabilidade(C){
    const D = C.D, inst = D.nuclideos.filter(n => !n.estavel), est = D.nuclideos.filter(n => n.estavel);
    linhas(C.graf, { titulo: "Os nuclídeos da base no plano N × Z", x: { rot: "prótons (Z)" }, y: { rot: "nêutrons (N)" }, semDica: true, fmtX: v => MV.num(v, 0), fmtY: v => MV.num(v, 0),
      series: [{ nome: "Instáveis", cor: COR.s1, soPontos: true, pts: inst.map(n => ({ x: n.Z, y: n.N })).sort((a, b) => a.x - b.x) }, { nome: "Estáveis", cor: COR.s2, soPontos: true, pts: est.map(n => ({ x: n.Z, y: n.N })) }, { nome: "Linha N = Z", cor: COR.teoria, tracejado: true, pts: [{ x: 0, y: 0 }, { x: 95, y: 95 }] }] });
    const ops = [...D.nuclideos].sort((a, b) => a.Z - b.Z || a.A - b.A);
    C.area.innerHTML = `<p>No gráfico, cada ponto é um nuclídeo da base. Escolha alguns para calcular N/Z:</p>
      <div class="linha"><label class="campo">Nuclídeo <select id="eN">${ops.map(n => `<option value="${n.id}">${esc(n.nome)}</option>`).join("")}</select></label> <button type="button" class="btn" id="eA">+ Pôr na tabela</button></div>`;
    const lin = [];
    const mostrar = () => {
      C.dados.innerHTML = `${lin.length ? tabela(["Nuclídeo", "Z", "N", "N/Z", "Estável?", "Modo de decaimento"], lin) : ""}<p class="dica">Na base, ${inst.filter(n => n.Z > 82).length} nuclídeos têm Z maior que 82, e nenhum deles é estável.</p>`;
      C.registrar(lin.map(l => `${l[0]}: N/Z = ${l[3]}, ${l[4] === "sim" ? "estável" : "instável (" + l[5] + ")"}`).join("; "));
    };
    $("#eA", C.area).onclick = () => { const n = D.porId.get($("#eN", C.area).value); if (lin.some(l => l[0] === n.nome)) return; lin.push([n.nome, n.Z, n.N, MV.num(n.N / n.Z, 3), n.estavel ? "sim" : "não", n.estavel ? "—" : (n.modos || []).map(x => x.rotulo).join(", ")]); mostrar(); };
    ["c-14", "f-18", "pb-208", "u-238"].forEach(id => { const n = D.porId.get(id); lin.push([n.nome, n.Z, n.N, MV.num(n.N / n.Z, 3), n.estavel ? "sim" : "não", n.estavel ? "—" : (n.modos || []).map(x => x.rotulo).join(", ")]); });
    mostrar();
  },

  identificar(C){
    const T = transicoes(C.D).filter(t => ["alfa", "betaMenos", "ti"].includes(t.tipo) || t.tipo === "captura"), r = MV.sorteio(Date.now() % 100000 + 31), lin = [];
    let cur;
    const novo = () => {
      cur = T[Math.floor(r() * T.length)];
      C.area.innerHTML = `<p class="duelo-t"><b>${esc(nota(cur.pai))}</b> (Z ${cur.pai.Z}, A ${cur.pai.A}) → <b>${esc(nota(cur.filho))}</b> (Z ${cur.filho.Z}, A ${cur.filho.A})</p>
        <p>ΔA = ${cur.filho.A - cur.pai.A} · ΔZ = ${cur.filho.Z - cur.pai.Z >= 0 ? "+" : ""}${cur.filho.Z - cur.pai.Z}. Que emissão foi?</p>
        <div class="linha" role="group" aria-label="Emissões">${[["alfa", "α"], ["betaMenos", "β⁻"], ["captura", "β⁺ ou captura"], ["ti", "γ"]].map(([k, s]) => `<button type="button" class="btn sec" data-e="${k}">${s}</button>`).join("")}</div><div id="idR" role="status"></div>`;
      $$("button[data-e]", C.area).forEach(b => b.onclick = () => {
        const ok = b.dataset.e === cur.tipo || (b.dataset.e === "captura" && cur.tipo === "betaMais");
        lin.push([`${nota(cur.pai)} → ${nota(cur.filho)}`, cur.filho.A - cur.pai.A, cur.filho.Z - cur.pai.Z, ROTE[cur.tipo], ok ? "acertou" : "errou"]);
        $("#idR", C.area).innerHTML = `<div class="ret ${ok ? "ok" : "erro"}"><p>${ok ? "✔ Certo." : "Não."} Foi ${esc(ROTE[cur.tipo])}: ${esc(PROCESSOS[cur.tipo].nome)} muda A em ${PROCESSOS[cur.tipo].dA} e Z em ${PROCESSOS[cur.tipo].dZ >= 0 ? "+" : ""}${PROCESSOS[cur.tipo].dZ}. <button type="button" class="btn" id="idN">Outro par ▶</button></p></div>`;
        $$("button[data-e]", C.area).forEach(x => { x.disabled = true; }); $("#idN", C.area).onclick = novo; mostrar();
      });
    };
    const mostrar = () => { C.dados.innerHTML = lin.length ? tabela(["Par", "ΔA", "ΔZ", "Emissão", "Resultado"], lin) : ""; C.registrar(lin.map(l => `${l[0]}: ΔA ${l[1]}, ΔZ ${l[2]} → ${l[3]} (${l[4]})`).join("; ")); };
    novo(); mostrar();
  },

  gama(C){
    const D = C.D, p = D.porId.get("pa-234m"), ramos = p.modos.map(mo => ({ mo, f: D.porId.get(mo.produto) }));
    C.area.innerHTML = `<p>Os dois caminhos do ${esc(p.nome)} na base:</p><ul>${ramos.map(({ mo, f }) => `<li><b>${esc(mo.rotulo)}</b> (${MV.num(mo.pct, 2)} %): ${esc(nota(p))} → ${esc(nota(f))}</li>`).join("")}</ul>
      <p class="linha"><a class="btn sec" href="#/modelos/pa-234m/esferas">🧊 Ver o protactínio-234m em 3D</a></p>`;
    const lin = [[`${p.nome} (antes)`, p.Z, p.A, p.N, nomeElemento(p.Z)], ...ramos.map(({ mo, f }) => [`depois da ${mo.rotulo}: ${f.nome}`, f.Z, f.A, f.N, nomeElemento(f.Z)])];
    C.dados.innerHTML = tabela(["Núcleo", "Z", "A", "N", "Elemento"], lin);
    barras(C.graf, { titulo: "Frequência de cada caminho (base IAEA)", itens: ramos.map(({ mo }, k) => ({ rot: mo.tipo === "ti" ? "γ (TI): continua protactínio" : "β⁻: vira urânio", v: mo.pct, cor: k ? COR.s2 : COR.s1 })), unid: "%" });
    C.registrar(lin.map(l => `${l[0]}: Z ${l[1]}, A ${l[2]}, ${l[4]}`).join("; "));
  },

  inicial(C){
    const T = transicoes(C.D).filter(t => t.tipo === "alfa" || t.tipo === "betaMenos"), r = MV.sorteio(Date.now() % 100000 + 37), lin = [];
    const novo = () => {
      const t = T[Math.floor(r() * T.length)], P = PROCESSOS[t.tipo];
      C.area.innerHTML = `<p class="duelo-t">? → <b>${esc(nota(t.filho))}</b> (Z ${t.filho.Z}, A ${t.filho.A}) + <b>${esc(P.rotulo)}</b></p>
        <form class="resp-nuc" id="inF"><label class="campo">A do núcleo inicial<input name="A" inputmode="numeric" required></label><label class="campo">Z do núcleo inicial<input name="Z" inputmode="numeric" required></label><button class="btn">Conferir</button></form><div id="inR" role="status"></div>`;
      $("#inF", C.area).onsubmit = e => { e.preventDefault(); const A = +e.target.A.value, Z = +e.target.Z.value, ok = A === t.pai.A && Z === t.pai.Z;
        lin.push([`? → ${nota(t.filho)} + ${P.rotulo}`, `A ${A}, Z ${Z}`, `${nota(t.pai)} (A ${t.pai.A}, Z ${t.pai.Z})`, ok ? "acertou" : "errou"]);
        $("#inR", C.area).innerHTML = `<div class="ret ${ok ? "ok" : "erro"}"><p>${ok ? "✔ Certo." : "Ainda não."} Para desfazer a ${esc(P.nome)}: A = ${t.filho.A} ${P.dA ? `+ ${-P.dA}` : "(igual)"} = ${t.pai.A}; Z = ${t.filho.Z} ${P.dZ > 0 ? `− ${P.dZ}` : `+ ${-P.dZ}`} = ${t.pai.Z}, que é o ${esc(nomeElemento(t.pai.Z))} (${esc(simbolo(t.pai.Z))}). O núcleo inicial é o ${esc(t.pai.nome)}. <button type="button" class="btn" id="inN">Outro caso ▶</button></p></div>`;
        $("#inN", C.area).onclick = novo; mostrar(); };
    };
    const mostrar = () => { C.dados.innerHTML = lin.length ? tabela(["Caso", "Sua resposta", "Núcleo inicial", "Resultado"], lin) : ""; C.registrar(lin.map(l => `${l[0]}: ${l[2]} (${l[3]})`).join("; ")); };
    novo(); mostrar();
  },

  ramificacao(C){
    const D = C.D, b = D.porId.get("bi-212"), r = MV.sorteio(Date.now() % 100000 + 41);
    const ramos = b.modos.map(mo => { const f = D.porId.get(mo.produto), g = f.modos[0], fim = D.porId.get(g.produto); return { mo, f, g, fim }; });
    C.area.innerHTML = `<p>Os modos do ${esc(b.nome)} na base: ${ramos.map(x => `${esc(x.mo.rotulo)} ${MV.num(x.mo.pct, 2)} %`).join(" e ")}.</p>
      <ul>${ramos.map(x => `<li>${esc(nota(b))} → ${esc(nota(x.f))} (${esc(x.mo.rotulo)}) → ${esc(nota(x.fim))} (${esc(x.g.rotulo)})</li>`).join("")}</ul>
      <p class="linha"><button type="button" class="btn" id="raS">🎲 Simular 1 000 núcleos</button></p>`;
    $("#raS", C.area).onclick = () => {
      const cont = ramos.map(() => 0); for (let k = 0; k < 1000; k++) { const u = r() * 100; let acc = 0, i = 0; for (; i < ramos.length - 1; i++) { acc += ramos[i].mo.pct; if (u < acc) break; } cont[i]++; }
      barras(C.graf, { titulo: "Caminho seguido por 1 000 núcleos de bismuto-212", simulado: true, itens: ramos.map((x, i) => ({ rot: `${x.mo.rotulo} → ${x.f.nome}`, v: cont[i], cor: i ? COR.s2 : COR.s1, nota: `base: ${MV.num(x.mo.pct, 2)} %` })) });
      C.dados.innerHTML = tabela(["Caminho", "Núcleos (sorteio)", "Esperado pela base", "Núcleo final"], ramos.map((x, i) => [`${x.mo.rotulo} → ${x.f.nome} → ${x.g.rotulo}`, cont[i], MV.num(10 * x.mo.pct, 1), x.fim.nome]));
      C.registrar(ramos.map((x, i) => `${x.mo.rotulo}: ${cont[i]} de 1000 (base ${MV.num(x.mo.pct, 2)} %), termina em ${x.fim.nome}`).join("; "));
    };
  },

  individual(C){
    const D = C.D, L = comMeiaVida(D);
    C.area.innerHTML = `<div class="linha"><label class="campo">Radionuclídeo <select id="vN">${L.map(n => `<option value="${n.id}"${n.id === "rn-222" ? " selected" : ""}>${esc(n.nome)}</option>`).join("")}</select></label>
      ${[1, 10, 1000].map(q => `<button type="button" class="btn${q === 1 ? "" : " sec"}" data-q="${q}">Sortear ${q}</button>`).join(" ")}</div><p id="vR" role="status"></p>`;
    const r = MV.sorteio(Date.now() % 100000 + 43);
    $$("button[data-q]", C.area).forEach(bt => bt.onclick = () => {
      const n = D.porId.get($("#vN", C.area).value), T = n.meiaVida.segundos, u = MV.melhorUnidade(T), q = +bt.dataset.q;
      const v = Array.from({ length: q }, () => MV.tempoDeVida(r, T)), med = v.reduce((s, x) => s + x, 0) / q, menos = v.filter(x => x < T).length;
      const faixas = Array.from({ length: 6 }, (_, k) => ({ rot: k < 5 ? `${k} a ${k + 1} meias-vidas` : "mais de 5 meias-vidas", v: v.filter(x => k < 5 ? x >= k * T && x < (k + 1) * T : x >= 5 * T).length, cor: COR.s1 }));
      barras(C.graf, { titulo: `Tempos de vida de ${q} núcleo${q > 1 ? "s" : ""} de ${n.nome}`, simulado: true, itens: faixas });
      $("#vR", C.area).textContent = q === 1 ? `Este núcleo durou ${MV.num(v[0] / u.s, 3)} ${u.nome} (${MV.num(v[0] / T, 2)} meias-vidas). Sorteie de novo: o tempo muda.` : `Média: ${MV.num(med / u.s, 3)} ${u.nome}. Vida média teórica: ${MV.num(MV.vidaMedia(T) / u.s, 3)} ${u.nome}. ${menos} de ${q} (${MV.pct(menos / q, 1)}) viveram menos que uma meia-vida.`;
      C.dados.innerHTML = tabela(["Faixa", "Núcleos"], faixas.map(f => [f.rot, f.v])) + (q <= 10 ? `<p>Tempos (${esc(u.nome)}): ${v.map(x => MV.num(x / u.s, 3)).join("; ")}</p>` : "");
      C.registrar(`${n.nome}, ${q} núcleos: média ${MV.num(med / u.s, 3)} ${u.nome} (teórica ${MV.num(MV.vidaMedia(T) / u.s, 3)}); ${menos} viveram menos de uma meia-vida. Faixas: ${faixas.map(f => f.v).join(", ")}.`);
    });
  },

  influencia(C){
    const D = C.D, L = comMeiaVida(D), lin = [];
    const sel = (k, v) => `<label class="campo">Radionuclídeo ${k} <select data-k="${k}">${L.map(n => `<option value="${n.id}"${n.id === v ? " selected" : ""}>${esc(n.nome)} (${esc(marcar(D, `[[mv:${n.id}]]`))})</option>`).join("")}</select></label>`;
    C.area.innerHTML = `<div class="comp-f">${sel(1, "i-131")}${sel(2, "co-60")}<label class="campo">Tempo (dias) <input type="number" id="fT" min="0.01" step="any" value="30"></label></div><p class="linha"><button type="button" class="btn" id="fC">Calcular e pôr na tabela</button></p>`;
    $("#fC", C.area).onclick = () => {
      const t = +$("#fT", C.area).value * 86400; if (!(t > 0)) return;
      const ns = $$("select[data-k]", C.area).map(s => D.porId.get(s.value));
      ns.forEach(n => lin.push([MV.num(t / 86400, 2) + " dias", n.nome, MV.num(t / n.meiaVida.segundos, 3), MV.pct(MV.fracao(t, n.meiaVida.segundos), 3)]));
      C.dados.innerHTML = tabela(["Tempo", "Radionuclídeo", "Meias-vidas passadas", "Resta"], lin);
      const u = MV.melhorUnidade(t);
      linhas(C.graf, { titulo: "Porcentagem restante", x: { rot: `tempo (${u.nome})` }, y: { rot: "% restante" }, series: ns.map((n, k) => ({ nome: n.nome, cor: k ? COR.s2 : COR.s1, pts: MV.curva(100, n.meiaVida.segundos, t, 50).map(p => ({ x: p.t / u.s, y: p.N })) })) });
      C.registrar(lin.map(l => `${l[0]}: ${l[1]} resta ${l[3]} (${l[2]} meias-vidas)`).join("; "));
    };
  },

  equacoes(C){
    const D = C.D, ops = D.nuclideos.filter(n => !n.estavel), lin = [];
    C.area.innerHTML = `<div class="linha"><label class="campo">Nuclídeo <select id="qN">${ops.map(n => `<option value="${n.id}"${n.id === "u-238" ? " selected" : ""}>${esc(n.nome)}</option>`).join("")}</select></label>
      <label class="campo">Emissão <select id="qE">${["alfa", "betaMenos", "betaMais"].map(k => `<option value="${k}"${k === "betaMenos" ? " selected" : ""}>${PROCESSOS[k].rotulo}</option>`).join("")}</select></label> <button type="button" class="btn" id="qT">Testar a equação</button></div><div id="qR" role="status"></div>`;
    $("#qT", C.area).onclick = () => {
      const n = D.porId.get($("#qN", C.area).value), tp = $("#qE", C.area).value, e = emitir(n, tp), P = PROCESSOS[tp];
      if (e.erro) { $("#qR", C.area).textContent = e.erro; return; }
      const obs = (n.modos || []).find(mo => mo.tipo === tp || (tp === "betaMais" && (mo.tipo === "betaMais" || /β⁺/.test(mo.rotulo || ""))));
      const eq = `${nota(n)} → ${e.A}${simbolo(e.Z)} + ${P.rotulo}`, conta = `A: ${n.A} = ${e.A} + ${-P.dA}; carga: ${n.Z} = ${e.Z} ${P.dZ > 0 ? "− " + P.dZ : "+ " + -P.dZ}`;
      lin.push([eq, "sim", obs ? `sim (${MV.num(obs.pct, 4)} %)` : "não"]);
      $("#qR", C.area).innerHTML = `<div class="ret ${obs ? "ok" : "erro"}"><p>${esc(eq)}. A conta fecha (${esc(conta)}). ${obs ? `A base registra esse decaimento em ${MV.num(obs.pct, 4)} % dos casos.` : `Mas a base não registra esse decaimento para o ${esc(n.nome)}: os modos observados são ${esc((n.modos || []).map(mo => mo.rotulo).join(", "))}.`}</p></div>`;
      C.dados.innerHTML = tabela(["Equação", "Fecha A e carga?", "Observada na base?"], lin);
      C.registrar(lin.map(l => `${l[0]}: fecha; observada: ${l[2]}`).join("; "));
    };
  }
};
export const FERR_IDS = Object.keys(FERR);
