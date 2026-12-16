/* GEPTEC Recomenda · vitrine das obras publicadas no portal: categorias, obra da semana, filtros, citações, carrossel e sugestões.
   Usa o mesmo catálogo do portal. A coordenação retira obras, escreve o motivo e escolhe a da semana no painel. */
import { $, $$, esc, PORTAL, norm, num, dataBR, LINHAS, ACESSIB, api, aviso, janela, carregarConta, tema, linkDe, capa, autoresTxt, selosLinhas, cartao, ligarCartoes, copiar, conta } from "./base.js";
import { citar, marcas, semMarcas } from "./citar.js";

tema();
const tx = i => norm(`${i.titulo} ${i.categoria_nome} ${i.palavras.join(" ")} ${i.descricao}`), cat = i => norm(i.categoria_nome), tem = (i, ...c) => c.some(x => cat(i).startsWith(x));
/* as 12 categorias da página: [título, o que entra, regra, desenho do ícone]; uma obra pode estar em mais de uma */
const BLOCOS = {
  livros: ["Livros e e-books", "Livros, e-books e capítulos", i => ["livro", "capitulo"].includes(i.natureza), "M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14"],
  artigos: ["Artigos científicos", "Periódicos, anais e preprints", i => ["artigo", "anais"].includes(i.natureza), "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"],
  revistas: ["Revistas e periódicos", "Onde os artigos do grupo saíram", i => i.natureza === "artigo" && !!i.veiculo, "M4 5h12v15H5a1 1 0 0 1-1-1zM16 9h4v10a1 1 0 0 1-1 1h-3M7 9h6M7 13h6M7 16h4"],
  teses: ["Teses e dissertações", "Teses, dissertações e TCC", i => i.natureza === "academico", "M2 9l10-5 10 5-10 5zM6 11.5V17c3 2.5 9 2.5 12 0v-5.5M22 9v6"],
  jogos: ["Jogos educativos", "Digitais e analógicos", i => i.natureza === "jogo", "M7 8h10a5 5 0 0 1 4.8 6.4l-.6 2a2.3 2.3 0 0 1-4 .8L15.5 15h-7l-1.7 2.2a2.3 2.3 0 0 1-4-.8l-.6-2A5 5 0 0 1 7 8zM8 10v3M6.5 11.5h3M15.5 11.5h.01M17.5 11.5h.01"],
  experimentos: ["Experimentos", "Práticas, simuladores e laboratórios virtuais", i => i.natureza === "experimento" || tem(i, "laboratorios virtuais", "simuladores"), "M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 15h9"],
  tecnologias: ["Tecnologias educacionais", "Softwares, aplicativos, RA, RV e 3D", i => ["plataforma", "rarv"].includes(i.natureza), "M3 5h18v11H3zM8 20h8M12 16v4"],
  videos: ["Vídeos e documentários", "Vídeos, webinários e audiovisual", i => tem(i, "videos", "producoes audiovisuais", "webinarios", "palestras", "entrevistas", "podcasts") || !!i.redes?.some(r => r.rede === "youtube"), "M3 6h18v12H3zM10 9.5v5l4.5-2.5z"],
  portais: ["Portais e repositórios", "Plataformas e recursos abertos", i => tem(i, "plataformas digitais", "recursos educacionais abertos"), "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"],
  documentos: ["Documentos oficiais", "Relatórios, patentes e registros", i => i.natureza === "relatorio" || tem(i, "patentes"), "M6 3h8l4 4v14H6zM14 3v4h4M9 13l2 2 4-4"],
  inclusao: ["Inclusão e acessibilidade", "Materiais acessíveis e tecnologia assistiva", i => tem(i, "materiais pedagogicos acessiveis", "recursos de tecnologia assistiva") || /inclus|acessib|assistiv|desenho universal|libras|braille?/.test(tx(i)), "M12 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM5 9l7 1.5L19 9M12 10.5V15M12 15l-3 6M12 15l3 6"],
  produtos: ["Produtos educacionais", "Jogos, plataformas, materiais e sequências", i => ["jogo", "material", "plataforma", "rarv"].includes(i.natureza), "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"]
};
const ico = k => `<svg class="rc-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${BLOCOS[k][3]}"/></svg>`;
const ACESSO = { aberto: "Gratuito", pago: "Pago", restrito: "Restrito" }, vazioF = { bloco: "", q: "", autor: "", ano: "", area: "", nivel: "", linha: "", acesso: "" };
const F = { ...vazioF }, par = new URLSearchParams(location.search); Object.keys(F).forEach(k => F[k] = par.get(k) || ""); if (!BLOCOS[F.bloco]) F.bloco = "";
let I = [], R = {}, limite = 12;
const obras = n => `${num(n)} ${n === 1 ? "obra" : "obras"}`, area = i => i.area || "Não informada", original = i => i.doi ? "https://doi.org/" + i.doi : i.dados?.biblio?.url || "";
const passa = i => (!F.bloco || BLOCOS[F.bloco][2](i)) && (!F.autor || i.autores.some(a => a.id === +F.autor)) && (!F.ano || i.ano === +F.ano) && (!F.area || area(i) === F.area) && (!F.nivel || i.niveis.includes(F.nivel)) && (!F.linha || i.linhas.includes(+F.linha)) && (!F.acesso || i.acesso === F.acesso)
  && norm(F.q).split(/\s+/).every(p => !p || norm(`${i.titulo} ${i.subtitulo} ${i.autores.map(a => a.nome).join(" ")} ${i.palavras.join(" ")} ${i.descricao} ${i.categoria_nome} ${i.area} ${i.veiculo}`).includes(p));

/* ---------- obra da semana: escolha da coordenação ou, sem escolha válida, rodízio ---------- */
function daSemana(){
  const hoje = new Date(), iso = new Date(hoje - hoje.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), e = R.semana && (!R.semana.ate || R.semana.ate >= iso) && I.find(i => i.id === R.semana.id);
  if (e) return [e, "Escolha da coordenação" + (R.semana.ate ? ", até " + dataBR(R.semana.ate) : "")];
  const l = [...I].sort((a, b) => a.id - b.id);              // a semana começa na segunda-feira
  return [l[Math.floor((Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()) / 864e5 + 3) / 7) % l.length], "Rodízio automático: muda toda segunda-feira"];
}
function semana(){
  if (!I.length) return; const [i, por] = daSemana(), m = R.motivos?.[i.id], o = original(i);
  $("#semana-corpo").innerHTML = `<article class="rc-sem"><a class="pb-capa-l" href="${linkDe(i)}" tabindex="-1" aria-hidden="true">${capa(i)}</a><div>
    <p class="pb-cat">${esc(i.categoria_nome)} · ${i.ano}</p><h3><a href="${linkDe(i)}">${esc(i.titulo)}</a></h3><p class="pb-aut">${esc(autoresTxt(i))}</p>
    ${m ? `<p class="rc-mot"><b>Por que recomendamos:</b> ${esc(m)}</p>` : i.descricao ? `<p>${esc(i.descricao)}</p>` : ""}<div class="selos">${selosLinhas(i.linhas)}</div>
    <div class="bts">${o ? `<a class="btn pri" href="${esc(o)}" target="_blank" rel="noopener">Abrir a obra</a>` : ""}<a class="btn" href="${linkDe(i)}">Ver no portal</a><button class="btn" type="button" data-car="${i.id}">Criar carrossel</button></div>
    <p class="pb-nota">${por}</p></div></article>`;
}

/* ---------- categorias, filtros e obras ---------- */
function blocos(){
  $("#blocos").innerHTML = Object.entries(BLOCOS).map(([k, [t, d, f]]) => { const l = I.filter(f), n = l.length; return `<button type="button" class="rc-bloco" data-bloco="${k}" aria-pressed="${F.bloco === k}">${ico(k)}<b>${t}</b><span>${d}</span><small>${obras(n)}</small></button>`; }).join("");
}
const unicos = l => [...new Set(l.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), "pt-BR"));
function filtros(){
  const s = (k, rot, l, tudo) => `<label>${rot}<select data-f="${k}"><option value="">${tudo}</option>${l.map(([v, t]) => `<option value="${esc(v)}"${String(v) === F[k] ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`, p = l => l.map(x => [x, x]);
  $("#filtros").innerHTML = s("bloco", "Categoria", Object.entries(BLOCOS).map(([k, b]) => [k, b[0]]), "Todas") + s("autor", "Autor(a)", [...new Map(I.flatMap(i => i.autores.map(a => [a.id, a.nome])))].sort((a, b) => a[1].localeCompare(b[1], "pt-BR")), "Todos")
    + s("ano", "Ano", p(unicos(I.map(i => i.ano)).reverse()), "Todos") + s("area", "Área temática", p(unicos(I.map(area))), "Todas") + s("nivel", "Nível de ensino", p(unicos(I.flatMap(i => i.niveis))), "Todos")
    + s("linha", "Linha de Pesquisa", Object.entries(LINHAS).map(([n, t]) => [n, `${n} · ${t}`]), "Todas") + s("acesso", "Acesso", Object.entries(ACESSO), "Todos");
}
const extra = i => { const m = R.motivos?.[i.id], o = original(i); return `${m ? `<p class="rc-mot"><b>Por que recomendamos:</b> ${esc(m)}</p>` : ""}<div class="rc-mais">${o ? `<a class="btn sm pri" href="${esc(o)}" target="_blank" rel="noopener" aria-label="Abrir a obra ${esc(i.titulo)}">Abrir a obra</a>` : ""}<button class="btn sm" type="button" data-cit="${i.id}" aria-label="Citar ${esc(i.titulo)}">Citar</button><button class="btn sm" type="button" data-car="${i.id}" aria-label="Criar carrossel de ${esc(i.titulo)}">Criar carrossel</button></div>`; };
const lista = () => I.filter(passa);
function desenhar(){
  const l = lista(), at = Object.entries(F).filter(([, v]) => v);
  $("#qtd").textContent = obras(l.length) + (F.bloco ? ` em ${BLOCOS[F.bloco][0]}` : "");
  $("#lista").innerHTML = l.length ? l.slice(0, limite).map(i => cartao(i, "cards", extra(i))).join("") : `<p class="pb-nota">${F.bloco && at.length === 1 ? "Ainda não há obra do grupo publicada nesta categoria. Conhece uma? <a href=\"#sugerir\">Envie uma sugestão</a>." : "Nada encontrado com estes filtros."}</p>`;
  $("#mais").hidden = l.length <= limite; $("#limpar").hidden = !at.length; $$("[data-lote]").forEach(b => b.disabled = !l.length);
  $$("[data-bloco]").forEach(b => b.setAttribute("aria-pressed", b.dataset.bloco === F.bloco)); $$("#numeros [data-ir]").forEach(b => { const [k, v] = JSON.parse(b.dataset.ir); b.setAttribute("aria-pressed", F[k] === v); });
  const u = new URLSearchParams(at); history.replaceState(null, "", location.pathname + (u.size ? "?" + u : "") + location.hash);
}
function filtrar(m, rola){ Object.assign(F, m); limite = 12; $("#q").value = F.q; filtros(); desenhar(); if (rola) $("#obras").scrollIntoView(); }

/* ---------- números: cada barra é um filtro ---------- */
function numeros(){
  const pess = new Set(I.flatMap(i => i.autores).filter(a => a.vinculo !== "coletivo").map(a => a.id)), usadas = Object.values(BLOCOS).filter(b => I.some(b[2])).length;
  $("#kpis").innerHTML = [["Obras recomendadas", I.length], ["Categorias com obras", `${usadas} de 12`], ["Áreas temáticas", new Set(I.map(i => i.area).filter(Boolean)).size], ["Pessoas autoras", pess.size], ["De acesso gratuito", I.filter(i => i.acesso === "aberto").length], ["Leituras no portal", I.reduce((s, i) => s + i.vistas, 0)]].map(([t, v]) => `<div class="kpi"><b>${typeof v === "number" ? num(v) : v}</b><span>${t}</span></div>`).join("");
  const barras = (tit, k, l) => { const d = l.filter(x => x[2]).sort((a, b) => b[2] - a[2]), mx = Math.max(1, ...d.map(x => x[2])); return `<div class="card"><h3>${tit}</h3><ul class="rc-barras">${d.map(([v, t, n]) => `<li><button type="button" data-ir='${esc(JSON.stringify([k, v]))}' aria-pressed="false" aria-label="${esc(t)}: ${obras(n)}. Filtrar"><span>${esc(t)}</span><i style="--p:${n / mx}"></i><b>${num(n)}</b></button></li>`).join("")}</ul></div>`; };
  const por = (vs, f) => vs.map(v => [String(v), String(v), I.filter(i => f(i, v)).length]);
  $("#barras").innerHTML = barras("Por categoria", "bloco", Object.entries(BLOCOS).map(([k, b]) => [k, b[0], I.filter(b[2]).length])) + barras("Por área temática", "area", por(unicos(I.map(area)), (i, v) => area(i) === v))
    + barras("Por Linha de Pesquisa", "linha", Object.entries(LINHAS).map(([n, t]) => [n, `${n} · ${t}`, I.filter(i => i.linhas.includes(+n)).length])) + barras("Por nível de ensino", "nivel", por(unicos(I.flatMap(i => i.niveis)), (i, v) => i.niveis.includes(v)));
}

/* ---------- referências ---------- */
function citacao(i){
  const c = citar(i, linkDe(i)), d = janela("Citar esta obra", ["ABNT", "APA"].map(k => `<h3>${k}</h3><p class="pb-cit">${marcas(esc(c[k]))}</p><button class="btn sm" type="button" data-c="${k}">Copiar ${k}</button>`).join("") + `<p class="pb-nota">Montada com os dados cadastrados. Confira antes de usar em um trabalho.</p>`);
  $$("[data-c]", d).forEach(b => b.onclick = () => copiar(semMarcas(c[b.dataset.c])));
}
const referencias = norma => lista().map(i => semMarcas(citar(i, linkDe(i))[norma])).sort((a, b) => a.localeCompare(b, "pt-BR")).join("\n\n");

/* ---------- carrossel para as redes, desenhado no navegador ---------- */
const curto = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); if (s.length <= n) return s; const c = s.slice(0, n), f = c.lastIndexOf(". "); return f > n * .5 ? c.slice(0, f + 1) : c.slice(0, c.lastIndexOf(" ")) + "…"; };
const tag = p => "#" + p.split(/[\s\-–/]+/).map(x => x && x[0].toUpperCase() + x.slice(1)).join("").replace(/[^\p{L}\p{N}]/gu, "");
function slidesDaObra(i, x){
  const d = x.dados || {}, m = R.motivos?.[i.id], obj = String(d.pedagogico?.objetivos || "").split("\n").map(s => s.trim()).filter(Boolean).slice(0, 4), res = curto(x.resumo || i.descricao, 420);
  return [{ papel: "capa", titulo: i.titulo, texto: `${autoresTxt(i, 3)} · ${i.ano}` }, m && { titulo: "Por que recomendamos", texto: m }, res && { titulo: "Sobre a obra", texto: res }, obj.length > 1 && { titulo: "O que você vai aprender", itens: obj },
    { titulo: "Para quem é", itens: [`Tipo: ${i.categoria_nome}`, i.niveis.length && `Nível: ${i.niveis.join(", ")}`, i.area && `Área: ${i.area}`, `Linhas de Pesquisa: ${i.linhas.join(", ")}`, `Acesso: ${ACESSO[i.acesso]}`, i.acessib.length && `Acessibilidade: ${i.acessib.map(a => ACESSIB[a]).join(", ")}`].filter(Boolean) },
    { papel: "fim", titulo: "Explore. Descubra. Aprenda. Compartilhe.", texto: "A referência completa e o acesso à obra estão no portal GEPTEC Publicações." }].filter(Boolean);
}
function slidesDaLista(l){
  return [{ papel: "capa", titulo: F.bloco ? `GEPTEC Recomenda: ${BLOCOS[F.bloco][0]}` : "GEPTEC Recomenda", texto: `${obras(l.length)} para conhecer` },
    ...l.map(i => ({ titulo: i.titulo, texto: R.motivos?.[i.id] || i.descricao, itens: [`Autoria: ${autoresTxt(i, 2)}`, `Tipo: ${i.categoria_nome}, ${i.ano}`, i.niveis.length && `Nível: ${i.niveis.join(", ")}`, `Acesso: ${ACESSO[i.acesso]}`].filter(Boolean) })),
    { papel: "fim", titulo: "Explore. Descubra. Aprenda. Compartilhe.", texto: "Todas as obras, com resumo e referência, estão no GEPTEC Recomenda." }];
}
async function carrossel(i){
  let pag, item, leg;
  if (i) {
    let x = {}; try { x = (await api("item&s=" + encodeURIComponent(i.slug))).item; } catch (e) { aviso(e.message, true); return; }
    pag = slidesDaObra(i, x); item = { ...i, categoria_nome: "GEPTEC Recomenda", link: linkDe(i) };
    leg = [`GEPTEC Recomenda: ${i.titulo}`, autoresTxt(i, 3), R.motivos?.[i.id] || i.descricao, "Leia e acesse: " + linkDe(i), [...new Set(["#GEPTEC", "#IFAL", ...i.palavras.slice(0, 5).map(tag)])].join(" ")];
  } else {
    const l = lista().slice(0, 8), u = PORTAL + "recomenda.html" + (F.bloco ? "?bloco=" + F.bloco : ""); pag = slidesDaLista(l); item = { titulo: "GEPTEC Recomenda", categoria_nome: "GEPTEC Recomenda", link: u };
    leg = ["GEPTEC Recomenda" + (F.bloco ? ": " + BLOCOS[F.bloco][0] : ""), l.map(o => `• ${o.titulo} (${autoresTxt(o, 2)})`).join("\n"), "Veja todas: " + u, [...new Set(["#GEPTEC", "#IFAL", ...l.flatMap(o => o.palavras.slice(0, 2)).map(tag)])].slice(0, 8).join(" ")];
  }
  const d = janela("Carrossel para as redes", `<p>${i ? esc(i.titulo) : `As ${Math.min(8, lista().length)} primeiras obras da lista filtrada.`}</p>
    <form class="pb-form"><div class="seg" role="group" aria-label="Formato">${[["4:5", "Retrato 4:5"], ["1:1", "Quadrado 1:1"]].map(([k, t], n) => `<button type="button" class="seg-b" data-fm="${k}" aria-pressed="${!n}">${t}</button>`).join("")}</div>
    <div class="pb-slides" tabindex="0" aria-label="Prévia do carrossel. Use as setas para rolar."></div>
    <label>Legenda (pode editar)<textarea rows="7">${esc(leg.filter(Boolean).join("\n\n"))}</textarea></label></form>
    <div class="bts"><button class="btn pri" type="button" data-zip>Baixar imagens</button><button class="btn" type="button" data-leg>Copiar legenda</button><button class="btn" type="button" data-x>Fechar</button></div><p class="pb-nota" role="status"></p>
    <p class="pb-nota">O pacote traz as imagens em ordem, a legenda e o texto alternativo de cada uma. Nada é publicado automaticamente: confira e poste pela conta do grupo.</p>`, { larga: true });
  const { desenhar: pinta } = await import("./render.js"), cx = $(".pb-slides", d), st = $("[role=status]", d); let mat;
  const alt = p => [p.titulo, p.texto, ...(p.itens || [])].filter(Boolean).join(". ").replace(/\.\. /g, ". ");
  const previa = async fm => { const eu = mat = { formato: fm, paginas: pag.map(p => ({ ...p, alt: alt(p) })) }; cx.innerHTML = ""; for (let k = 0; k < pag.length; k++) { const c = document.createElement("canvas"); await pinta(c, eu, k, {}, item, .6); if (mat !== eu) return; cx.append(c); } };
  $$("[data-fm]", d).forEach(b => b.onclick = () => { $$("[data-fm]", d).forEach(x => x.setAttribute("aria-pressed", x === b)); previa(b.dataset.fm); });
  $("[data-leg]", d).onclick = () => copiar($("textarea", d).value);
  $("[data-zip]", d).onclick = async e => {
    const bt = e.currentTarget; bt.disabled = true;
    try {
      const { montarZip, baixar } = await import("../../zip.js"), { limpo } = await import("./exportar.js"), eu = mat, arqs = [];
      for (let k = 0; k < eu.paginas.length; k++) { st.textContent = `Desenhando ${k + 1} de ${eu.paginas.length}…`; const c = document.createElement("canvas"); await pinta(c, eu, k, {}, item, 1); arqs.push({ nome: String(k + 1).padStart(2, "0") + ".png", blob: await new Promise(ok => c.toBlob(ok, "image/png")) }); }
      arqs.push({ nome: "legenda.txt", blob: new Blob(["﻿" + $("textarea", d).value.replace(/\r?\n/g, "\r\n")]) }, { nome: "texto-alternativo.txt", blob: new Blob(["﻿" + eu.paginas.map((p, k) => `Imagem ${k + 1}: ${p.alt}`).join("\r\n\r\n")]) });
      baixar(await montarZip(arqs), `recomenda-${limpo(item.titulo)}.zip`); st.textContent = "Pronto. O arquivo está nos seus downloads.";
    } catch (x) { console.error(x); st.textContent = "Não deu para gerar as imagens neste navegador."; }
    bt.disabled = false;
  };
  await previa("4:5");
}

/* ---------- início ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-bloco],[data-ir],[data-cit],[data-car],[data-lote]"); if (!b) return; const de = k => I.find(i => i.id === +b.dataset[k]);
  if (b.dataset.bloco) filtrar({ ...vazioF, bloco: F.bloco === b.dataset.bloco ? "" : b.dataset.bloco }, true);
  else if (b.dataset.ir) { const [k, v] = JSON.parse(b.dataset.ir); filtrar({ ...vazioF, [k]: F[k] === v ? "" : v }, true); }
  else if (b.dataset.cit) citacao(de("cit")); else if (b.dataset.car) carrossel(de("car")); else if (b.dataset.lote === "carrossel") carrossel(); else copiar(referencias(b.dataset.lote));
});
$("#filtros").onchange = e => filtrar({ [e.target.dataset.f]: e.target.value });
$("#q").value = F.q; $("#q").oninput = e => { F.q = e.target.value; limite = 12; desenhar(); };
$("#limpar").onclick = () => filtrar(vazioF); $("#mais").onclick = () => { limite += 12; desenhar(); };
$("#f-sug").onsubmit = async e => {
  e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), b = $("#f-sug .btn"); b.disabled = true;
  const T = { titulo: "Título", autores: "Autoria", categoria: "Categoria", link: "Link", motivo: "Por que recomendar" };
  try { await api("aviso", { tipo: "sugestao", site: f.site, contato: f.contato, mensagem: Object.entries(T).filter(([k]) => f[k]?.trim()).map(([k, t]) => `${t}: ${f[k].trim()}`).join("\n") }); e.target.reset(); $("#sug-ok").hidden = false; $("#sug-ok").focus(); }
  catch (x) { aviso(x.message, true); } b.disabled = false;
};
$("#sug-cat").innerHTML += Object.values(BLOCOS).map(b => `<option>${b[0]}</option>`).join("");
ligarCartoes(id => I.find(i => i.id === id));
const entrou = carregarConta();
try {
  const C = await api("catalogo"); R = C.recomenda || {}; const fora = new Set(R.fora || []); I = C.itens.filter(i => !fora.has(i.id)); await entrou;
  if (conta.eu?.aprova) $("#curar").hidden = false;
  semana(); blocos(); filtros(); numeros(); desenhar();
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
} catch (e) { if (e.status === undefined) console.error(e); $("#erro").textContent = e.message; $("#erro").hidden = false; $("#qtd").textContent = ""; }
