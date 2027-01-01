/* =========================================================
   Roletas dos Hidrocarbonetos · funcionamento sem internet (service worker)
   Na primeira visita com internet, guarda no aparelho tudo o que o jogo precisa (cerca de 1,1 MB, com o 3D).
   Depois, tudo funciona sem conexão: roletas, treino guiado, modo clássico, Aprender e questões.
   O que depende do servidor (login e progresso na conta) vai sempre à rede.
   A versão vem do ?v= com que o offline.js registra este arquivo: trocar o carimbo troca o cache.
   O testes/testar.mjs confere se esta lista tem todos os módulos de js/ e se os arquivos existem.
   ========================================================= */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "roletashc-" + V, EXTERNO = "roletashc-externo";
const MODULOS = ["app", "cap2d", "carbonito", "classico", "conteudo", "desenho", "geom3d", "mol3d", "offline", "palco3d", "propriedades", "quimica", "roleta", "rodada"];
const ARQUIVOS = [
  "./", "index.html", "manifest.webmanifest?v=ic2", `css/roletas.css?v=${V}`, ...MODULOS.map(m => `js/${m}.js?v=${V}`), "geptec-kit.js?v=20270101v",
  "geptec-circulo.png", "geptec-horizontal.png", "ifal-horizontal.png", "ifal-vertical.png", "icone-192.png?v=ic2", "icone-512.png?v=ic2",
  // Three.js r170 (licença MIT) para as moléculas em 3D, RA e RV
  "lib/three/three.module.min.js", "lib/three/addons/controls/OrbitControls.js", "lib/three/addons/environments/RoomEnvironment.js",
  "lib/three/addons/exporters/USDZExporter.js", "lib/three/addons/libs/fflate.module.js",
  // foto e gravação (só administrador), do portal GEPTEC
  "../captura.js?v=7", "../logo-jogo.js?v=1", "../mp4inteiro.js?v=1",
  // o motor de nomenclatura do OrganiLab 3D (corrige os nomes)
  "../organica/js/estrutura.js", "../organica/js/nomenclatura.js",
  // do portal GEPTEC (login, acessibilidade, compartilhar, contador)
  "../auth.js?v=20", "../acessibilidade.js?v=2", "../compartilhar.js?v=1", "../contador.js?v=2"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("roletashc-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · Roletas dos Hidrocarbonetos</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#132032">
<h1>📴 Sem internet</h1><p>Esta página precisa de conexão. O jogo funciona sem internet:</p><p><a href="./" style="color:#0b4a8b">🎡 Abrir as Roletas dos Hidrocarbonetos</a></p></body></html>`;

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                                   // envios (progresso) vão sempre à rede
  const url = new URL(req.url), mesmo = url.origin === self.location.origin;
  if (mesmo && (url.pathname.includes("/api/") || url.pathname.endsWith(".php"))) return;   // servidor: nunca do cache
  if (req.mode === "navigate") {                                       // páginas: rede primeiro, cópia guardada se cair
    e.respondWith(fetch(req).then(r => {
      if (r.ok && /\/(index\.html)?$/.test(url.pathname)) { const c = r.clone(); caches.open(CACHE).then(k => k.put("index.html", c)); }
      return r;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true }))
      || (/\/(index\.html)?$/.test(url.pathname) ? await caches.match("index.html") : null)
      || new Response(SEM_INTERNET, { headers: { "Content-Type": "text/html; charset=utf-8" } })));
    return;
  }
  if (mesmo && url.pathname.includes("/organica/js/")) {             // motor do OrganiLab (sem carimbo): rede primeiro, cópia sem conexão
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(g => g || Response.error())));
    return;
  }
  if (mesmo) {                                                         // arquivos do jogo: têm carimbo ?v=, então o guardado vale
    e.respondWith(caches.match(req).then(g => g || fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); }
      return r;
    })));
    return;
  }
  // de fora (fonte de leitura, VLibras): rede primeiro, cópia guardada se não houver conexão
  e.respondWith(fetch(req).then(r => {
    if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(EXTERNO).then(k => k.put(req, c)); }
    return r;
  }).catch(() => caches.match(req).then(g => g || Response.error())));
});
