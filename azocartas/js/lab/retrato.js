/* Retratos em movimento (só câmera e luz; o rosto não é alterado), voz com legenda e jogo "Quem fez isso?" */
import { $, $$, esc, embaralhar } from "../../../geometriamolecular/js/util.js";
import { CIENTISTAS } from "./conteudo/cientistas.js";
import { calmo } from "./festa.js";

export const retrato = (c, tam = "") => `<figure class="rv ${tam}"><div class="rv-q">${c.semFoto ? `<span class="rv-ini" role="img" aria-label="${esc(c.nome)} (sem retrato com licença livre)">${esc(((w) => w[0][0] + w[w.length - 1][0])(c.nome.split(" ").filter(x => /^[A-ZÀ-Ý]/.test(x))))}</span>` : `<img src="../dadosnitrogenados/img/cientistas/${c.id}.jpg" alt="Retrato de ${esc(c.nome)}" loading="lazy" decoding="async">`}<i class="rv-l" aria-hidden="true"></i><span class="rv-o" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div></figure>`;

/* o quadro se inclina com o mouse, o dedo ou a inclinação do celular */
export function inclinar(el){
  const mover = e => { if (calmo()) return; $$(".rv", el).forEach(f => { const r = f.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5, perto = Math.abs(x) < 1.6 && Math.abs(y) < 1.6; f.style.setProperty("--rx", perto ? (-y * 9).toFixed(1) + "deg" : "0deg"); f.style.setProperty("--ry", perto ? (x * 12).toFixed(1) + "deg" : "0deg"); }); };
  addEventListener("pointermove", mover, { passive: true }); return () => removeEventListener("pointermove", mover);
}

let calar = null;
export const pararVoz = () => { if (calar) calar(); };
/* lê a fala em voz alta e marca a palavra; sem voz no aparelho, a legenda avança sozinha */
export function falar(c, caixa, aoFim = () => {}){
  pararVoz(); const leg = $(".fala-t", caixa), P = c.fala.split(/(\s+)/), fig = $(".rv", caixa); let tm = 0, fim = false;
  leg.innerHTML = P.map((p, i) => /^\s+$/.test(p) ? p : `<span data-w="${i}">${esc(p)}</span>`).join(""); if (fig) fig.classList.add("fala");
  const marca = ch => { let s = 0; for (let i = 0; i < P.length; i++) { s += P[i].length; if (s > ch) { $$(".on", leg).forEach(x => x.classList.remove("on")); const w = leg.querySelector(`[data-w="${i}"]`); if (w) w.classList.add("on"); return; } } };
  const acabar = ok => { if (fim) return; fim = true; calar = null; clearInterval(tm); if (fig) fig.classList.remove("fala"); $$(".on", leg).forEach(x => x.classList.remove("on")); aoFim(ok); };
  const sozinha = () => { let ch = 0; tm = setInterval(() => { marca(ch); ch += 3; if (ch > c.fala.length) acabar(true); }, 190); };
  calar = () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); acabar(false); };
  const vozes = "speechSynthesis" in window ? speechSynthesis.getVoices() : [];
  if (!("speechSynthesis" in window)) { sozinha(); return; }
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(c.fala); u.lang = "pt-BR"; const v = vozes.find(x => /pt[-_]BR/i.test(x.lang)) || vozes.find(x => /^pt/i.test(x.lang)); if (v) u.voice = v; [u.pitch, u.rate] = c.tom;
  let andou = false; u.onboundary = e => { andou = true; clearInterval(tm); marca(e.charIndex); }; u.onend = () => { if (andou || !tm) acabar(true); }; u.onerror = () => { if (!fim && !tm) sozinha(); };
  speechSynthesis.speak(u); setTimeout(() => { if (!andou && !fim && !tm) sozinha(); }, 1800); // algumas vozes não avisam em que palavra estão
}
/* cartão do cientista, com o botão de ouvir. registrar(id): conta como ouvido ou lido */
export const cartao = (c, tit = "") => `<div class="sab" data-sab="${c.id}">${retrato(c)}<div class="sab-t">${tit ? `<p class="sab-m">${tit}</p>` : ""}<h3>${esc(c.nome)}</h3><p class="sab-v">${c.vida}</p><p class="fala-t">${esc(c.fala)}</p><p class="sab-av">Fala escrita para a plataforma, com base na história. Não é citação.</p><div class="linha"><button type="button" class="btn peq" data-ouvir aria-pressed="false">Ouvir ${esc(c.nome.split(" ")[0])}</button><button type="button" class="btn peq" data-li>Já li</button></div></div></div>`;
export function ligarCartoes(el, registrar){
  $$("[data-sab]", el).forEach(x => { const c = CIENTISTAS.find(k => k.id === x.dataset.sab), b = $("[data-ouvir]", x), volta = () => { b.textContent = "Ouvir de novo"; b.setAttribute("aria-pressed", "false"); };
    b.onclick = () => { if (b.getAttribute("aria-pressed") === "true") return pararVoz(); falar(c, x, volta); b.textContent = "Parar"; b.setAttribute("aria-pressed", "true"); registrar(c.id); }; const l = $("[data-li]", x); l.onclick = () => { l.textContent = "Lido"; l.disabled = true; registrar(c.id); }; });
  const t = inclinar(el); return () => { t(); pararVoz(); };
}

/* "Quem fez isso?": oito rodadas */
export function jogoQuem(el, melhor, aoFim){
  const R = embaralhar(CIENTISTAS.flatMap(c => c.f.map(f => [f, c]))).slice(0, 8); let k = 0, ok = 0;
  const rodada = () => {
    const [f, c] = R[k], ops = embaralhar([c, ...embaralhar(CIENTISTAS.filter(x => x !== c)).slice(0, 3)]);
    el.innerHTML = `<p class="q-n">Rodada ${k + 1} de ${R.length} · ${ok} ${ok === 1 ? "acerto" : "acertos"}</p><p class="quem-f">${f}</p><div class="quem-o">${ops.map((o, i) => `<button type="button" data-i="${i}">${retrato(o, "peq")}<b>${esc(o.nome)}</b></button>`).join("")}</div><div data-r role="status"></div>`;
    $$("[data-i]", el).forEach(b => b.onclick = () => { const o = ops[+b.dataset.i], certo = o === c; ok += certo; document.dispatchEvent(new CustomEvent("qo:resposta", { detail: certo }));
      $$("[data-i]", el).forEach((y, i) => { y.disabled = true; y.classList.toggle("certa", ops[i] === c); y.classList.toggle("errada", y === b && !certo); });
      $("[data-r]", el).innerHTML = `<p class="quem-r"><b>${certo ? "Isso!" : `Foi ${esc(c.nome)}.`}</b> ${c.vida}</p><button type="button" class="btn pri" data-s>${k < R.length - 1 ? "Próxima" : "Ver o resultado"}</button>`; const s = $("[data-s]", el); s.focus(); s.onclick = () => { if (++k < R.length) rodada(); else fim(); }; });
  };
  const fim = () => { aoFim(ok); el.innerHTML = `<p class="quem-f">${ok} de ${R.length} acertos.</p><p>${ok === R.length ? "Você conhece toda a turma." : ok > melhor ? "Novo recorde." : `Seu melhor resultado é ${Math.max(ok, melhor)}. Leia os cartões dos mundos e tente de novo.`}</p><button type="button" class="btn pri" data-n>Jogar de novo</button>`; $("[data-n]", el).onclick = () => { melhor = Math.max(ok, melhor); k = ok = 0; jogoQuem(el, melhor, aoFim); }; $("[data-n]", el).focus(); };
  rodada();
}
