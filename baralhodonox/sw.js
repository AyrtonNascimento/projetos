/* Baralho do NOX Digital · funcionar sem internet (service worker)
   Guarda a página, os módulos, a química do DOMINOX e das Roletas do NOX, o three.js e os scripts do portal.
   Módulos sem carimbo ?v=: rede primeiro. O servidor (api/, .php) nunca vem do cache.
   Módulo novo entra em MODULOS (confira com: node ../ferramentas/conferir-offline.mjs baralhodonox). */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "baralhodonox-" + V, EXTERNO = "baralhodonox-externo";
const MODULOS = ["app","aprender","areas","arte","auditoria","captura-bn","cartas","cartastela","desempenho","inicio","jogar","leque3d","mascote","motor","offline","pergunta","revisao","sobre","util","xp"];
const ARQUIVOS = [
  "./", "index.html", "manifest.webmanifest?v=esc3", "css/baralhodonox.css?v=3", ...MODULOS.map(m => `js/${m}.js`), "js/app.js?v=3", "geptec-kit.js?v=20270101v",
  "geptec-circulo.png", "geptec-horizontal.png", "ifal-horizontal.png", "ifal-vertical.png", "icone-192.png?v=esc3", "icone-512.png?v=esc3",
  ...Array.from({ length: 56 }, (_, i) => `cartas/${String(i + 1).padStart(2, "0")}.webp`), "../dominodonox/js/pecas.js", "../dominodonox/js/regras.js", ...["bancada3d","calcular","cap","cena3d","conteudo","cotidiano","diario","enem","festa","figuras","imersao","laboratorio","mundo3d","objetos3d","ponte","professor","simulado","tabela","unidade","voz","nox/bancada","nox/banco","nox/cartas","nox/diario","nox/enem","nox/extras","nox/formas","nox/mundo","nox/oficina","nox/partida","nox/quimica","nox/roletas"].map(m => `../roletasdonox/js/${m}.js`), "../roletasdonox/css/ponte.css?v=1", ...["2017-104","2018-125","2019-98","2019-114","2019-123","2022-122","2024-120","2024b-128","2024b-129"].map(f => `../roletasdonox/enem/${f}.webp`), "../geometriamolecular/vendor/three/addons/exporters/USDZExporter.js", "../geometriamolecular/vendor/three/addons/libs/fflate.module.js", "../mascote/mascote.js", "../mascote/palco.js", "../mascote/personagens.js", "../geometriamolecular/js/util.js", "../geometriamolecular/vendor/three/three.module.min.js",
  "../auth.js?v=27", "../acessibilidade.js?v=2", "../compartilhar.js?v=1", "../contador.js?v=2", "../captura.js?v=7", "../logo-jogo.js?v=2", "../mp4inteiro.js?v=1", "../3d/botao.js?v=1"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("baralhodonox-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · Baralho do NOX Digital</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#14213D">
<h1>Sem internet</h1><p>Esta página precisa de conexão. O jogo funciona sem internet:</p><p><a href="./" style="color:#9a3b00">Abrir o Baralho do NOX Digital</a></p></body></html>`;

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
    if (/\/baralhodonox\/(index\.html)?$/.test(url.pathname)) return e.respondWith(redePrimeiro(e, req, CACHE, chave));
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
