/* Aura Orgânica · funcionar sem internet (service worker)
   Na primeira visita com internet, guarda no aparelho a página, o treino sem internet (dados/treino.json),
   as imagens das questões, o 3Dmol.js e as estruturas das moléculas (mol/), e os scripts do portal.
   Com internet vem sempre a versão nova ("rede primeiro"); sem internet (ou com a rede presa por mais de 4 s)
   vem a cópia guardada, procurada pelo caminho, sem olhar o ?v=.
   O servidor (api/, .php) nunca vem do cache: salas, treino valendo análise, envio e login vão sempre à rede.
   A analise.html (resultados do administrador) não é guardada: ela depende do servidor.
   conferir-offline: pelo caminho   (node ../ferramentas/conferir-offline.mjs auraorganica) */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "aura-" + V, EXTERNO = "aura-externo";
const IMAGENS = ["P10.png", "P11.png", "P12.png", "P13.png", "P14.png", "P15.png", "P16.png", "P18.png", "P20.png", "P21.png", "P22.png", "P24.png", "P25.png", "P26.png", "P27.png", "P28.png", "P29.png", "P3.png", "P6.png", "P7.png", "P8.png", "P9.png", "p2.xilitol.png"];
const MOLECULAS = [996, 6912, 992, 8370, 702, 753, 3314, 5988, 3283, 6212, 612, 757, 31276, 176, 31260, 442070, 445434, 637563, 637511, 101989, 264, 7762, 1183, 2337, 107526, 7865, 224004, 10430, 4764, 2244, 7794, 6549, 137270, 7771, 151039, 31404, 180, 712, 8857];
const ARQUIVOS = [
  // o mascote 3D da página inicial (módulo comum a todos os jogos)
  "../mascote/pagina.js?quem=broto&v=1", "../mascote/mascote.js", "../mascote/palco.js", "../mascote/personagens.js", "../geometriamolecular/vendor/three/three.module.min.js",
  "./", "index.html", "manifest.webmanifest?v=ic2", "js/offline.js", "geptec-kit.js", "dados/treino.json",
  "lib/3Dmol-2.5.5-min.js", "mol/indice.json", ...MOLECULAS.map(c => `mol/${c}.sdf`), ...IMAGENS,
  ...["geptec-circulo", "geptec-horizontal", "ifal-horizontal", "ifal-vertical"].map(f => `${f}.png`), "icone-192.png?v=ic2", "icone-512.png?v=ic2",
  // do portal GEPTEC (login, acessibilidade, compartilhar, contador, botão das cenas 3D, foto e gravação do 3D)
  "../auth.js", "../acessibilidade.js", "../logo-jogo.js?v=2", "../compartilhar.js", "../contador.js", "../3d/botao.js",
  "../captura.js", "../mp4inteiro.js"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("aura-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · Aura Orgânica</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#14213D">
<h1>📴 Sem internet</h1><p>Esta página precisa de conexão. O Aura Orgânica funciona sem internet:</p><p><a href="./" style="color:#0A7D70">🧪 Abrir a Aura Orgânica</a></p></body></html>`;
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
    if (/\/auraorganica\/(index\.html)?$/i.test(url.pathname)) return e.respondWith(redePrimeiro(e, req, CACHE, chave));
    return e.respondWith(fetch(req).catch(async () => (await caches.match(chave)) || pagina()));
  }
  e.respondWith(redePrimeiro(e, req, mesmo ? CACHE : EXTERNO));
});
