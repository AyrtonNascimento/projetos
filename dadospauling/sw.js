/* Dados Pauling · funcionar sem internet (service worker)
   Na primeira visita com internet, guarda no aparelho a página (o jogo inteiro está nela), o Tailwind
   (cópia local em lib/), as imagens e os scripts do portal. Com internet vem sempre a versão nova ("rede primeiro");
   sem internet (ou com a rede presa por mais de 4 s) vem a cópia guardada, procurada pelo caminho, sem olhar o ?v=.
   O servidor (api/, .php) nunca vem do cache: login, progresso na conta e autoavaliação vão sempre à rede.
   conferir-offline: pelo caminho   (node ../ferramentas/conferir-offline.mjs dadospauling) */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "pauling-" + V, EXTERNO = "pauling-externo";
const ARQUIVOS = [
  // o mascote 3D da página inicial (módulo comum a todos os jogos)
  "../mascote/pagina.js?quem=dadinho&v=1", "../mascote/mascote.js", "../mascote/palco.js", "../mascote/personagens.js",
  "./", "index.html", "manifest.webmanifest?v=ic2", "js/offline.js", "lib/tailwindcss-3.4.17.js", "geptec-kit.js",
  ...["geptec-circulo", "geptec-horizontal", "ifal-horizontal", "ifal-vertical"].map(f => `${f}.png`), "icone-192.png?v=ic2", "icone-512.png?v=ic2",
  // do portal GEPTEC (login, acessibilidade, compartilhar, contador, botão das cenas 3D)
  // os dados em 3D (kit dos jogos de dados, mesa com física, Three.js) e a foto/gravação
  "js/dados3d.js", "../dados3d.js", "../dadosoxigenados/js/dados/mesa3d.js", "../geometriamolecular/vendor/three/three.module.min.js", "../captura.js", "../mp4inteiro.js",
  "../auth.js", "../acessibilidade.js", "../logo-jogo.js?v=2", "../compartilhar.js", "../contador.js", "../3d/botao.js"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("pauling-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · Dados Pauling</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#14213D">
<h1>📴 Sem internet</h1><p>Esta página precisa de conexão. O Dados Pauling funciona sem internet:</p><p><a href="./" style="color:#0A7D70">🎲 Abrir o Dados Pauling</a></p></body></html>`;
const pagina = () => new Response(SEM_INTERNET, { headers: { "Content-Type": "text/html; charset=utf-8" } });

/* rede primeiro, com prazo: se a rede não responder em 4 s e houver cópia, usa a cópia.
   A cópia é guardada e procurada pelo caminho, sem o ?v= . */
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
  if (req.method !== "GET") return;                                   // envios (progresso, autoavaliação) vão sempre à rede
  const url = new URL(req.url), mesmo = url.origin === self.location.origin;
  if (mesmo && (url.pathname.includes("/api/") || url.pathname.endsWith(".php"))) return;   // servidor: nunca do cache
  if (req.mode === "navigate") {
    const chave = new URL(url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname, url.origin).href;
    if (/\/dadospauling\/(index\.html)?$/i.test(url.pathname)) return e.respondWith(redePrimeiro(e, req, CACHE, chave));
    return e.respondWith(fetch(req).catch(async () => (await caches.match(chave)) || pagina()));
  }
  e.respondWith(redePrimeiro(e, req, mesmo ? CACHE : EXTERNO));
});
