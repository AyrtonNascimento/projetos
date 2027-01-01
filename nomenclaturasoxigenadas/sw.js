/* OxiNomes · funcionar sem internet (service worker)
   Guarda a página, os módulos, os conteúdos do OrganiLab, o three.js e os scripts do portal.
   Módulos sem carimbo ?v=: rede primeiro. O servidor (api/, .php) nunca vem do cache.
   Módulo novo entra em MODULOS (confira com: node ../ferramentas/conferir-offline.mjs nomenclaturasoxigenadas). */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "oxinomes-" + V, EXTERNO = "oxinomes-externo";
const MODULOS = ["aparencia","app","aprender","arte","auditoria","captura","cartas","cartastela","desafio","desafios","desempenho","em3d","inicio","jogar","kit","laboratorio","leque3d","mascote","mesa-comum","mesaonline","moleculas","motor","offline","partes","passos","pergunta","progresso","rede","sala","sobre","treino","util","ver3d","xp"], LAB = ["app","aprender","biblioteca","blocos","cartoes","codigos","comparar","festa","funcoes","investigar","mapa","marcador","mascote","molecula","mundo","palco3d","ra","retrato","rv","unidade","visor","xp","conteudo/cientistas","conteudo/indice","conteudo/investigacoes","conteudo/mundo","conteudo/util"];
const ARQUIVOS = [
  "./", "index.html", "lab.html", "manifest.webmanifest?v=on1", "../oxicartas/css/oxicartas.css?v=5", "css/oxinomes.css?v=5", ...MODULOS.map(m => `js/${m}.js`), ...LAB.map(m => `js/lab/${m}.js`), "js/app.js?v=4", "js/lab/app.js?v=2", "css/lab-claro.css?v=2", "dados/moleculas.json", "../oxicartas/css/lab.css?v=2", "../dadosoxigenados/css/oxigenodados.css?v=4", "js/kit.js?v=1", "dados/moleculas3d.json", "geptec-kit.js?v=20270101v",
  "geptec-circulo.png", "geptec-horizontal.png", "ifal-horizontal.png", "ifal-vertical.png", "icone-192.png?v=on1", "icone-512.png?v=on1",
  "../oxicartas/js/lab/funcoes.js", "../roletasdonox/js/unidade.js", "../roletasdonox/js/rede.js", ...["conteudo/oxigenadas", "conteudo/util", "conteudo/fundamentos", "conteudo/mistas", "conteudo/investigacoes", "conteudo/mundo", "estrutura", "nomenclatura", "desenho2d", "propriedades", "quim3d", "atividades", "mecanismo", "grafico", "ensaios", "vivo"].map(m => `../organica/js/${m}.js`),
  "../organica/dados/estruturas.json", "../organica/dados/moleculas.json", "../organica/lib/openchemlib.js", "../organica/lib/openchemlib-dados.json",
  ...["butlerov", "chevreul", "dumas", "hofmann", "liebig", "lister", "pasteur", "williamson", "wohler", "wurtz"].map(f => `../dadosoxigenados/img/cientistas/${f}.jpg`), "../geometriamolecular/vendor/three/three.module.min.js", "../zip.js?v=1", "../geometriamolecular/vendor/qrcode/qrcode.js", "../geometriamolecular/vendor/aruco/aruco.js?v=1",
  ...["util", "visor3d", "quimica", "vsepr"].map(m => `../geometriamolecular/js/${m}.js`),
  ...["controls/OrbitControls", "exporters/GLTFExporter", "exporters/USDZExporter", "libs/fflate.module"].map(m => `../geometriamolecular/vendor/three/addons/${m}.js`),
  ...["mascote", "palco", "personagens"].map(m => `../mascote/${m}.js`),
  "../auth.js?v=28", "../acessibilidade.js?v=2", "../compartilhar.js?v=1", "../contador.js?v=2", "../captura.js?v=7", "../logo-jogo.js?v=2", "../capdom.js?v=2", "../mp4inteiro.js?v=1", "../3d/botao.js?v=1"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("oxinomes-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · OxiNomes</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#14213D">
<h1>Sem internet</h1><p>Esta página precisa de conexão. O jogo funciona sem internet:</p><p><a href="./" style="color:#07512a">Abrir o OxiNomes</a></p></body></html>`;

/* rede primeiro, com prazo: se a rede não responder em 4 s e houver cópia, usa a cópia */
function redePrimeiro(e, req, cacheNome, chave) {
  const guardar = r => { if (r && (r.ok || r.type === "opaque")) { const c = r.clone(); caches.open(cacheNome).then(k => k.put(chave || req, c)); } return r; };
  const rede = fetch(req).then(guardar);
  e.waitUntil(rede.catch(() => null));
  return new Promise(res => {
    let feito = false;
    const copia = () => caches.match(chave || req, { ignoreSearch: req.mode === "navigate" });
    const t = setTimeout(async () => { const g = await copia(); if (g && !feito) { feito = true; res(g); } }, 4000);
    rede.then(r => { if (!feito) { feito = true; clearTimeout(t); res(r); } })
      .catch(async () => { clearTimeout(t); if (feito) return; feito = true;
        res((await copia()) || (req.mode === "navigate" ? (await caches.match("index.html")) || new Response(SEM_INTERNET, { headers: { "Content-Type": "text/html; charset=utf-8" } }) : Response.error())); });
  });
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                                   // envios (progresso, salas) vão sempre à rede
  const url = new URL(req.url), mesmo = url.origin === self.location.origin;
  if (mesmo && (url.pathname.includes("/api/") || url.pathname.endsWith(".php"))) return;   // servidor: nunca do cache
  if (req.mode === "navigate") {
    const chave = new URL(url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname, url.origin).href;
    if (/\/nomenclaturasoxigenadas\/(index\.html|lab\.html)?$/.test(url.pathname)) return e.respondWith(redePrimeiro(e, req, CACHE, chave));
    return e.respondWith(fetch(req).catch(async () => (await caches.match(chave)) || new Response(SEM_INTERNET, { headers: { "Content-Type": "text/html; charset=utf-8" } })));
  }
  if (mesmo && url.search.includes("v=")) {                           // com carimbo ?v=: o guardado vale
    e.respondWith(caches.match(req).then(g => g || fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); }
      return r;
    })));
    return;
  }
  e.respondWith(redePrimeiro(e, req, mesmo ? CACHE : EXTERNO));        // módulos sem carimbo, dados e de fora: rede primeiro
});
