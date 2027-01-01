/* LABQUIM · funcionar sem internet (service worker)
   Na primeira visita com internet, guarda no aparelho as páginas, os módulos 3D/RA/RV e as bibliotecas.
   As fotos ficam guardadas à medida que são vistas (ou todas de uma vez pelo botão "Guardar as fotos").
   Os vídeos (.mp4) não são guardados: são grandes e o navegador pede em pedaços.
   O servidor (api/, .php) nunca vem do cache: quiz da turma, login e progresso vão sempre à rede.
   Ao trocar o ?v= de um módulo em js/, troque o mesmo ?v= aqui e o carimbo do registro em js/offline.js. */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "labquim-" + V, EXTERNO = "labquim-externo";
const M = "20261231a";
const M2 = "20261226b", NOVOS = ["rarv", "ra-pagina"]; // módulos trocados depois (o resto do site importa os outros com M)
const MODULOS = ["atualizar3d", "base3d", "captura", "editor", "epi3d", "equip3d", "marcador", "modelos3d", "ra-pagina", "rarv", "utensilios3d", "visor3d"];
const ARQUIVOS = [
  // o mascote 3D da página inicial (módulo comum a todos os jogos)
  "../mascote/pagina.js?quem=bequer&v=1", "../mascote/mascote.js", "../mascote/palco.js", "../mascote/personagens.js", "../geometriamolecular/vendor/three/three.module.min.js",
  "./", "index.html", "ra.html", "cartoes.html", "manifest.webmanifest?v=ic2", "rarv.css?v=20261226c", `acervo.js?v=${M}`, "desafios-dados.js?v=20261216",
  "geptec-kit.js?v=20261216q", `js/offline.js?v=${V}`, ...MODULOS.map(m => `js/${m}.js?v=${NOVOS.includes(m) ? M2 : M}`),
  "geptec-circulo.png", "geptec-horizontal.png", "ifal-horizontal.png", "ifal-vertical.png", "avatar.png", "meunome.png", "sem-foto.svg",
  "icone-192.png?v=ic2", "icone-512.png?v=ic2",
  "lib/three/three.module.min.js", "lib/three/addons/controls/OrbitControls.js", "lib/three/addons/environments/RoomEnvironment.js",
  "lib/three/addons/exporters/USDZExporter.js", "lib/three/addons/libs/fflate.module.js", "lib/three/addons/geometries/RoundedBoxGeometry.js",
  "lib/qrcode/qrcode.js", "lib/aruco/aruco.js?v=1",
  ...["agitador", "banho-maria", "barra-magnetica", "capela", "jaleco", "micropipeta", "microscopio", "phmetro", "termometro"].map(m => `modelos/${m}.png`),
  // do portal GEPTEC (login, acessibilidade, compartilhar, contador, conteúdo editável, foto e gravação, cenas 3D)
  "../auth.js?v=20", "../acessibilidade.js?v=2", "../compartilhar.js?v=1", "../contador.js?v=2", "../projeto-conteudo.js?v=2",
  "../captura.js?v=7", "../logo-jogo.js?v=1", "../mp4inteiro.js?v=1", "../zip.js?v=1", "../3d/botao.js?v=1", "../3d/js/cena.js?v=20261231b", `../3d/js/palco.js?v=${M}`
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("labquim-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// A página manda a lista do que já carregou antes de o guardião existir (fontes, ícones, fotos da tela).
self.addEventListener("message", e => {
  const d = e.data || {};
  if (d.tipo === "guardar" && Array.isArray(d.urls)) e.waitUntil(Promise.all(d.urls.slice(0, 400).map(guardarUm)));
});
async function guardarUm(u) {
  try {
    const url = new URL(u, self.location.href);
    if (!/^https?:$/.test(url.protocol) || ehServidor(url) || /\.mp4$/i.test(url.pathname)) return;
    const k = await caches.open(url.origin === self.location.origin ? CACHE : EXTERNO);
    if (await k.match(url.href)) return;
    let r = await fetch(url.href, { mode: "cors", credentials: "omit" }).catch(() => null);
    if (!r || !r.ok) r = await fetch(url.href, { mode: "no-cors" }).catch(() => null);
    if (r && (r.ok || r.type === "opaque")) await k.put(url.href, r);
  } catch (e) {}
}
const ehServidor = url => url.origin === self.location.origin && (url.pathname.includes("/api/") || url.pathname.endsWith(".php"));

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · LABQUIM</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#14213D">
<h1>📴 Sem internet</h1><p>Esta página precisa de conexão. O laboratório funciona sem internet:</p>
<p><a href="./" style="color:#0A7D70">🧪 Abrir o LABQUIM</a> · <a href="ra.html" style="color:#0A7D70">📱 RA e RV</a> · <a href="cartoes.html" style="color:#0A7D70">🪪 Cartões</a></p></body></html>`;

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                                  // envios vão sempre à rede
  const url = new URL(req.url), mesmo = url.origin === self.location.origin;
  if (ehServidor(url) || (mesmo && /\.mp4$/i.test(url.pathname))) return;   // servidor e vídeos: nunca do cache
  if (req.mode === "navigate") {                                      // páginas: rede primeiro, cópia guardada se cair
    const chave = new URL(url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname, url.origin).href;
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(chave, c)); }
      return r;
    }).catch(async () => (await caches.match(chave)) || (await caches.match(req, { ignoreSearch: true }))
      || new Response(SEM_INTERNET, { headers: { "Content-Type": "text/html; charset=utf-8" } })));
    return;
  }
  if (mesmo && url.search.includes("v=")) {                           // com carimbo ?v=: o guardado vale
    e.respondWith(caches.match(req).then(g => g || fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); }
      return r;
    })));
    return;
  }
  if (mesmo) {                                                        // fotos e arquivos sem carimbo: mostra o guardado e atualiza por trás
    e.respondWith(caches.match(req).then(g => {
      const rede = fetch(req).then(r => {
        if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); }
        return r;
      });
      if (g) { e.waitUntil(rede.catch(() => null)); return g; }
      return rede;
    }));
    return;
  }
  // de fora (fontes, ícones Font Awesome, VLibras): rede primeiro, cópia guardada se não houver conexão
  e.respondWith(fetch(req).then(r => {
    if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(EXTERNO).then(k => k.put(req, c)); }
    return r;
  }).catch(() => caches.match(req).then(g => g || Response.error())));
});
