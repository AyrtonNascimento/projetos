/* GEPTEC Publicações · página de uma publicação: abas, leitura, mídia, citação e relacionadas. */
import { $, $$, esc, RAIZ, PORTAL, num, dataBR, dataPub, tam, SITUACOES, ACESSIB, REDES, api, aviso, janela, conta, carregarConta, entrar, historico, evento, tema, linkDe, arquivo, cartao, ligarCartoes, compartilhar, verQR, favoritar, copiar, baixarTexto } from "./base.js";
import { citar, marcas, semMarcas } from "./citar.js";
import { quiz, cartas, ligarQuiz } from "./ludico.js";
import { pedido } from "./pedido.js";
import { painel } from "./painel-dados.js";
import { parecidas } from "./dash-dados.js";

const { item: i, campos: CAMPOS } = JSON.parse($("#item").textContent), D = i.dados || {}, cit = citar(i, linkDe(i));
let relacionadas = null, cat = [];
const catalogo = api("catalogo").then(c => cat = c.itens).catch(() => []);
const nt = v => `<p class="pb-texto">${esc(v)}</p>`;
const bloco = (t, h) => h ? `<section class="pb-sec" style="padding:18px 20px"><h2>${esc(t)}</h2>${h}</section>` : "";
const campo = (g, c) => { const [rot, tp] = CAMPOS[g].campos[c], v = D[g]?.[c]; return v ? bloco(rot, tp === "url" ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>` : nt(v)) : ""; };
const grupo = (g, fora = []) => Object.keys(CAMPOS[g].campos).filter(c => !fora.includes(c)).map(c => campo(g, c)).join("");
const selo = m => `<p class="pb-nota">${m.origem === "ia" ? "Feito com ajuda de inteligência artificial a partir da publicação e revisado por uma pessoa da equipe." : "Feito pela equipe a partir da publicação."}${m.aprovado_em ? ` Aprovado em ${dataBR(m.aprovado_em)}.` : ""}</p>`;
const PEDAG = ["guia-professor", "sequencia-didatica", "atividades", "discursivas", "quiz", "desafios", "flashcards", "glossario", "hq", "roteiro-experimental", "mapa-mental", "infografico"], mats = i.materiais.filter(m => !["entenda", "niveis", "dashboard"].includes(m.tipo));
function material(m){
  const d = m.dados; let h = "";
  if (d.paginas) h = `<div class="pb-slides" tabindex="0" role="group" aria-label="${esc(m.titulo)}. Role para o lado." data-mat="${m.id}">${d.paginas.map((p, k) => `<canvas data-k="${k}" width="300" height="300"></canvas>`).join("")}</div>${d.paginas.length > 1 ? `<div class="bts"><button class="btn sm" type="button" data-rola="-1">← Anterior</button><button class="btn sm" type="button" data-rola="1">Próximo →</button></div>` : ""}<details><summary style="font-weight:800;cursor:pointer;margin-top:8px">Ler em texto</summary>${d.paginas.map((p, k) => `<h3>${k + 1}. ${esc(p.titulo)}</h3>${nt([p.texto, ...(p.itens || [])].filter(Boolean).join("\n"))}`).join("")}</details>`;
  else if (d.questoes) h = quiz(d, m.id); else if (d.cartas) h = cartas(d.cartas);
  else if (d.componentes) h = painel(d.componentes);
  else h = (d.blocos || []).map(b => `<h3>${esc(b.titulo)}</h3>${nt(b.texto.replace("{CITACOES}", `ABNT\n${semMarcas(cit.ABNT)}\n\nAPA\n${semMarcas(cit.APA)}\n\nVancouver\n${cit.Vancouver}`))}`).join("");
  return bloco(m.titulo, h + selo(m));
}
/* vídeo e postagem só carregam depois do clique: antes disso nada é enviado às redes */
function rede(r){
  const yt = r.url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/), ig = r.url.match(/instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/), t = r.titulo || `${REDES[r.rede]} · publicação`;
  return `<div class="pb-sec"><h2>${esc(t)}</h2>${yt ? `<div data-emb="https://www.youtube-nocookie.com/embed/${yt[1]}"><button class="btn" type="button">▶ Carregar vídeo do YouTube</button></div>` : ig ? `<div data-emb="https://www.instagram.com/${ig[1]}/${ig[2]}/embed" data-alto="1"><button class="btn" type="button">Mostrar a postagem do Instagram</button></div>` : ""}
    <div class="bts"><a class="btn sm" href="${esc(r.url)}" target="_blank" rel="noopener">Abrir ${r.rede === "outra" ? "o link" : "no " + REDES[r.rede]}</a></div>${r.transcricao ? `<details><summary style="font-weight:800;cursor:pointer;margin-top:8px">Transcrição</summary>${nt(r.transcricao)}</details>` : yt ? `<p class="pb-nota">Este vídeo ainda não tem transcrição aqui.</p>` : ""}</div>`;
}
const E3D = /^model\//;
const midia = i.arquivos.filter(a => /^(image|audio|video)\//.test(a.mime) || E3D.test(a.mime));
const mid = a => { const u = arquivo(a.id), t = esc(a.titulo || a.nome); return `<figure>${/^image/.test(a.mime) ? `<img src="${u}" alt="${esc(a.alt || "")}" loading="lazy">` : /^audio/.test(a.mime) ? `<audio controls preload="none" src="${u}" style="width:100%"></audio>` : `<video controls preload="metadata" src="${u}" style="width:100%;border-radius:10px"></video>`}<figcaption class="pb-nota">${t}${a.origem ? " · " + esc(a.origem) : ""}</figcaption></figure>`; };
const ENT = D.entenda || {}, temNivel = ["conheca", "aprenda", "aprofunde"].filter(k => D.niveis?.[k]);
const B = D.biblio || {}, acesso = D.jogo?.jogar || D.plataforma?.acessar || D.experimento?.simulacao;
const ficha = () => [["Situação", SITUACOES[i.situacao]], ["Data", dataPub(i.data)], ...["veiculo", "livro", "organizadores", "volume", "numero", "paginas", "edicao", "local", "instituicao", "programa", "orientacao", "area", "idioma", "registro"].map(k => [k === "veiculo" ? { artigo: "Periódico", anais: "Evento", livro: "Editora", capitulo: "Editora" }[i.natureza] || "Editora ou repositório" : CAMPOS.biblio.campos[k][0].replace(/ \(.*/, ""), B[k]]), ["DOI", i.doi && `<a href="https://doi.org/${esc(i.doi)}" target="_blank" rel="noopener">${esc(i.doi)}</a>`, 1], ["ISBN", i.isbn], ["ISSN", i.issn],
  ["Licença", i.licenca === "reservados" ? "Todos os direitos reservados" : i.licenca || "Não informada"], ["Níveis de ensino", i.niveis.join(", ")], ["Projetos", i.projetos.map(p => p.nome).join("; ")], ["Publicação original", B.url && `<a href="${esc(B.url)}" target="_blank" rel="noopener">${esc(B.url)}</a>`, 1],
  ["Palavras-chave", i.palavras.map(p => `<a href="${PORTAL}?q=${encodeURIComponent(p)}#explorar">${esc(p)}</a>`).join(", "), 1], ["Acessos", `Neste portal: leituras ${num(i.vistas)}, downloads ${num(i.downloads)}, compartilhamentos ${num(i.compart)}`]].filter(x => x[1]).map(([t, v, h]) => `<dt>${t}</dt><dd>${h ? v : esc(v)}</dd>`).join("");

const AVISO = { preprint: "Este texto é um preprint: ainda não passou por avaliação por pares.", desenvolvimento: "Produto em desenvolvimento: ainda pode mudar e não concluiu a validação.", validacao: "Produto em validação: os resultados ainda estão sendo coletados e analisados." };
const ABAS = [
  ["visao", "Visão geral", () => `${AVISO[i.situacao] ? `<p class="pb-aviso-cx">${AVISO[i.situacao]}</p>` : ""}<div class="pb-dois"><div>${bloco("Resumo", i.resumo ? nt(i.resumo) : i.descricao && nt(i.descricao))}
    ${temNivel.length ? bloco("Escolha como quer ler", `<div class="seg" role="group" aria-label="Nível de leitura">${temNivel.map((k, n) => `<button type="button" class="seg-b" data-nivel="${k}" aria-pressed="${!n}">${{ conheca: "Conheça", aprenda: "Aprenda", aprofunde: "Aprofunde-se" }[k]}</button>`).join("")}</div><div id="nivel">${nt(D.niveis[temNivel[0]])}</div>`) : ""}
    ${campo("texto", "sumario")}${i.capitulos.length ? bloco("Capítulos no portal", `<ul>${i.capitulos.map(c => `<li><a href="${PORTAL}p/${esc(c.slug)}">${esc(c.titulo)}</a></li>`).join("")}</ul>`) : ""}${i.livro ? bloco("Faz parte do livro", `<a href="${PORTAL}p/${esc(i.livro.slug)}">${esc(i.livro.titulo)}</a>`) : ""}</div>
    <div>${i.capa ? `<img src="${arquivo(i.capa)}" alt="Capa de ${esc(i.titulo)}" style="border-radius:14px;width:100%;margin-bottom:14px">` : ""}${bloco("Ficha", `<dl class="pb-ficha" style="grid-template-columns:minmax(0,1fr);gap:2px">${ficha()}</dl>`)}
    ${bloco("Autoria", i.autores.map(a => `<p><b>${esc(a.nome)}</b>${a.instituicao ? `<br>${esc(a.instituicao)}` : ""}${a.orcid ? `<br><a href="https://orcid.org/${esc(a.orcid)}" target="_blank" rel="noopener">ORCID ${esc(a.orcid)}</a>` : ""}${a.lattes ? `<br><a href="${esc(a.lattes)}" target="_blank" rel="noopener">Currículo Lattes</a>` : ""}</p>`).join("") || "<p>Não informada.</p>")}<div id="valida"></div></div></div>`],
  ["dashboard", "Dashboard", () => `<div id="dash"><p role="status">Montando o dashboard…</p></div>`],
  ["entenda", "Entenda a pesquisa", () => Object.keys(ENT).some(k => ENT[k]) ? grupo("entenda") + `<p class="pb-nota">Texto em linguagem simples, revisado por pessoas da equipe. Para detalhes e citações, use a publicação original.</p>` : `<p class="pb-sec">A explicação em linguagem simples ainda está em revisão. Enquanto isso, veja o resumo na visão geral.</p>`],
  ["produto", { jogo: "O jogo", experimento: "O experimento" }[i.natureza] || "A plataforma", () => ["jogo", "experimento", "plataforma"].map(g => grupo(g)).join("")],
  ["fundamentacao", "Fundamentação científica", () => grupo("texto", ["sumario"])],
  ["multimidia", "Recursos multimídia", () => mats.filter(m => !PEDAG.includes(m.tipo)).map(material).join("") + midia.filter(a => E3D.test(a.mime)).map(a => bloco(a.titulo || a.nome, `<div data-3d="${a.id}" data-mime="${a.mime}" data-alt="${esc(a.alt)}"><button class="btn" type="button">Abrir o modelo 3D</button></div>${a.alt ? nt(a.alt) : ""}${D.plataforma?.alternativa ? `<h3>Sem realidade aumentada ou virtual</h3>${nt(D.plataforma.alternativa)}` : ""}`)).join("") + (midia.some(a => !E3D.test(a.mime)) ? bloco("Imagens, áudios e vídeos", `<div class="pb-midias">${midia.filter(a => !E3D.test(a.mime)).map(mid).join("")}</div>`) : "") + i.redes.map(rede).join("")],
  ["pedagogica", "Aplicação pedagógica", () => grupo("pedagogico") + mats.filter(m => PEDAG.includes(m.tipo)).map(material).join("")],
  ["arquivos", "Arquivos e downloads", () => { const p = i.arquivos.find(a => a.mime === "application/pdf"); return i.arquivos.length ? `<div class="pb-sec">${i.arquivos.map(a => `<div class="pb-arq"><div><b>${esc(a.titulo || a.nome)}</b><br><span class="pb-nota">${esc(a.nome.split(".").pop().toUpperCase())} · ${tam(a.tamanho)}${a.origem ? " · " + esc(a.origem) : ""}</span></div><div class="bts">${a.mime === "application/pdf" ? `<a class="btn sm" href="${arquivo(a.id)}" target="_blank" rel="noopener">Ler</a>` : ""}<a class="btn sm pri" href="${arquivo(a.id, 1)}" data-baixa>Baixar</a></div></div>`).join("")}</div>${p ? `<details id="leitor"><summary class="btn">Ler o PDF nesta página</summary><iframe class="pb-visor" title="Leitor de PDF: ${esc(i.titulo)}" data-src="${arquivo(p.id)}" style="margin-top:12px"></iframe></details>` : ""}` : `<p class="pb-sec">Nenhum arquivo para baixar aqui.${B.url || i.doi ? ` Consulte a <a href="${esc(B.url || "https://doi.org/" + i.doi)}" target="_blank" rel="noopener">publicação original</a>.` : ""}</p>`; }],
  ["citar", "Como citar", () => `<div class="pb-sec">${["ABNT", "APA", "Vancouver"].map(k => `<h3>${k}</h3><p class="pb-cit">${marcas(esc(cit[k]))}</p><button class="btn sm" type="button" data-copia="${k}">Copiar</button>`).join("")}<h3>Para gerenciadores de referências</h3><div class="bts"><button class="btn sm" type="button" data-cit="bib">Baixar BibTeX</button><button class="btn sm" type="button" data-cit="ris">Baixar RIS</button></div><p class="pb-nota">As referências saem dos dados cadastrados. Confira com as normas da sua instituição ou revista antes de usar.</p></div>`],
  ["acessibilidade", "Acessibilidade", () => `<div class="pb-sec"><h2>Recursos desta publicação</h2>${i.acessib.length ? `<ul>${i.acessib.map(a => `<li>${ACESSIB[a]}</li>`).join("")}</ul>` : "<p>Nenhum recurso informado no cadastro.</p>"}<h3>Nesta página</h3><p>O botão de acessibilidade, no canto da tela, muda letra, contraste, espaçamento e movimento e lê o texto em voz alta. Os gráficos têm tabela e os materiais visuais têm versão em texto.</p><div class="bts"><button class="btn" type="button" id="voz">🔊 Ouvir o resumo</button><button class="btn" type="button" id="dif">Contar uma dificuldade de acesso</button></div></div>`],
  ["relacionadas", "Publicações relacionadas", () => relacionadas === null ? "<p>Carregando…</p>" : relacionadas.length ? `<div class="pb-grade">${relacionadas.map(x => cartao(x)).join("")}</div>` : `<p class="pb-sec">Ainda não há outra publicação parecida no portal.</p>`]
].filter(([k, , f]) => !["produto", "fundamentacao", "multimidia", "pedagogica"].includes(k) || f());

/* ---------- abas ---------- */
$("#corpo").innerHTML = `<div class="pb-abas" role="tablist" aria-label="Partes da publicação">${ABAS.map(([k, t]) => `<button type="button" role="tab" id="t-${k}" aria-controls="p-${k}" data-aba="${k}">${t}</button>`).join("")}</div>${ABAS.map(([k]) => `<div role="tabpanel" id="p-${k}" aria-labelledby="t-${k}" tabindex="0" hidden></div>`).join("")}`;
let aberta = "";
function abrir(k, foco, url = true){
  const a = ABAS.find(x => x[0] === k) || ABAS[0]; k = a[0]; const p = $("#p-" + k);
  $$("[role=tab]").forEach(b => { const s = b.dataset.aba === k; b.setAttribute("aria-selected", s); b.tabIndex = s ? 0 : -1; if (s) { if (foco) b.focus(); const bx = b.parentElement; bx.scrollTo({ left: b.offsetLeft - bx.offsetLeft - 40 }); } });
  $$("[role=tabpanel]").forEach(x => x.hidden = x !== p);
  if (!p.innerHTML) { p.innerHTML = a[2](); desenhaMateriais(p); if (k === "visao") validacao(); if (k === "dashboard") dashboard(); }
  if (url && aberta) history.replaceState(null, "", "#" + k); aberta = k;
}
async function desenhaMateriais(p){
  const cs = $$("[data-mat]", p); if (!cs.length) return;
  const { desenhar } = await import("./render.js");
  for (const c of cs) { const m = i.materiais.find(x => x.id === +c.dataset.mat); for (const cv of $$("canvas", c)) await desenhar(cv, m.dados, +cv.dataset.k, m.visual, { ...i, link: linkDe(i) }, .6); }
}
const entrou = carregarConta();
async function dashboard(){
  const el = $("#dash");
  try { const [{ montar }, dados, c] = await Promise.all([import("./dash.js?v=2"), api("dash&id=" + i.id).catch(() => ({})), catalogo, entrou]); montar(el, i, { dados, catalogo: c, admin: !!conta.eu?.admin }); }
  catch (e) { console.error(e); el.innerHTML = `<p class="pb-aviso-cx" role="alert">O dashboard não carregou. Confira a internet e recarregue a página.</p>`; }
}
async function validacao(){
  const id = i.valida; if (!id) return;
  try {
    const { produtos } = await (await fetch(RAIZ + "api/valida.php?a=catalogo")).json(), p = produtos.find(x => x.id === id); if (!p) return;
    $("#valida").innerHTML = bloco("Validação do produto", `<p>${esc(p.nome)} é acompanhado pelo GEPTEC Valida${p.codigo ? `, com o código ${esc(p.codigo)}` : ""}. ${p.publico ? "Os resultados publicados estão na página da validação." : "Ainda não há resultados publicados."}</p><a class="btn sm" href="${RAIZ}geptec/validacao.html">Ver a validação</a>`);
  } catch { /* o bloco só não aparece */ }
}

/* ---------- 3D ---------- */
async function abrir3d(el){
  const url = arquivo(el.dataset["3d"]), alt = el.dataset.alt || "Modelo 3D"; el.innerHTML = "<p>Carregando o modelo…</p>";
  try {
    if (el.dataset.mime === "model/gltf-binary") {
      await import("https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js");
      el.innerHTML = `<model-viewer class="pb-3d" src="${url}" alt="${esc(alt)}" camera-controls ar touch-action="pan-y" shadow-intensity="1"><button slot="ar-button" class="btn pri" style="position:absolute;right:12px;bottom:12px">Ver no meu espaço (RA)</button></model-viewer><p class="pb-nota">Arraste para girar. Em celulares compatíveis, o botão abre o modelo em realidade aumentada.</p>`;
    } else await (await import("./stl.js")).verSTL(el, url, alt);
  } catch { el.innerHTML = `<p class="pb-erro">O modelo não abriu neste aparelho.</p><a class="btn" href="${url}&baixar=1">Baixar o arquivo</a>`; }
}

/* ---------- ações ---------- */
$("#acoes").innerHTML = `${acesso ? `<a class="btn pri" href="${esc(acesso)}" target="_blank" rel="noopener">${D.jogo?.jogar ? "▶ Jogar" : "Abrir"}</a>` : ""}${i.arquivos.some(a => a.mime === "application/pdf") ? `<button class="btn${acesso ? "" : " pri"}" type="button" data-ir="arquivos">Ler ou baixar</button>` : ""}<button class="btn ghost" type="button" data-ir="dashboard">Dashboard</button><button class="btn ghost" type="button" data-ir="citar">Citar</button><button class="btn ghost" type="button" id="comp">Compartilhar</button><button class="btn ghost" type="button" id="qr">QR Code</button><button class="btn ghost" type="button" id="favb"></button><button class="btn ghost" type="button" id="colb">Coleção</button><button class="btn ghost" type="button" id="corr">Pedir correção</button>`;
const pintaFav = () => { const s = conta.favoritos.includes(i.id); $("#favb").textContent = s ? "★ Nos favoritos" : "☆ Favoritar"; $("#favb").setAttribute("aria-pressed", s); };
document.addEventListener("click", async e => {
  const t = e.target.closest("button,a"); if (!t) return; const d = t.dataset;
  if (d.aba) abrir(d.aba);
  else if (d.ir) { abrir(d.ir); $("#corpo").scrollIntoView(); }
  else if (t.id === "comp") compartilhar(i); else if (t.id === "qr") verQR(i); else if (t.id === "corr") pedido(i);
  else if (t.id === "favb") { await favoritar(i.id); pintaFav(); }
  else if (t.id === "colb") colecao();
  else if (t.id === "dif") pedido(i);
  else if (t.id === "voz") { if (!window.GEPTEC_A11Y?.ler(`${i.titulo}. ${i.resumo || i.descricao}`)) aviso("Este navegador não tem leitura em voz alta.", true); }
  else if (d.copia) copiar(semMarcas(cit[d.copia])); else if (d.cit) baixarTexto(cit[d.cit], `${i.slug}.${d.cit}`);
  else if (d.nivel) { $$("[data-nivel]").forEach(b => b.setAttribute("aria-pressed", b === t)); $("#nivel").innerHTML = nt(D.niveis[d.nivel]); }
  else if ("baixa" in d) evento(i.id, "baixar");
  else if (d.rola) { const s = t.parentElement.previousElementSibling; s.scrollBy({ left: d.rola * (s.firstElementChild.offsetWidth + 12), behavior: "smooth" }); }
  else if (t.parentElement.dataset.emb) { const p = t.parentElement; p.innerHTML = `<iframe class="pb-video" style="${p.dataset.alto ? "aspect-ratio:auto;height:640px;max-width:480px" : ""}" src="${esc(p.dataset.emb)}" title="Conteúdo da rede social" allow="fullscreen; picture-in-picture" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`; }
  else if (t.parentElement.dataset["3d"]) abrir3d(t.parentElement);
});
document.addEventListener("toggle", e => { if (e.target.id === "leitor" && e.target.open) { const f = $("iframe", e.target); if (!f.src) { f.src = f.dataset.src; evento(i.id, "baixar"); } } }, true);
$("[role=tablist]").addEventListener("keydown", e => { const k = ABAS.findIndex(a => a[0] === aberta), n = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: ABAS.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); abrir(ABAS[(n + ABAS.length) % ABAS.length][0], true); });
addEventListener("hashchange", () => abrir(location.hash.slice(1), false, false));
function colecao(){
  if (!conta.eu) return entrar("Entre para guardar publicações em coleções.");
  const d = janela("Guardar em uma coleção", `<form class="pb-form">${conta.colecoes.length ? `<fieldset><legend>Minhas coleções</legend><div class="pb-marcas" style="flex-direction:column">${conta.colecoes.map(c => `<label><input type="checkbox" name="c" value="${c.id}"${c.itens.includes(i.id) ? " checked" : ""}>${esc(c.nome)}</label>`).join("")}</div></fieldset>` : ""}<label>Nova coleção<input name="nova" maxlength="120" placeholder="Ex.: 1º ano, tabela periódica"></label><div class="bts"><button class="btn pri">Salvar</button></div></form>`);
  $("form", d).onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), m = f.getAll("c").map(Number);
    try {
      for (const c of conta.colecoes) if (m.includes(c.id) !== c.itens.includes(i.id)) await api("colecao", { ...c, itens: m.includes(c.id) ? [...c.itens, i.id] : c.itens.filter(x => x !== i.id) });
      if (f.get("nova").trim()) await api("colecao", { nome: f.get("nova"), descricao: "", trilha: 0, itens: [i.id] });
      await carregarConta(); d.close(); aviso("Coleções atualizadas.");
    } catch (x) { aviso(x.message, true); }
  };
}

tema(); ligarQuiz(); ligarCartoes(id => cat.find(x => x.id === id));
abrir(location.hash.slice(1)); evento(i.id, "ver"); historico.por(i.id);
entrou.then(pintaFav);
catalogo.then(c => {
  relacionadas = parecidas(i, c).map(r => r.x);
  const p = $("#p-relacionadas"); if (p.innerHTML) p.innerHTML = ABAS.find(a => a[0] === "relacionadas")[2]();
});
