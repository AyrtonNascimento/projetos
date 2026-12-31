/* Farm Atômico · funcionar sem internet (service worker)
   Na primeira visita com internet, guarda no aparelho a página, os módulos, os dados (questões, laboratório,
   jornada), as imagens, o three.js, o Chart.js e os scripts do portal. Os vídeos .mp4 não são guardados (pesados).
   Os módulos têm carimbos ?v= misturados, então aqui vale "rede primeiro": com internet vem sempre a versão nova;
   sem internet (ou com a rede presa por mais de 4 s) vem a cópia guardada, procurada pelo caminho, sem olhar o ?v=.
   O servidor (api/, .php) nunca vem do cache: Aura, farm, simulados, arena, fórum e turmas vão sempre à rede.
   conferir-offline: pelo caminho   (node ../ferramentas/conferir-offline.mjs FarmAtomico) */
const V = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "farm-" + V, EXTERNO = "farm-externo";
const MODULOS = ["anim","app","arena","cena3d","cenas","estudante","forum","graficos","jogo","jornada","lab","professor","textos-inicio","util","offline"];
const CIENTISTAS = ["bohr","chadwick","dalton","debroglie","democrito","heisenberg","rutherford","schrodinger","thomson"];
const MIDIA = ["balas-perdidas.jpg","cores-pirotecnia.jpg","eugenia-e-lolita.jpg","fogos-de-artificio.jpg","folha-de-ouro.png","lamina-de-ouro.jpg",
  "potassio-39.jpg","pudim-de-passas.jpg","raios-catodicos.jpg","sequencia-modelos.svg","teste-de-chama.jpg"];
const ARQUIVOS = [
  // o mascote 3D da página inicial (módulo comum a todos os jogos)
  "../mascote/pagina.js?quem=tomito&v=1", "../mascote/mascote.js", "../mascote/palco.js", "../mascote/personagens.js", "../geometriamolecular/vendor/three/three.module.min.js",
  "./", "index.html", "manifest.webmanifest?v=ic2", "css/farm.css", ...MODULOS.map(m => `js/${m}.js`), "geptec-kit.js",
  "dados/questoes.json", "dados/laboratorio.json", "dados/jornada.json",
  ...["alquimiacomayrton.jpg", "geptec-circulo.png", "geptec-horizontal.png", "ifal-horizontal.png", "ifal-vertical.png", "logoquimica.png", "minhalogo.png"].map(f => `img/${f}`),
  ...CIENTISTAS.map(c => `img/cientistas/${c}.jpg`), ...MIDIA.map(m => `midia/${m}`), "icone-192.png?v=ic2", "icone-512.png?v=ic2",
  "lib/three/three.module.min.js", ...["controls/OrbitControls", "environments/RoomEnvironment", "exporters/USDZExporter", "libs/fflate.module"].map(m => `lib/three/addons/${m}.js`),
  "lib/chartjs/chart.umd.min.js", "lib/qrcode/qrcode.js",
  // do portal GEPTEC (login, acessibilidade, compartilhar, contador, gráficos, conteúdo do projeto, cenas 3D, foto e gravação)
  "../auth.js", "../acessibilidade.js", "../logo-jogo.js?v=1", "../compartilhar.js", "../contador.js", "../graficos.js", "../projeto-conteudo.js", "../3d/botao.js",
  "../captura.js", "../mp4inteiro.js"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("farm-") && k !== CACHE && k !== EXTERNO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const SEM_INTERNET = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sem internet · Farm Atômico</title><body style="font:600 1.05rem/1.5 system-ui,sans-serif;padding:1.5rem;max-width:36rem;margin:auto;color:#14213D">
<h1>📴 Sem internet</h1><p>Esta página precisa de conexão. O Farm Atômico funciona sem internet:</p><p><a href="./" style="color:#0A7D70">⚛️ Abrir o Farm Atômico</a></p></body></html>`;
const pagina = () => new Response(SEM_INTERNET, { headers: { "Content-Type": "text/html; charset=utf-8" } });

/* rede primeiro, com prazo: se a rede não responder em 4 s e houver cópia, usa a cópia.
   A cópia é guardada e procurada pelo caminho, sem o ?v= (os carimbos do Farm variam). */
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
  if (req.method !== "GET") return;                                   // envios (respostas, Aura, fórum) vão sempre à rede
  const url = new URL(req.url), mesmo = url.origin === self.location.origin;
  if (mesmo && (url.pathname.includes("/api/") || url.pathname.endsWith(".php"))) return;   // servidor: nunca do cache
  if (mesmo && url.pathname.endsWith(".mp4")) return;                                        // vídeos: só com internet
  if (req.mode === "navigate") {
    const chave = new URL(url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname, url.origin).href;
    if (/\/FarmAtomico\/(index\.html)?$/i.test(url.pathname)) return e.respondWith(redePrimeiro(e, req, CACHE, chave));
    return e.respondWith(fetch(req).catch(async () => (await caches.match(chave)) || pagina()));
  }
  e.respondWith(redePrimeiro(e, req, mesmo ? CACHE : EXTERNO));
});
