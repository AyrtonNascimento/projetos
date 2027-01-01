/* RadioLab 3D · funcionar sem internet (service worker)
   Na primeira visita com internet, guarda no aparelho a página, os módulos, a base de nuclídeos, os utilitários do GeoMol
   e os scripts do portal. Os módulos não têm carimbo ?v=, então vale "rede primeiro": com internet vem a versão nova;
   sem internet (ou com a rede presa por mais de 4 s) vem a cópia guardada. O servidor (api/, .php) nunca vem do cache.
   Módulo novo em js/ entra em MODULOS (confira com: node ../ferramentas/conferir-offline.mjs particulasradioativas). */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "radiolab-" + V, EXTERNO = "radiolab-externo";
const MODULOS = ["app","turmas","aovivo","sala-host","sala-pecas","painel","professor","professor-dados","memoria","modos-extra","questoes","banco/temas","banco/gerar","banco/autorais","banco/indice","banco/render","auditoria","auditoria-dados","diagrama","elementos","inicio","mascote","motor","nuclideo","nuclideos","offline","series","sobre","verso","palco3d","cenas3d","universo","baralho","partida","cartaui","cartas","regras","jogar","construtor","construtor-motor","blocos","unidade","jornada","biblioteca","cientistas","modelos","divulgar","codigos","leitorra","ra","cartoesra","salas","laboratorio","meiavida","investigar","mundoreal","caderno","desafiomv","lab/mv","lab/grafico","lab/caderno","lab/experimentos","lab/investigacoes","lab/mundoreal","xp","progresso","certificado","jornada/indice","jornada/m1","jornada/m2","jornada/m3","jornada/m4","jornada/m5","jornada/m6","jornada/m7","jornada/m8","jornada/m9","jornada/m10"];
const ARQUIVOS = [
  "./", "index.html", "manifest.webmanifest?v=ic2", "css/radiolab.css?v=14", ...MODULOS.map(m => `js/${m}.js`), "js/app.js?v=14", "geptec-kit.js?v=2",
  "dados/nuclideos.json",
  "img/cientistas/rontgen.jpg", "img/cientistas/becquerel.jpg", "img/cientistas/mcurie.jpg", "img/cientistas/pcurie.jpg", "img/cientistas/rutherford.jpg", "img/cientistas/soddy.jpg", "img/cientistas/chadwick.jpg", "img/cientistas/joliot.jpg", "img/cientistas/meitner.jpg", "img/cientistas/hahn.jpg", "img/cientistas/fermi.jpg", "img/cientistas/lattes.jpg",
  "geptec-circulo.png", "geptec-horizontal.png", "ifal-horizontal.png", "ifal-vertical.png", "icone-192.png?v=ic2", "icone-512.png?v=ic2",
  // do GeoMol: utilitários
  "../geometriamolecular/js/util.js",
  // RA dos cartões (V6.0): leitor ArUco, QR Code e o modelo para o Quick Look
  "../geometriamolecular/vendor/aruco/aruco.js?v=1", "../geometriamolecular/vendor/qrcode/qrcode.js", "../geometriamolecular/vendor/three/addons/exporters/USDZExporter.js", "../geometriamolecular/vendor/three/addons/libs/fflate.module.js",
  // 3D: Three.js do GeoMol e a foto/gravação comum do portal
  "../geometriamolecular/vendor/three/three.module.min.js", "../geometriamolecular/vendor/three/addons/controls/OrbitControls.js", "../captura.js?v=7", "../logo-jogo.js?v=1", "../capdom.js?v=2", "../mp4inteiro.js?v=1", "../zip.js?v=1", "../3d/botao.js?v=1",
  // do portal GEPTEC (login, acessibilidade, compartilhar, contador)
  "../auth.js?v=30", "../acessibilidade.js?v=2", "../compartilhar.js?v=1", "../contador.js?v=2"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("radiolab-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · RadioLab 3D</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#14213D">
<h1>📴 Sem internet</h1><p>Esta página precisa de conexão. O RadioLab funciona sem internet:</p><p><a href="./" style="color:#03658f">⚛️ Abrir o RadioLab 3D</a></p></body></html>`;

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
    if (/\/particulasradioativas\/(index\.html)?$/.test(url.pathname)) return e.respondWith(redePrimeiro(e, req, CACHE, chave));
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
