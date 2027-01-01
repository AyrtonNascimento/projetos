/* SeparaLab 360° · funcionar sem internet (service worker)
   Na primeira visita com internet, guarda no aparelho a página, todos os módulos, o estilo,
   o three.js e o QR do LABQUIM. O servidor (api/, .php) nunca vem do cache: turmas, aula ao vivo,
   QuimiTutor e login vão sempre à rede. Fotos do acervo do LABQUIM ficam guardadas quando vistas.
   O ?v= daqui é trocado por ferramentas/versao.mjs junto com o dos módulos.
   Módulo novo em js/ entra em MODULOS (testes/offline.test.mjs confere). */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "separalab-" + V, EXTERNO = "separalab-externo";
const MODULOS = ["aovivo","app","aprender","bequer3d","captura","cartoes","cenas3d","cenasids","comparador","conceitos3d","curiosidades","curvas","desenho","destilacao","diagnostico","erlen-desenho","erlen","fasecheck","fases","fenomenos3d","festa","fichas","fluxo","inicio","lab3d","laboratorios","mascote","materia","materia3d","materiais","metodos","mix3d","mixbuilder","molecdados","moleculas3d","motor","painel","pesosturma","processo","processo3d","processos","propriedades","quiz","rede","relatorio","separaflow","simular","sistemas","sobre","substancias","transformacoes","turmas","tutor","util","vidrarias","offline"];
const ARQUIVOS = [
  "./", "index.html", "manifest.webmanifest?v=ic2", `css/separalab.css?v=${V}`, ...MODULOS.map(m => `js/${m}.js?v=${V}`), "geptec-kit.js?v=20270101v",
  "geptec-circulo.png", "geptec-horizontal.png", "ifal-horizontal.png", "ifal-vertical.png", "icone-192.png?v=ic2", "icone-512.png?v=ic2",
  // do LABQUIM: three.js, QR Code e o acervo de vidrarias
  "../vidrariasequipamentos/lib/three/three.module.min.js", "../vidrariasequipamentos/lib/qrcode/qrcode.js", "../vidrariasequipamentos/acervo.js?v=20261231a",
  // do portal GEPTEC (login, acessibilidade, compartilhar, contador, botão das cenas 3D)
  "../auth.js?v=20", "../acessibilidade.js?v=2", "../logo-jogo.js?v=2", "../compartilhar.js?v=1", "../contador.js?v=2", "../3d/botao.js?v=1",
  // o relatório em PDF e Word usa o exportador do GEPTEC Valida
  "../valida/exportar.js?v=1"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("separalab-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · SeparaLab 360°</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#14213D">
<h1>📴 Sem internet</h1><p>Esta página precisa de conexão. O laboratório funciona sem internet:</p><p><a href="./" style="color:#0A7D70">🧪 Abrir o SeparaLab 360°</a></p></body></html>`;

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
  if (mesmo && url.search.includes("v=")) {                           // com carimbo ?v=: o guardado vale
    e.respondWith(caches.match(req).then(g => g || fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); }
      return r;
    })));
    return;
  }
  if (mesmo) {                                                         // fotos e logos sem carimbo: mostra o guardado e atualiza por trás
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
  // de fora (fonte de leitura, VLibras): rede primeiro, cópia guardada se não houver conexão
  e.respondWith(fetch(req).then(r => {
    if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(EXTERNO).then(k => k.put(req, c)); }
    return r;
  }).catch(() => caches.match(req).then(g => g || Response.error())));
});
