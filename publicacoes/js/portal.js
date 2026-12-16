/* GEPTEC Publicações · página inicial: busca, filtros, números, gráficos, linhas, aprender e minha leitura. */
import { $, $$, esc, RAIZ, PORTAL, norm, num, dataBR, LINHAS, SITUACOES, ACESSIB, api, aviso, janela, confirma, conta, carregarConta, entrar, historico, tema, escuro, linkDe, selosLinhas, cartao, ligarCartoes } from "./base.js";
import { quiz, cartas, ligarQuiz } from "./ludico.js";
import { pedido } from "./pedido.js";

tema();
const NAT = { artigo: "Artigos", livro: "Livros e e-books", capitulo: "Capítulos de livros", anais: "Trabalhos em eventos", academico: "Trabalhos acadêmicos", relatorio: "Relatórios", jogo: "Jogos", material: "Materiais didáticos", plataforma: "Plataformas e simuladores", rarv: "RA, RV e modelos 3D", experimento: "Experimentos", divulgacao: "Divulgação científica" };
const MEDIDAS = { n: "Produções", vistas: "Leituras", downloads: "Downloads", compart: "Compartilhamentos" };
const VISOES = { cards: "Cards", lista: "Lista", galeria: "Galeria", carrossel: "Carrossel", tempo: "Linha do tempo" };
let C, acessos = [], grafs = {}, limite = 24;

const par = new URLSearchParams(location.search);
const F = { q: "", grupo: "", cat: "", nat: "", linha: "", de: "", ate: "", autor: "", nivel: "", area: "", inst: "", aces: "", lic: "", sit: "", acesso: "", ordem: "", visao: "cards" };
Object.keys(F).forEach(k => { if (par.get(k)) F[k] = par.get(k); });
if (!VISOES[F.visao]) F.visao = "cards";

const pai = i => C.cats.get(i.categoria)?.pai_id;
const digitos = s => s.replace(/[^0-9x]/gi, "").toLowerCase();

/* ---------- busca ---------- */
/* cada palavra precisa aparecer em algum campo; título e autor pesam mais que descrição */
function pontos(i, q){
  if (!q) return 1;
  const cod = q.replace(/^https?:\/\/(dx\.)?doi\.org\//, "");
  if (i.doi && (norm(i.doi) === cod || cod.startsWith("10.") && norm(i.doi).startsWith(cod))) return 1000;
  const d = digitos(q); if (d.length >= 8 && [i.isbn, i.issn].some(x => x && digitos(x) === d)) return 1000;
  i._b ??= [[norm(i.titulo + " " + i.subtitulo), 10], [norm(i.autores.map(a => a.nome).join(" ")), 8], [norm(i.palavras.join(" ")), 6], [norm(`${i.categoria_nome} ${NAT[i.natureza]} ${i.area}`), 4],
    [norm(`${i.veiculo} ${i.instituicao} ${i.ano} ${i.niveis.join(" ")} ${i.licenca} ${i.doi} ${i.linhas.map(l => "linha " + l + " " + LINHAS[l]).join(" ")} ${i.acessib.map(a => ACESSIB[a]).join(" ")}`), 3], [norm(i.descricao), 2]];
  let t = 0;
  for (const p of q.split(/\s+/)) { let m = 0; for (const [txt, peso] of i._b) if (txt.includes(p)) m = Math.max(m, peso + (new RegExp("(^|\\W)" + p.replace(/[^\p{L}\p{N}]/gu, "\\$&") + "(\\W|$)", "u").test(txt) ? 2 : 0)); if (!m) return 0; t += m; }
  return t + (i._b[0][0].includes(q) ? 20 : 0);
}
const passa = i => (!F.grupo || pai(i) === +F.grupo) && (!F.cat || i.categoria === +F.cat) && (!F.nat || i.natureza === F.nat) && (!F.linha || i.linhas.includes(+F.linha)) && (!F.de || i.ano >= +F.de) && (!F.ate || i.ano <= +F.ate)
  && (!F.autor || i.autores.some(a => a.id === +F.autor)) && (!F.nivel || i.niveis.includes(F.nivel)) && (!F.area || i.area === F.area) && (!F.inst || [i.instituicao, ...i.autores.map(a => a.instituicao)].includes(F.inst))
  && (!F.aces || i.acessib.includes(F.aces)) && (!F.lic || i.licenca === F.lic) && (!F.sit || i.situacao === F.sit) && (!F.acesso || i.acesso === F.acesso);
function achados(){
  const q = norm(F.q).trim(), o = F.ordem || (q ? "rel" : "data");
  const l = C.itens.filter(passa).map(i => [pontos(i, q), i]).filter(x => x[0]);
  const dt = (a, b) => b[1].data.localeCompare(a[1].data);
  l.sort({ rel: (a, b) => b[0] - a[0] || dt(a, b), data: dt, antiga: (a, b) => -dt(a, b), az: (a, b) => a[1].titulo.localeCompare(b[1].titulo, "pt-BR"), vistas: (a, b) => b[1].vistas - a[1].vistas || dt(a, b), downloads: (a, b) => b[1].downloads - a[1].downloads || dt(a, b) }[o] || dt);
  return l.map(x => x[1]);
}
const unicos = l => [...new Set(l.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), "pt-BR"));
const opcoes = (l, v) => l.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? " selected" : ""}>${esc(t)}</option>`).join("");
const campo = (k, rot, l, tudo = "Todos") => `<label>${rot}<select data-f="${k}"><option value="">${tudo}</option>${opcoes(l, F[k])}</select></label>`;
let rotulos = {};
function montarFiltros(){
  const anos = unicos(C.itens.map(i => i.ano)).reverse().map(a => [a, a]), usados = new Set(C.itens.map(i => i.categoria));
  const grupos = C.categorias.filter(c => !c.pai_id).map(c => [c.id, c.nome]), cats = C.categorias.filter(c => c.pai_id && (usados.has(c.id) || String(c.id) === F.cat) && (!F.grupo || c.pai_id === +F.grupo)).map(c => [c.id, c.nome]);
  const aut = new Map(C.itens.flatMap(i => i.autores.map(a => [a.id, a.nome])));
  const D = {
    grupo: ["Grupo", grupos], cat: ["Categoria", cats, "Todas"], linha: ["Linha de Pesquisa", Object.entries(LINHAS).map(([n, t]) => [n, `${n} · ${t}`]), "Todas"], ordem: ["Ordenar por", [["rel", "Relevância"], ["data", "Mais recentes"], ["antiga", "Mais antigas"], ["az", "Título (A–Z)"], ["vistas", "Mais lidas"], ["downloads", "Mais baixadas"]], "Automático"],
    nat: ["Tipo", unicos(C.itens.map(i => i.natureza)).map(n => [n, NAT[n]])], de: ["De (ano)", anos, "Início"], ate: ["Até (ano)", anos, "Hoje"], autor: ["Autor(a)", [...aut].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"))], nivel: ["Nível de ensino", unicos(C.itens.flatMap(i => i.niveis)).map(x => [x, x])],
    area: ["Área", unicos(C.itens.map(i => i.area)).map(x => [x, x]), "Todas"], inst: ["Instituição", unicos(C.itens.flatMap(i => [i.instituicao, ...i.autores.map(a => a.instituicao)])).map(x => [x, x]), "Todas"], aces: ["Acessibilidade", unicos(C.itens.flatMap(i => i.acessib)).map(x => [x, ACESSIB[x]]), "Qualquer"],
    lic: ["Licença", unicos(C.itens.map(i => i.licenca)).map(x => [x, x === "reservados" ? "Todos os direitos reservados" : x]), "Qualquer"], sit: ["Situação", unicos(C.itens.map(i => i.situacao)).map(x => [x, SITUACOES[x] || "Outra"]), "Qualquer"], acesso: ["Acesso", [["aberto", "Aberto"], ["restrito", "Restrito"], ["pago", "Pago"]], "Qualquer"]
  };
  rotulos = Object.fromEntries(Object.entries(D).map(([k, d]) => [k, [d[0], new Map(d[1].map(([a, b]) => [String(a), b]))]]));
  const monta = l => l.map(k => campo(k, ...D[k])).join("");
  $("#filtros").innerHTML = monta(["grupo", "cat", "linha", "ordem"]); $("#filtros2").innerHTML = monta(["nat", "de", "ate", "autor", "nivel", "area", "inst", "aces", "lic", "sit", "acesso"]);
  $("#visoes").innerHTML = Object.entries(VISOES).map(([k, t]) => `<button type="button" class="seg-b" data-visao="${k}" aria-pressed="${F.visao === k}">${t}</button>`).join("");
}
function desenhar(){
  const l = achados(), mostra = F.visao === "tempo" ? l : l.slice(0, limite), el = $("#lista");
  $("#qtd").textContent = l.length === 1 ? "1 publicação" : `${num(l.length)} publicações`;
  el.className = "pb-grade " + F.visao;
  if (!l.length) el.innerHTML = `<p class="pb-nota">Nada encontrado. Tente menos palavras ou limpe os filtros.</p>`;
  else if (F.visao === "tempo") { const por = Map.groupBy ? Map.groupBy(l, i => i.ano) : l.reduce((m, i) => m.set(i.ano, [...(m.get(i.ano) || []), i]), new Map()); el.innerHTML = [...por].sort((a, b) => b[0] - a[0]).map(([a, x]) => `<h3 class="pb-ano">${a}</h3>${x.sort((p, q) => q.data.localeCompare(p.data)).map(i => cartao(i, "lista")).join("")}`).join(""); }
  else el.innerHTML = mostra.map(i => cartao(i, F.visao)).join("");
  if (F.visao === "carrossel") { el.tabIndex = 0; el.setAttribute("aria-label", "Carrossel de publicações. Use as setas para rolar."); } else { el.removeAttribute("tabindex"); el.removeAttribute("aria-label"); }
  $("#mais-itens").hidden = mostra.length >= l.length;
  const at = Object.keys(rotulos).filter(k => k !== "ordem" && F[k]);
  $("#ativos").innerHTML = (F.q ? `<button type="button" data-tira="q" aria-label="Tirar a busca ${esc(F.q)}">“${esc(F.q)}” ✕</button>` : "") + at.map(k => `<button type="button" data-tira="${k}" aria-label="Tirar filtro ${esc(rotulos[k][0])}">${esc(rotulos[k][0])}: ${esc(rotulos[k][1].get(F[k]) || F[k])} ✕</button>`).join("") + (at.length + !!F.q > 1 ? `<button type="button" data-tira="*">Limpar tudo</button>` : "");
  const u = new URLSearchParams(Object.entries(F).filter(([k, v]) => v && !(k === "visao" && v === "cards")));
  history.replaceState(null, "", location.pathname + (u.size ? "?" + u : "") + location.hash);
}
function filtrar(m, rola){ Object.assign(F, m); limite = 24; $("#q").value = F.q; montarFiltros(); desenhar(); if (rola) $("#explorar").scrollIntoView(); }

/* sugestões enquanto digita */
let alvo = -1;
function sugerir(){
  const q = norm($("#q").value).trim(), ul = $("#sug"); alvo = -1;
  if (q.length < 2 || !C) return fechaSug();
  const s = new Map(), poe = (t, tipo, m) => { if (norm(t).includes(q) && s.size < 9 && !s.has(tipo + t)) s.set(tipo + t, [t, tipo, m]); };
  C.itens.forEach(i => poe(i.titulo, "publicação", { ir: linkDe(i) }));
  C.itens.forEach(i => i.autores.forEach(a => poe(a.nome, "autoria", { autor: String(a.id), q: "" })));
  C.itens.forEach(i => i.palavras.forEach(p => poe(p, "palavra-chave", { q: p })));
  C.categorias.filter(c => c.pai_id && C.itens.some(i => i.categoria === c.id)).forEach(c => poe(c.nome, "categoria", { cat: String(c.id), grupo: "", q: "" }));
  ul._m = [...s.values()];
  ul.innerHTML = ul._m.map(([t, tipo], k) => `<li role="option" id="sug${k}" data-s="${k}" aria-selected="false">${esc(t)}<small>${tipo}</small></li>`).join("");
  ul.hidden = !ul._m.length; $("#q").setAttribute("aria-expanded", !ul.hidden); $("#q").removeAttribute("aria-activedescendant");
}
function fechaSug(){ $("#sug").hidden = true; $("#q").setAttribute("aria-expanded", "false"); $("#q").removeAttribute("aria-activedescendant"); alvo = -1; }
function escolher(k){ const m = $("#sug")._m[k][2]; fechaSug(); if (m.ir) location.href = m.ir; else filtrar(m, true); }

/* ---------- números ---------- */
function numeros(){
  const I = C.itens, n = f => I.filter(f).length, soma = k => I.reduce((s, i) => s + i[k], 0), prod = C.categorias.find(c => !c.pai_id && norm(c.nome) === "produtos educacionais")?.id;
  const pess = new Map(I.flatMap(i => i.autores).filter(a => a.vinculo !== "coletivo").map(a => [a.id, a]));
  const K = [["Publicações no portal", I.length, {}], ["Artigos", n(i => i.natureza === "artigo"), { nat: "artigo" }], ["Livros e e-books", n(i => i.natureza === "livro"), { nat: "livro" }], ["Capítulos de livros", n(i => i.natureza === "capitulo"), { nat: "capitulo" }],
    ["Trabalhos em eventos", n(i => i.natureza === "anais"), { nat: "anais" }], ["Jogos educacionais", n(i => i.natureza === "jogo"), { nat: "jogo" }], ["Experimentos", n(i => i.natureza === "experimento"), { nat: "experimento" }], ["Produtos educacionais", n(i => pai(i) === prod), { grupo: String(prod) }],
    ["Plataformas digitais", n(i => i.natureza === "plataforma"), { nat: "plataforma" }], ["RA, RV e modelos 3D", n(i => i.natureza === "rarv"), { nat: "rarv" }], ["Materiais didáticos", n(i => i.natureza === "material"), { nat: "material" }], ["Pessoas autoras", pess.size], ["Estudantes autores", [...pess.values()].filter(a => a.vinculo === "estudante").length],
    ["Leituras", soma("vistas")], ["Downloads", soma("downloads")], ["Compartilhamentos", soma("compart")]];
  $("#kpis").innerHTML = K.map(([t, v, f]) => f ? `<button class="kpi" type="button" data-kpi='${JSON.stringify(f)}'><b>${num(v)}</b><span>${t}</span></button>` : `<div class="kpi"><b>${num(v)}</b><span>${t}</span></div>`).join("");
}

/* ---------- gráficos ---------- */
const G = { dim: "ano", med: "n", forma: "barras", linha: "", grupo: "", de: "", ate: "" };
const DIMS = { ano: ["ano", i => [i.ano]], grupo: ["grupo", i => [C.cats.get(pai(i))?.nome || "Outros"]], nat: ["tipo", i => [NAT[i.natureza]]], linha: ["Linha de Pesquisa", i => i.linhas.map(l => "Linha " + l)], nivel: ["nível de ensino", i => i.niveis], area: ["área", i => [i.area || "Não informada"]], inst: ["instituição", i => [i.instituicao || "Não informada"]], aces: ["recurso de acessibilidade", i => i.acessib.map(a => ACESSIB[a])], palavra: ["palavra-chave", i => i.palavras] };
const VARIOS = ["linha", "nivel", "aces", "palavra"];
function montarGrafico(){
  const anos = unicos(C.itens.map(i => i.ano)).map(a => [a, a]), s = (k, r, l, tudo) => `<label>${r}<select data-g="${k}">${tudo ? `<option value="">${tudo}</option>` : ""}${opcoes(l, G[k])}</select></label>`;
  $("#g-filtros").innerHTML = s("med", "Mostrar", Object.entries(MEDIDAS)) + s("dim", "Por", Object.entries(DIMS).map(([k, d]) => [k, d[0][0].toUpperCase() + d[0].slice(1)])) + s("forma", "Como", [["barras", "Barras"], ["linhas", "Linhas (só por ano)"], ["setores", "Setores"]]) + s("linha", "Linha de Pesquisa", Object.entries(LINHAS).map(([n, t]) => [n, `${n} · ${t}`]), "Todas") + s("grupo", "Grupo", C.categorias.filter(c => !c.pai_id).map(c => [c.id, c.nome]), "Todos") + s("de", "De", anos, "Início") + s("ate", "Até", anos, "Hoje");
}
let chartJs;
const carregarChart = () => chartJs ??= window.Chart ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js"; s.onload = ok; s.onerror = () => { chartJs = null; no(); }; document.head.append(s); });
const tabela = (cab, l) => `<table><thead><tr>${cab.map(c => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${l.map(r => `<tr>${r.map((v, k) => k ? `<td>${num(v)}</td>` : `<th scope="row">${esc(v)}</th>`).join("")}</tr>`).join("")}</tbody></table>`;
async function grafico1(){
  const l = C.itens.filter(i => (!G.linha || i.linhas.includes(+G.linha)) && (!G.grupo || pai(i) === +G.grupo) && (!G.de || i.ano >= +G.de) && (!G.ate || i.ano <= +G.ate)), por = new Map();
  if (G.dim === "ano" && l.length) { const a = l.map(i => i.ano), x = Math.min(...a), y = Math.max(...a); for (let k = x; k <= y; k++) por.set(k, 0); }
  l.forEach(i => DIMS[G.dim][1](i).forEach(k => por.set(k, (por.get(k) || 0) + (G.med === "n" ? 1 : i[G.med]))));
  let d = [...por]; if (G.dim !== "ano") d.sort((a, b) => G.dim === "linha" ? a[0].localeCompare(b[0]) : b[1] - a[1]); if (G.dim === "palavra") d = d.slice(0, 15);
  const varios = VARIOS.includes(G.dim), forma = G.forma === "linhas" && G.dim === "ano" ? "line" : G.forma === "setores" && !varios ? "pie" : "bar";
  const tit = `${MEDIDAS[G.med]} por ${DIMS[G.dim][0]}`, vazio = !d.length || d.every(x => !x[1]);
  $("#g-titulo").textContent = tit; $("#g1-tab").innerHTML = tabela([DIMS[G.dim][0], MEDIDAS[G.med]], d);
  $("#g-nota").textContent = varios ? "Uma produção pode estar em mais de um grupo, então a soma pode passar do total." + (G.forma === "setores" ? " Por isso este gráfico não usa setores." : "") + (G.dim === "palavra" ? " Mostra as 15 mais frequentes." : "") : G.forma === "linhas" && G.dim !== "ano" ? "Linhas só fazem sentido ao longo dos anos; aqui usamos barras." : "";
  $("#g-vazio").hidden = !vazio; $("#g1").hidden = vazio; $("#g1").setAttribute("aria-label", `${tit}: ${d.map(x => `${x[0]}, ${x[1]}`).join("; ")}`);
  grafs.g1?.destroy(); if (vazio) { grafs.g1 = null; return; }
  const T = GEPTEC_GRAF.tema("petroleo", { escuro: escuro() }), deitada = forma === "bar" && G.dim !== "ano" && G.dim !== "linha";
  grafs.g1 = new Chart($("#g1"), { type: forma, data: { labels: d.map(x => String(x[0])), datasets: [forma === "pie" ? { data: d.map(x => x[1]), ...T.porItem(d.length) } : T.serie(0, { label: MEDIDAS[G.med], data: d.map(x => x[1]) }, forma)] },
    options: T.opcoes({ indexAxis: deitada ? "y" : "x", plugins: { legend: { display: forma === "pie" } }, ...(forma === "pie" ? { scales: { x: { display: false }, y: { display: false } } } : deitada ? { scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { ticks: { autoSkip: false } } } } : {}) }) });
  grafs.g1._t = tit;
}
async function grafico2(){
  const ev = { ver: "Leituras", baixar: "Downloads", compartilhar: "Compartilhamentos" }, meses = unicos(acessos.map(a => a.mes)), v = (m, e) => +(acessos.find(a => a.mes === m && a.evento === e)?.n || 0), rot = m => m.split("-").reverse().join("/");
  $("#g2-vazio").hidden = !!meses.length; $("#g2").hidden = !meses.length;
  $("#g2-tab").innerHTML = meses.length ? tabela(["Mês", ...Object.values(ev)], meses.map(m => [rot(m), ...Object.keys(ev).map(e => v(m, e))])) : "";
  grafs.g2?.destroy(); if (!meses.length) { grafs.g2 = null; return; }
  $("#g2").setAttribute("aria-label", "Acessos por mês: " + meses.map(m => `${rot(m)}: ${Object.keys(ev).map(e => `${v(m, e)} ${ev[e].toLowerCase()}`).join(", ")}`).join("; "));
  const T = GEPTEC_GRAF.tema("petroleo", { escuro: escuro() });
  grafs.g2 = new Chart($("#g2"), { type: "line", data: { labels: meses.map(rot), datasets: Object.entries(ev).map(([e, t], k) => T.serie(k, { label: t, data: meses.map(m => v(m, e)) }, "line")) }, options: T.opcoes(T.legendaLinhas()) });
  grafs.g2._t = "Leituras, downloads e compartilhamentos por mês";
}
const graficos = () => carregarChart().then(() => { grafico1(); grafico2(); }).catch(() => { $$("#g1,#g2").forEach(c => c.hidden = true); $("#g-vazio").hidden = false; $("#g-vazio").textContent = "O gráfico não carregou. Os dados estão na tabela abaixo."; });

/* ---------- linhas de pesquisa ---------- */
function linhas(){
  const S = window.GEPTEC || { linhas: [], membros: [] }, n = +(location.hash.match(/^#linha-([1-5])$/) || [])[1], el = $("#linhas-corpo"), de = k => C.itens.filter(i => i.linhas.includes(k));
  if (!n) {
    el.innerHTML = `<div class="linhas">${S.linhas.map(l => `<article class="linha" style="--c:var(--l${l.n})"><header><div class="ic" aria-hidden="true">${esc(l.icone)}</div><div><div class="num">Linha ${l.n}</div><h3>${esc(l.nome)}</h3></div></header><p>${esc(l.desc)}</p>
      <div class="meta"><span><b>${de(l.n).length}</b> no portal</span><span><b>${S.membros.filter(m => m.linhas?.includes(l.n)).length}</b> pesquisadores</span></div><footer><a class="btn sm pri" href="#linha-${l.n}">Abrir a linha</a></footer></article>`).join("")}</div>`;
    return;
  }
  const l = S.linhas.find(x => x.n === n) || { nome: LINHAS[n], desc: "" }, I = de(n), m = S.membros.filter(x => x.linhas?.includes(n)), bib = I.filter(i => ["artigo", "livro", "capitulo", "anais", "academico", "relatorio"].includes(i.natureza)), pro = I.filter(i => !bib.includes(i)), prj = C.projetos.filter(p => String(p.linhas).split(",").map(Number).includes(n)), anos = new Map();
  I.forEach(i => anos.set(i.ano, (anos.get(i.ano) || 0) + 1)); const mx = Math.max(1, ...anos.values());
  const imgs = I.filter(i => i.capa);
  el.innerHTML = `<div class="pb-sec" style="border-left:8px solid var(--l${n})"><a class="btn sm" href="#linhas">← Todas as linhas</a><h2 style="margin-top:12px">Linha ${n} · ${esc(l.nome)}</h2><p class="pb-texto">${esc(l.desc)}</p>
      <div class="pb-kpis">${[["Publicações e produtos", I.length], ["Produção bibliográfica", bib.length], ["Produtos e tecnologias", pro.length], ["Pesquisadores", m.length], ["Projetos cadastrados", prj.length], ["Leituras", I.reduce((s, i) => s + i.vistas, 0)], ["Downloads", I.reduce((s, i) => s + i.downloads, 0)]].map(([t, v]) => `<div class="kpi"><b>${num(v)}</b><span>${t}</span></div>`).join("")}</div></div>
    ${anos.size ? `<div class="pb-sec"><h2>Produções por ano</h2>${tabela(["Ano", "Produções"], [...anos].sort((a, b) => a[0] - b[0])).replace(/<td>(\d+)<\/td>/g, (t, v) => `<td style="width:75%"><span style="display:inline-block;height:14px;border-radius:4px;vertical-align:middle;margin-right:8px;background:var(--l${n});width:${Math.round(v / mx * 80)}%"></span>${v}</td>`)}</div>` : ""}
    <div class="pb-sec"><h2>Pesquisadores</h2>${m.length ? `<ul>${m.map(x => `<li><b>${esc(x.nome)}</b>${x.papel ? ` · ${esc(x.papel)}` : ""}${x.orcid ? ` · <a href="https://orcid.org/${esc(x.orcid)}" target="_blank" rel="noopener">ORCID</a>` : ""}${x.lattes ? ` · <a href="${esc(x.lattes)}" target="_blank" rel="noopener">Lattes</a>` : ""}</li>`).join("")}</ul>` : "<p>Nenhum cadastrado nesta linha.</p>"}</div>
    <div class="pb-sec"><h2>Projetos</h2>${prj.length ? prj.map(p => `<h3>${esc(p.nome)}</h3><p class="pb-texto">${esc(p.descricao)}</p><p class="pb-nota">${[p.inicio && dataBR(p.inicio) + (p.fim ? " a " + dataBR(p.fim) : ""), p.instituicoes].filter(Boolean).map(esc).join(" · ")}</p>`).join("") : "<p>Nenhum projeto cadastrado nesta linha.</p>"}</div>
    <div class="tit"><h3 style="margin:8px 0;color:var(--navy)">Publicações</h3><button class="btn sm" type="button" data-so="${n}">Abrir na busca</button></div><div class="pb-grade">${bib.map(i => cartao(i)).join("") || "<p>Nenhuma publicação ainda.</p>"}</div>
    <h3 style="margin:22px 0 8px;color:var(--navy)">Produtos e tecnologias</h3><div class="pb-grade">${pro.map(i => cartao(i)).join("") || "<p>Nenhum produto ainda.</p>"}</div>
    ${imgs.length ? `<h3 style="margin:22px 0 8px;color:var(--navy)">Galeria</h3><div class="pb-grade galeria">${imgs.map(i => cartao(i, "galeria")).join("")}</div>` : ""}`;
}

/* ---------- aprender ---------- */
const achar = id => C.itens.find(i => i.id === id);
function aprender(){
  const L = C.ludicos, por = t => L.filter(x => x.tipo === t), doItem = x => { const i = achar(x.item_id); return i ? `<p class="pb-nota">A partir de <a href="${linkDe(i)}">${esc(i.titulo)}</a></p>` : ""; };
  const bloco = (t, l, f) => l.length ? `<div class="pb-sec"><h2>${t}</h2>${l.map(x => `<h3>${esc(x.titulo)}</h3>${f(x)}${doItem(x)}`).join("")}</div>` : "";
  const gl = por("glossario").flatMap(x => (x.dados.cartas || []).map(c => ({ ...c, item: x.item_id }))).sort((a, b) => a.frente.localeCompare(b.frente, "pt-BR"));
  $("#aprender-corpo").innerHTML = `<div class="pb-sec"><h2>Surpreenda-me</h2><p>Abra uma publicação ao acaso e comece pela leitura “Conheça”, feita para qualquer pessoa.</p><button class="btn pri" type="button" id="sorte">Sortear uma publicação</button></div>
    ${C.trilhas.length ? `<div class="pb-sec"><h2>Trilhas de aprendizagem</h2>${C.trilhas.map(t => `<h3>${esc(t.nome)}</h3><p>${esc(t.descricao)}</p><ol>${t.itens.map(achar).filter(Boolean).map(i => `<li><a href="${linkDe(i)}">${esc(i.titulo)}</a>${historico.ler().includes(i.id) ? " ✓ lida" : ""}</li>`).join("")}</ol>`).join("")}</div>` : ""}
    ${bloco("Curiosidades e descobertas", por("curiosidades"), x => cartas(x.dados.cartas))}
    ${bloco("Quizzes", por("quiz"), x => `<details><summary style="font-weight:800;cursor:pointer">Responder ${x.dados.questoes?.length || 0} questões</summary>${quiz(x.dados, x.id)}</details>`)}
    ${bloco("Cartões de estudo", por("flashcards"), x => cartas(x.dados.cartas))}
    ${gl.length ? `<div class="pb-sec"><h2>Glossário</h2><label class="pb-form" style="max-width:340px"><span class="sr">Buscar termo</span><input type="search" id="gl-q" placeholder="Buscar termo"></label><dl class="pb-ficha" id="gl" style="margin-top:12px">${gl.map(c => `<dt data-t="${esc(norm(c.frente))}">${esc(c.frente)}</dt><dd>${esc(c.verso)}</dd>`).join("")}</dl></div>` : ""}
    ${!L.length && !C.trilhas.length ? `<p class="pb-nota">Quizzes, glossário, curiosidades e trilhas aparecem aqui depois que a equipe cria e revisa cada um no Studio.</p>` : ""}`;
  $("#sorte").onclick = () => { const l = C.itens.filter(i => !historico.ler().includes(i.id)), x = l.length ? l : C.itens; if (x.length) location.href = linkDe(x[Math.floor(Math.random() * x.length)]); };
  $("#gl-q")?.addEventListener("input", e => $$("#gl dt").forEach(d => { d.hidden = d.nextElementSibling.hidden = !d.dataset.t.includes(norm(e.target.value)); }));
}

/* ---------- minha leitura: favoritos, coleções, histórico e recomendações ---------- */
function minha(){
  const fav = conta.favoritos.map(achar).filter(Boolean), his = historico.ler().map(achar).filter(Boolean), base = [...new Set([...fav, ...his])], vistos = new Set(base.map(i => i.id));
  const rec = base.length ? C.itens.filter(i => !vistos.has(i.id)).map(i => [base.reduce((s, b) => s + b.linhas.filter(l => i.linhas.includes(l)).length + 3 * b.palavras.filter(p => i.palavras.includes(p)).length + 2 * b.autores.filter(a => a.vinculo !== "coletivo" && i.autores.some(x => x.id === a.id)).length, 0), i]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]) : [];
  const ul = l => `<ul>${l.map(i => `<li><a href="${linkDe(i)}">${esc(i.titulo)}</a></li>`).join("")}</ul>`;
  $("#minha-corpo").innerHTML = `<div class="pb-sec"><h2>Favoritos</h2>${fav.length ? ul(fav) : "<p>Toque na estrela de uma publicação para guardá-la aqui.</p>"}${conta.eu ? "" : `<p class="pb-nota">Sem entrar, favoritos e histórico ficam só neste aparelho.</p>`}</div>
    <div class="pb-sec"><h2>Coleções</h2>${conta.eu ? `${conta.colecoes.map(c => `<h3>${esc(c.nome)}${c.trilha ? ' <span class="st publicado">trilha pública</span>' : ""}</h3><p>${esc(c.descricao)}</p>${ul(c.itens.map(achar).filter(Boolean))}<div class="bts"><button class="btn sm" type="button" data-col="${c.id}">Editar</button><button class="btn sm perigo" type="button" data-colx="${c.id}">Excluir</button></div>`).join("") || "<p>Junte publicações por aula, turma ou tema.</p>"}<div class="bts"><button class="btn" type="button" data-col="0">Nova coleção</button></div>` : `<p>Professores e estudantes podem montar coleções para suas aulas.</p><button class="btn" type="button" id="col-entrar">Entrar para criar</button>`}</div>
    ${rec.length ? `<h3 style="color:var(--navy)">Parecidas com o que você leu</h3><div class="pb-grade">${rec.map(i => cartao(i)).join("")}</div>` : ""}
    ${his.length ? `<div class="pb-sec" style="margin-top:14px"><h2>Histórico de leitura</h2>${ul(his)}<div class="bts"><button class="btn sm" type="button" id="his-limpa">Apagar histórico</button></div></div>` : ""}`;
  $("#col-entrar")?.addEventListener("click", () => entrar("Entre para criar coleções."));
  $("#his-limpa")?.addEventListener("click", () => { historico.limpar(); minha(); aprender(); });
}
function editarColecao(id){
  const c = conta.colecoes.find(x => x.id === id) || { nome: "", descricao: "", trilha: 0, itens: conta.favoritos };
  const d = janela(id ? "Editar coleção" : "Nova coleção", `<form class="pb-form"><label>Nome<input name="nome" required maxlength="120" value="${esc(c.nome)}"></label><label>Descrição<textarea name="descricao">${esc(c.descricao)}</textarea></label>
    <fieldset><legend>Publicações</legend><div class="pb-marcas" style="flex-direction:column;max-height:300px;overflow:auto;flex-wrap:nowrap">${C.itens.map(i => `<label><input type="checkbox" name="i" value="${i.id}"${c.itens.includes(i.id) ? " checked" : ""}>${esc(i.titulo)}</label>`).join("")}</div></fieldset>
    ${conta.eu.aprova ? `<label class="lado"><input type="checkbox" name="trilha"${c.trilha ? " checked" : ""}> Mostrar a todos como trilha de aprendizagem</label>` : ""}<div class="bts"><button class="btn pri">Salvar</button></div></form>`);
  $("form", d).onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), novos = f.getAll("i").map(Number);
    try { await api("colecao", { id: id || undefined, nome: f.get("nome"), descricao: f.get("descricao"), trilha: f.get("trilha") ? 1 : 0, itens: [...c.itens.filter(x => novos.includes(x)), ...novos.filter(x => !c.itens.includes(x))] }); d.close(); await carregarConta(); minha(); aviso("Coleção salva."); } catch (x) { aviso(x.message, true); }
  };
}

/* ---------- eventos da página ---------- */
document.addEventListener("change", e => {
  const f = e.target.dataset?.f, g = e.target.dataset?.g;
  if (f) { const m = { [f]: e.target.value }; if (f === "grupo") m.cat = ""; filtrar(m); $(`[data-f="${f}"]`)?.focus(); }
  if (g) { G[g] = e.target.value; carregarChart().then(grafico1).catch(() => {}); }
});
document.addEventListener("click", async e => {
  const t = e.target.closest("button,li[data-s]"); if (!t) { if (!e.target.closest(".pb-busca")) fechaSug(); return; }
  const d = t.dataset;
  if (d.s) escolher(+d.s);
  else if (d.visao) { F.visao = d.visao; $$("[data-visao]").forEach(b => b.setAttribute("aria-pressed", b === t)); desenhar(); }
  else if (d.tira) filtrar(d.tira === "*" ? Object.fromEntries(Object.keys(F).filter(k => k !== "visao" && k !== "ordem").map(k => [k, ""])) : { [d.tira]: "" });
  else if (d.kpi) filtrar({ ...Object.fromEntries(Object.keys(F).filter(k => k !== "visao").map(k => [k, ""])), ...JSON.parse(d.kpi) }, true);
  else if (d.so) filtrar({ linha: d.so }, true);
  else if (d.png && grafs[d.png]) GEPTEC_GRAF.salvar(grafs[d.png], "geptec-publicacoes-" + d.png, { titulo: grafs[d.png]._t, fonte: `Fonte: GEPTEC Publicações, ${new Date().toLocaleDateString("pt-BR")}`, ...(escuro() ? { fundo: "#14232f", corTexto: "#eef3f8" } : {}) });
  else if (d.col !== undefined) editarColecao(+d.col);
  else if (d.colx && await confirma("Excluir coleção", "As publicações continuam no portal; só a coleção é apagada.", "Excluir")) { try { await api("colecao_excluir", { id: +d.colx }); await carregarConta(); minha(); } catch (x) { aviso(x.message, true); } }
  else if (d.fav) setTimeout(() => C && minha(), 400);
});
$("#mais-itens").onclick = () => { limite += 24; desenhar(); };
$("#falar").onclick = () => pedido();
$("#busca").onsubmit = e => { e.preventDefault(); if (alvo >= 0) return escolher(alvo); fechaSug(); filtrar({ q: $("#q").value.trim() }, true); };
$("#q").addEventListener("input", sugerir);
$("#q").addEventListener("keydown", e => {
  const n = $("#sug")._m?.length || 0; if (e.key === "Escape") return fechaSug(); if ($("#sug").hidden || !["ArrowDown", "ArrowUp"].includes(e.key)) return;
  e.preventDefault(); alvo = (alvo + (e.key === "ArrowDown" ? 1 : -1) + n + (alvo < 0 && e.key === "ArrowUp" ? 1 : 0)) % n;
  $$("#sug li").forEach((l, k) => l.setAttribute("aria-selected", k === alvo)); $("#q").setAttribute("aria-activedescendant", "sug" + alvo); $("#sug" + alvo).scrollIntoView({ block: "nearest" });
});
addEventListener("hashchange", () => { if (!C) return; linhas(); if (/^#linha-/.test(location.hash)) $("#linhas").scrollIntoView(); });
addEventListener("tema", () => C && graficos());

/* ---------- início ---------- */
$("#q").value = F.q;
ligarQuiz();
try {
  const [c, ac] = await Promise.all([api("catalogo"), api("acessos").catch(() => ({ meses: [] })), carregarConta()]);
  C = c; C.cats = new Map(C.categorias.map(x => [x.id, x])); acessos = ac.meses;
  try { const g = (await (await fetch(RAIZ + "api/geptec-conteudo.php", { cache: "no-cache" })).json()).dados; if (g?.membros && window.GEPTEC) window.GEPTEC.membros = g.membros; } catch { /* usa o dados.js */ }
  ligarCartoes(achar); montarFiltros(); if (["nat", "de", "ate", "autor", "nivel", "area", "inst", "aces", "lic", "sit", "acesso"].some(k => F[k])) $("#mais").open = true;
  desenhar(); numeros(); montarGrafico(); linhas(); aprender(); minha();
  $("#gerado").textContent = "Dados contados em " + new Date(C.gerado_em).toLocaleString("pt-BR") + ". Atualização a cada 5 minutos.";
  if (location.hash.length > 1) document.getElementById(/^#linha-/.test(location.hash) ? "linhas" : location.hash.slice(1))?.scrollIntoView();
  new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); graficos(); } }, { rootMargin: "600px" }).observe($("#numeros"));
} catch (e) { $("#qtd").textContent = ""; $("#erro").hidden = false; $("#erro").textContent = e.status === undefined ? "A página teve um problema ao montar as publicações. Recarregue para tentar de novo." : e.message; if (e.status === undefined) console.error(e); }
