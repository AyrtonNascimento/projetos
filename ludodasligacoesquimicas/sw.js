/* Ludo das Ligações Químicas · funcionar sem internet (service worker)
   Guarda a página, os módulos, as cartas e os scripts do portal.
   Módulos sem carimbo ?v=: rede primeiro. O servidor (api/, .php) nunca vem do cache.
   Módulo novo entra em MODULOS (confira com: node ../ferramentas/conferir-offline.mjs ludodasligacoesquimicas). */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "ludolq-" + V, EXTERNO = "ludolq-externo";
const MODULOS = ["app","aprender","captura-tab","carta","cartas","cartastela","desempenho","desenho","figuras","inicio","jogar","lab","labexp","labmol","manual","motor","offline","sobre","tabuleiro","util","xp","conteudo/elementos","conteudo/modulos","conteudo/material","material","material-docx","palco3d","cenas3d","cenas3d2","cenas-lugar", "moleculas", "codigos", "leitorra", "cartoesra", "ra", "formulas", "universo", "mesaonline", "rede", "sala", "questao", "desafio", "banco", "conteudo/questoes", "conteudo/regras-questoes", "aventura", "conteudo/mundos", "comum", "turmas", "aula", "aula-host", "aula-pecas", "conteudo/avaliacao", "especiais", "conteudo/ionicos"];
const ARQUIVOS = [
  "./", "index.html", "manifest.webmanifest?v=1", "css/ludo.css?v=11", "css/aula.css?v=3", "css/material.css?v=3", ...MODULOS.map(m => `js/${m}.js`), "js/app.js?v=10", "geptec-kit.js?v=20270101v",
  "geptec-circulo.png", "geptec-horizontal.png", "ifal-horizontal.png", "ifal-vertical.png", "icone-192.png?v=1", "icone-512.png?v=1",
  "../geometriamolecular/js/util.js", "../geometriamolecular/vendor/qrcode/qrcode.js", "../roletasdonox/js/rede.js", "../geometriamolecular/js/quimica.js", "../geometriamolecular/js/vsepr.js",
  "../geometriamolecular/js/visor3d.js", "../geometriamolecular/vendor/three/three.module.min.js", "../geometriamolecular/vendor/three/addons/controls/OrbitControls.js", "../geometriamolecular/dados/moleculas.json", "../geometriamolecular/vendor/three/addons/exporters/GLTFExporter.js", "../geometriamolecular/vendor/three/addons/exporters/USDZExporter.js", "../geometriamolecular/vendor/three/addons/libs/fflate.module.js",
  "../captura.js?v=7", "../logo-jogo.js?v=2", "../zip.js?v=1", "../vidrariasequipamentos/js/modelos3d.js?v=20261231a", "../vidrariasequipamentos/js/base3d.js?v=20261231a", "../vidrariasequipamentos/js/equip3d.js?v=20261231a", "../vidrariasequipamentos/js/epi3d.js?v=20261231a", "../vidrariasequipamentos/js/utensilios3d.js?v=20261231a", "../vidrariasequipamentos/lib/three/addons/geometries/RoundedBoxGeometry.js", "../3d/js/cena.js?v=20261231b", "../geometriamolecular/vendor/qrcode/qrcode.js", "../geometriamolecular/vendor/aruco/aruco.js?v=1", "../mp4inteiro.js?v=1", "../auth.js?v=29", "../acessibilidade.js?v=2", "../compartilhar.js?v=1", "../contador.js?v=2"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("ludolq-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · Ludo das Ligações Químicas</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#14213D">
<h1>Sem internet</h1><p>Esta página precisa de conexão. O Ludo funciona sem internet:</p><p><a href="./" style="color:#4a1fc0">Abrir o Ludo das Ligações Químicas</a></p></body></html>`;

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
    if (/\/ludodasligacoesquimicas\/(index\.html)?$/.test(url.pathname)) return e.respondWith(redePrimeiro(e, req, CACHE, chave));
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
