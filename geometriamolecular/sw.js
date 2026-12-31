/* GeoMol Quest · funcionar sem internet (service worker)
   Na primeira visita com internet, guarda no aparelho a página, todos os módulos, os dados (moléculas,
   geometrias, elementos e questões), o three.js, o QR, o ArUco, o Chart.js e os scripts do portal.
   Os módulos do GeoMol têm carimbos ?v= misturados (alguns sem), então aqui vale "rede primeiro":
   com internet vem sempre a versão nova; sem internet (ou com a rede presa por mais de 4 s) vem a cópia
   guardada, procurada pelo caminho, sem olhar o ?v=.
   O servidor (api/, .php) nunca vem do cache: salas, turmas, ranking e login vão sempre à rede.
   conferir-offline: pelo caminho   (node ../ferramentas/conferir-offline.mjs geometriamolecular) */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "geomol-" + V, EXTERNO = "geomol-externo";
const MODULOS = ["app","arena","biblioteca","captura-gm","cartoes","cartoesra","construtor","estudante","gamificacao","graficos","lab","lewis","marcador","professor","quimica","ra","rv","salas","textos-inicio","util","visor3d","vsepr","offline"];
const ARQUIVOS = [
  // o mascote 3D da página inicial (módulo comum a todos os jogos)
  "../mascote/pagina.js?quem=geo&v=1", "../mascote/mascote.js", "../mascote/palco.js", "../mascote/personagens.js",
  "./", "index.html", "manifest.webmanifest?v=ic2", "css/gm.css", ...MODULOS.map(m => `js/${m}.js`), "geptec-kit.js",
  ...["moleculas", "geometrias", "elementos", "questoes"].map(d => `dados/${d}.json`),
  "vendor/three/three.module.min.js", "vendor/qrcode/qrcode.js", "vendor/aruco/aruco.js", "vendor/chartjs/chart.umd.min.js",
  ...["controls/OrbitControls", "exporters/GLTFExporter", "exporters/USDZExporter", "libs/fflate.module"].map(m => `vendor/three/addons/${m}.js`),
  "geptec-circulo.png", "geptec-horizontal.png", "ifal-horizontal.png", "ifal-vertical.png", "icone-192.png?v=ic2", "icone-512.png?v=ic2",
  // do portal GEPTEC (login, acessibilidade, compartilhar, contador, gráficos, conteúdo editável, foto e gravação, cenas 3D)
  "../auth.js", "../acessibilidade.js", "../logo-jogo.js?v=1", "../compartilhar.js", "../contador.js", "../graficos.js", "../projeto-conteudo.js",
  "../captura.js", "../mp4inteiro.js", "../zip.js", "../3d/botao.js"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("geomol-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · GeoMol Quest</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#14213D">
<h1>📴 Sem internet</h1><p>Esta página precisa de conexão. O GeoMol funciona sem internet:</p><p><a href="./" style="color:#0A7D70">🕶️ Abrir o GeoMol Quest</a></p></body></html>`;
const pagina = () => new Response(SEM_INTERNET, { headers: { "Content-Type": "text/html; charset=utf-8" } });

/* rede primeiro, com prazo: se a rede não responder em 4 s e houver cópia, usa a cópia.
   A cópia é guardada e procurada pelo caminho, sem o ?v= (os carimbos do GeoMol variam). */
function redePrimeiro(e, req, cacheNome, chave) {
  const k = chave || (new URL(req.url).origin === self.location.origin ? req.url.split("?")[0] : req.url);
  const rede = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) { const c = r.clone(); caches.open(cacheNome).then(x => x.put(k, c)); } return r; });
  e.waitUntil(rede.catch(() => null));
  const copia = () => caches.match(k, { ignoreSearch: true });
  return new Promise(res => {
    let feito = false;
    const t = setTimeout(async () => { const g = await copia(); if (g && !feito) { feito = true; res(g); } }, 4000);
    rede.then(r => { if (!feito) { feito = true; clearTimeout(t); res(r); } })
      .catch(async () => { clearTimeout(t); if (feito) return; feito = true;
        res((await copia()) || (req.mode === "navigate" ? (await caches.match("index.html", { ignoreSearch: true })) || pagina() : Response.error())); });
  });
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                                   // envios (tentativas, salas) vão sempre à rede
  const url = new URL(req.url), mesmo = url.origin === self.location.origin;
  if (mesmo && (url.pathname.includes("/api/") || url.pathname.endsWith(".php"))) return;   // servidor: nunca do cache
  if (req.mode === "navigate") {
    const chave = new URL(url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname, url.origin).href;
    if (/\/geometriamolecular\/(index\.html)?$/.test(url.pathname)) return e.respondWith(redePrimeiro(e, req, CACHE, chave));
    return e.respondWith(fetch(req).catch(async () => (await caches.match(chave)) || pagina()));
  }
  e.respondWith(redePrimeiro(e, req, mesmo ? CACHE : EXTERNO));
});
