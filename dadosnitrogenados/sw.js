/* NitrogenoDados 3D · funcionar sem internet (service worker)
   Na primeira visita com internet, guarda no aparelho a página, os módulos, os dados das moléculas, o motor
   químico do OrganiLab (nomes, estrutura, 2D, propriedades e OpenChemLib), os retratos, o three.js e o visor do
   GeoMol e os scripts do portal. Os módulos não têm carimbo ?v=, então vale "rede primeiro": com internet vem a
   versão nova; sem internet (ou com a rede presa por mais de 4 s) vem a cópia guardada.
   O servidor (api/, .php) nunca vem do cache.
   Módulo novo em js/ entra em MODULOS (confira com: node ../ferramentas/conferir-offline.mjs dadosnitrogenados). */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "nitrogenodados-" + V, EXTERNO = "nitrogenodados-externo";
const MODULOS = ["app","aprender","blocos","unidade","biblioteca","cap2d","cartoes","comparar","dados","dados/dado","dados/desenho","dados/faces","dados/quimica","dados/rodada","conteudo/cientistas","conteudo/indice","conteudo/investigacoes","conteudo/mundo","ensaios-n","investigar","mundo","conteudo/util","festa","inicio","mapa","marcador","mascote","molecula","offline","palco3d","ra","retrato","rv","sobre","visor","xp"];
const ARQUIVOS = [
  "./", "index.html", "manifest.webmanifest?v=esc1", "css/nitrogenodados.css?v=2", ...MODULOS.map(m => `js/${m}.js`), "js/app.js?v=2", "geptec-kit.js?v=20270101v",
  "dados/moleculas.json", "../dadosoxigenados/js/dados/mesa3d.js",
  // motor químico do OrganiLab (compartilhado)
  ...["estrutura","nomenclatura","desenho2d","propriedades","quim3d","atividades","mecanismo","grafico","ensaios","vivo","conteudo/util","conteudo/mundo","conteudo/fundamentos","conteudo/nitrogenadas","conteudo/mistas"].map(m => `../organica/js/${m}.js`),
  // estruturas das unidades da Jornada (Etapa 3)
  "../organica/dados/estruturas.json", "../organica/dados/moleculas.json", "../organica/lib/openchemlib.js", "../organica/lib/openchemlib-dados.json",
  ...["dobereiner.jpg", "franklin.jpg", "hodgkin.jpg", "hofmann.jpg", "pasteur.jpg", "pauling.jpg", "staudinger.jpg", "wohler.jpg"].map(f => `img/cientistas/${f}`),
  "geptec-circulo.png", "geptec-horizontal.png", "ifal-horizontal.png", "ifal-vertical.png", "icone-192.png?v=esc1", "icone-512.png?v=esc1",
  // do GeoMol: three.js, QR Code, utilitários e o visor 3D
  "../geometriamolecular/vendor/three/three.module.min.js", "../geometriamolecular/vendor/qrcode/qrcode.js",
  ...["util", "visor3d", "quimica", "vsepr"].map(m => `../geometriamolecular/js/${m}.js`), "../geometriamolecular/vendor/aruco/aruco.js?v=1",
  ...["controls/OrbitControls", "exporters/GLTFExporter", "exporters/USDZExporter", "libs/fflate.module"].map(m => `../geometriamolecular/vendor/three/addons/${m}.js`),
  // do portal GEPTEC (login, acessibilidade, compartilhar, contador, foto e gravação, cenas 3D)
  "../auth.js?v=24", "../acessibilidade.js?v=2", "../compartilhar.js?v=1", "../contador.js?v=2", "../captura.js?v=7", "../logo-jogo.js?v=1", "../mp4inteiro.js?v=1", "../zip.js?v=1", "../3d/botao.js?v=1"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("nitrogenodados-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · NitrogenoDados 3D</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#14213D">
<h1>📴 Sem internet</h1><p>Esta página precisa de conexão. O laboratório funciona sem internet:</p><p><a href="./" style="color:#6d28d9">🧪 Abrir o NitrogenoDados 3D</a></p></body></html>`;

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
    if (/\/dadosnitrogenados\/(index\.html)?$/.test(url.pathname)) return e.respondWith(redePrimeiro(e, req, CACHE, chave));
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
