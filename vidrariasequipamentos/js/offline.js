/* LABQUIM · funcionar sem internet (lado da página)
   Registra o sw.js, mostra o aviso "Sem internet", o botão de instalar e o de guardar as fotos.
   Uso: <script src="js/offline.js?v=20261226a" defer></script> em index.html, ra.html e cartoes.html.
   Onde houver um elemento [data-offline-painel], ele recebe os botões; sem ele, só o aviso aparece. */
(function () {
  const V = "20261226a";
  const BASE = new URL("../", document.currentScript.src).href, SW = BASE + "sw.js?v=" + V;
  const CHAVE_FOTOS = "labquim_fotos_guardadas";
  let pedido = null, pronto = false;

  const css = document.createElement("style");
  css.textContent = `
  .lq-off{margin:.7rem auto 0;max-width:1180px;padding:.75rem 1rem;border:2px solid #14213D;border-left:8px solid #E8A33D;border-radius:14px;background:#FFF6E0;color:#14213D;font:600 .95rem/1.45 "Plus Jakarta Sans",system-ui,sans-serif;width:calc(100% - 2rem);box-sizing:border-box}
  .lq-off[hidden]{display:none}
  .lq-painel{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin-top:1rem;font:600 .92rem/1.4 "Plus Jakarta Sans",system-ui,sans-serif;color:#3A4766}
  .lq-painel button{font:700 .92rem "Plus Jakarta Sans",system-ui,sans-serif;padding:.6rem .95rem;border:2px solid #14213D;border-radius:12px;background:#fff;color:#14213D;cursor:pointer;box-shadow:0 3px 0 #14213D}
  .lq-painel button:disabled{opacity:.6;cursor:default}
  .lq-painel progress{width:9rem;height:.8rem;accent-color:#0A7D70}
  .lq-selo{display:inline-block;padding:.35rem .7rem;border-radius:999px;background:#D8F3EF;color:#0A5A50;border:1.5px solid #0A7D70}`;
  document.head.appendChild(css);

  function aviso() {
    let el = document.getElementById("lqOffAviso");
    if (!el) {
      el = document.createElement("p"); el.id = "lqOffAviso"; el.className = "lq-off"; el.setAttribute("role", "status"); el.hidden = true;
      const alvo = document.querySelector("main") || document.body.firstElementChild;
      alvo.parentNode.insertBefore(el, alvo);
    }
    return el;
  }
  function atualizarAviso() {
    const el = aviso();
    el.hidden = navigator.onLine;
    el.innerHTML = navigator.onLine ? "" : "📴 <b>Sem internet.</b> Você pode explorar os materiais, girar os modelos 3D, usar a RA e a RV, fazer os desafios e imprimir os cartões. "
      + "Aparecem as fotos já vistas ou guardadas; os vídeos, o quiz da turma e o login precisam de internet. O progresso fica no aparelho e vai para a sua conta quando a conexão voltar.";
  }

  function fotos() {
    try { return [...new Set(ACERVO.flatMap(m => [m.imagem, m.img2d]).filter(Boolean))]; } catch (e) { return []; }
  }
  async function guardarFotos(bt, painel) {
    const l = fotos(); if (!l.length) return;
    bt.disabled = true;
    const barra = document.createElement("progress"); barra.max = l.length; barra.value = 0; barra.setAttribute("aria-label", "Fotos guardadas");
    const txt = document.createElement("span"); txt.setAttribute("aria-live", "polite");
    bt.after(barra, txt);
    let feitas = 0, falhas = 0, i = 0;
    const um = async () => { while (i < l.length) { const f = l[i++];
      try { const r = await fetch(encodeURI(f)); if (!r.ok) falhas++; await r.blob(); } catch (e) { falhas++; }
      barra.value = ++feitas; txt.textContent = `${feitas} de ${l.length}`; } };
    await Promise.all([um(), um(), um(), um()]);
    barra.remove();
    if (falhas) { txt.textContent = `⚠️ ${falhas} foto(s) não vieram. Tente de novo com a internet ligada.`; bt.disabled = false; return; }
    try { localStorage.setItem(CHAVE_FOTOS, V); } catch (e) {}
    txt.remove(); preencher(painel);
  }

  function preencher(painel) {
    if (!painel) return;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
    const instalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    let fotosOk = false; try { fotosOk = localStorage.getItem(CHAVE_FOTOS) === V; } catch (e) {}
    const partes = [];
    if (pedido && !instalado) partes.push(`<button type="button" data-lq="instalar">📲 Instalar o LABQUIM</button>`);
    else if (ios && !instalado) partes.push(`<span>📲 Para instalar no iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”.</span>`);
    if (pronto && !fotosOk && navigator.onLine && fotos().length) partes.push(`<button type="button" data-lq="fotos">📥 Guardar as ${fotos().length} fotos para usar sem internet (6,4 MB)</button>`);
    if (pronto) partes.push(`<span class="lq-selo">📴 Já funciona sem internet neste aparelho${fotosOk ? ", com todas as fotos" : ""}.</span>`);
    painel.innerHTML = partes.join("");
    painel.hidden = !partes.length;
    const bi = painel.querySelector('[data-lq="instalar"]');
    if (bi) bi.onclick = async () => { pedido.prompt(); await pedido.userChoice.catch(() => null); pedido = null; preencher(painel); };
    const bf = painel.querySelector('[data-lq="fotos"]');
    if (bf) bf.onclick = () => guardarFotos(bf, painel);
  }
  const painel = () => document.querySelector("[data-offline-painel]");

  addEventListener("online", atualizarAviso);
  addEventListener("offline", atualizarAviso);
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); pedido = e; preencher(painel()); });
  addEventListener("appinstalled", () => { pedido = null; preencher(painel()); });
  atualizarAviso(); preencher(painel());

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register(SW, { scope: BASE }).catch(() => null);
    navigator.serviceWorker.ready.then(reg => {
      pronto = true; preencher(painel());
      // o que a página carregou antes de o guardião existir (fontes, ícones, fotos desta tela)
      const urls = performance.getEntriesByType("resource").map(r => r.name).filter(u => /^https?:/.test(u));
      (reg.active || navigator.serviceWorker.controller)?.postMessage({ tipo: "guardar", urls });
    });
  }
})();
