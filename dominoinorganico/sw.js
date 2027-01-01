/* =========================================================
   Dominó Inorgânico · funcionamento sem internet (service worker)
   Na primeira visita com internet, guarda no aparelho tudo o que o jogo precisa (cerca de 2 MB).
   Depois, o jogo abre e funciona sem conexão: partidas contra o computador e na mesma tela,
   Aprender, Biblioteca, Tabela, Quiz, Desafios, Laboratório 3D, Cartões e Meu desempenho.
   O que depende do servidor (login, mesas online, salas ao vivo, turmas, painel e validação)
   nunca é guardado: vai sempre à rede, e o jogo avisa quando não há conexão.
   A versão vem do ?v= com que o app.js registra este arquivo: trocar o carimbo troca o cache.
   O testes/testar.mjs confere se esta lista tem todos os módulos de js/ e se os arquivos existem.
   ========================================================= */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "domino-" + V, EXTERNO = "domino-externo";
const MODULOS = ["app", "atomo", "cartoes", "cotidiano", "dados", "gamificacao", "graficos", "lab", "lab3d", "mesa3d", "mol3d", "moleculas",
  "motor", "offline", "online", "painel", "palco3d", "quimica", "quiz", "tabela", "telas2", "telas3", "telas4"];
const ARQUIVOS = [
  // o mascote 3D da página inicial (módulo comum a todos os jogos)
  "../mascote/pagina.js?quem=salino&v=1", "../mascote/mascote.js", "../mascote/palco.js", "../mascote/personagens.js", "../geometriamolecular/vendor/three/three.module.min.js",
  "./", "index.html", "manifest.webmanifest?v=ic2", `css/domino.css?v=${V}`, ...MODULOS.map(m => `js/${m}.js?v=${V}`), "geptec-kit.js?v=20270101v",
  "geptec-circulo.png", "geptec-horizontal.png", "ifal-horizontal.png", "ifal-vertical.png", "icone-192.png?v=ic2", "icone-512.png?v=ic2",
  "lib/three/three.module.min.js", "lib/three/addons/controls/OrbitControls.js", "lib/three/addons/environments/RoomEnvironment.js",
  "lib/three/addons/exporters/USDZExporter.js", "lib/three/addons/libs/fflate.module.js", "lib/qrcode/qrcode.js", "lib/aruco/aruco.js?v=1",
  // do portal GEPTEC (login, acessibilidade, compartilhar, contador, foto e gravação)
  "../auth.js?v=20", "../acessibilidade.js?v=2", "../compartilhar.js?v=1", "../contador.js?v=2", "../captura.js?v=7", "../logo-jogo.js?v=2", "../mp4inteiro.js?v=1",
  // o painel do professor importa o exportador do GEPTEC Valida; as cenas do Estúdio 3D (com volta para as peças prontas)
  "../valida/exportar.js?v=1", "../3d/js/cena.js?v=20261231b", "../vidrariasequipamentos/lib/three/addons/geometries/RoundedBoxGeometry.js",
  // as vidrarias 3D do LABQUIM, usadas no Laboratório
  ...["modelos3d", "base3d", "epi3d", "equip3d", "utensilios3d"].map(m => `../vidrariasequipamentos/js/${m}.js?v=20261231a`)
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("domino-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · Dominó Inorgânico</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#132032">
<h1>📴 Sem internet</h1><p>Esta página precisa de conexão. O jogo funciona sem internet:</p><p><a href="./" style="color:#0b4a8b">🎲 Abrir o Dominó Inorgânico</a></p></body></html>`;

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                                   // envios (progresso, lances) vão sempre à rede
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
