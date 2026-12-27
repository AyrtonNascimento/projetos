/* =========================================================
   Roletas dos Hidrocarbonetos · Carbonito, o mediador
   Um átomo de carbono com quatro "braços" (as quatro ligações: a tetravalência à vista).
   Ele acompanha cada passo: pergunta antes de dar a resposta, dá dicas em níveis e explica o erro.
   As falas são escritas à mão e conferidas com o motor químico; ele não usa IA.
   Com movimento reduzido, o Carbonito fica parado. O botão 🔊 lê a fala em voz alta.
   ========================================================= */
const HUMORES = {
  neutro: { boca: "M-9 9 Q0 14 9 9", sob: "" },
  feliz: { boca: "M-11 7 Q0 19 11 7", sob: "" },
  pensando: { boca: "M-7 11 L7 9", sob: `<path d="M-15 -16 l9 -3 M6 -19 l9 3" stroke="#e2e8f0" stroke-width="2.4" stroke-linecap="round"/>` },
  atencao: { boca: "M-6 10 Q0 6 6 10", sob: `<path d="M-15 -19 l9 2 M6 -17 l9 -2" stroke="#e2e8f0" stroke-width="2.4" stroke-linecap="round"/>` },
  festa: { boca: "M-11 6 Q0 21 11 6 Z", sob: "" }
};
export function carbonitoSVG(humor = "neutro", tam = 92) {
  const h = HUMORES[humor] || HUMORES.neutro;
  // quatro ligações em projeção tetraédrica, com um hidrogênio na ponta de cada uma
  const bracos = [[-46, -30], [46, -30], [-30, 44], [34, 42]].map(([x, y]) =>
    `<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="8.5" fill="#f8fafc" stroke="#64748b" stroke-width="2"/>`).join("");
  return `<svg class="carbonito-svg" viewBox="-60 -50 120 104" width="${tam}" height="${tam}" aria-hidden="true" focusable="false">
    <defs><radialGradient id="cbG" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#64748b"/><stop offset=".55" stop-color="#334155"/><stop offset="1" stop-color="#0f172a"/></radialGradient></defs>
    <g class="cb-corpo">${bracos}
      <circle r="30" fill="url(#cbG)" stroke="#0b1220" stroke-width="2"/>
      <ellipse cx="-10" cy="-17" rx="9" ry="5" fill="#fff" opacity=".25"/>
      <g class="cb-olhos"><ellipse cx="-10" cy="-4" rx="6.2" ry="7.4" fill="#fff"/><ellipse cx="10" cy="-4" rx="6.2" ry="7.4" fill="#fff"/>
        <circle cx="-9" cy="-3" r="3.3" fill="#0b1220"/><circle cx="11" cy="-3" r="3.3" fill="#0b1220"/></g>
      ${h.sob}
      <path d="${h.boca}" stroke="#f8fafc" stroke-width="2.6" fill="${humor === "festa" ? "#f8fafc" : "none"}" stroke-linecap="round"/>
      <text x="0" y="25" text-anchor="middle" font-size="9" font-weight="900" fill="#fbbf24" font-family="Segoe UI,system-ui,sans-serif">C</text>
    </g></svg>`;
}

const falar = t => {
  try {
    if (window.GEPTEC_A11Y && GEPTEC_A11Y.ler) return GEPTEC_A11Y.ler(t);
    if ("speechSynthesis" in window) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "pt-BR"; speechSynthesis.speak(u); }
  } catch (e) {}
};

/* Põe o Carbonito em "el". Devolve { dizer(texto, humor), el }.
   O balão é uma região "status": o leitor de tela anuncia cada fala nova. */
export function criarCarbonito(el, fala = "", humor = "neutro") {
  el.classList.add("carbonito");
  el.innerHTML = `<div class="cb-avatar">${carbonitoSVG(humor)}</div>
    <div class="cb-balao"><p class="cb-nome">Carbonito <small>mediador</small></p><p class="cb-fala" role="status"></p>
    <button type="button" class="bt mini cb-ouvir" aria-label="Ouvir a fala do Carbonito">🔊 Ouvir</button></div>`;
  const f = el.querySelector(".cb-fala"), av = el.querySelector(".cb-avatar");
  let atual = "";
  const dizer = (t, h = "neutro") => { atual = t.replace(/<[^>]+>/g, ""); f.innerHTML = t; av.innerHTML = carbonitoSVG(h); av.classList.remove("cb-pulo"); void av.offsetWidth; av.classList.add("cb-pulo"); };
  el.querySelector(".cb-ouvir").addEventListener("click", () => falar(atual));
  dizer(fala, humor);
  return { dizer, el };
}

/* falas fixas, usadas em mais de uma tela */
export const FALAS = {
  inicio: "Olá! Eu sou o <b>Carbonito</b>, um átomo de carbono. Tenho quatro ligações para fazer, e é por isso que formo tantas cadeias. Vou acompanhar você nas roletas: gire, construa e dê nome às moléculas!",
  prefixo: n => `A roleta deu <b>${n} carbono${n > 1 ? "s" : ""}</b>. Qual prefixo indica essa quantidade?`,
  infixo: "Agora a roleta das ligações. O infixo conta que tipo de ligação existe entre os carbonos.",
  gire: "Caiu em <b>GIRE NOVAMENTE</b>. É a regra do jogo: gire a roleta 02 de novo.",
  posicao: "Você decide onde fica a ligação. Toque no espaço entre dois carbonos. Pense: de que lado a numeração vai começar?",
  valencia: "Cada carbono faz quatro ligações. Conte as ligações com os vizinhos e complete com hidrogênios o que faltar.",
  formula: "Some os carbonos e os hidrogênios para escrever a fórmula molecular.",
  nome: "Agora o nome: prefixo (quantos carbonos) + infixo (que ligação) + o (hidrocarboneto). Se houver ligação dupla ou tripla, diga em que carbono ela começa.",
  ramos: "A roleta 03 diz quantos ramos (radicais) entram. Para cada um, gire a roleta 01 de novo: ela diz o tamanho do ramo.",
  ramoPos: "Escolha em que carbono o ramo entra. Atenção: depois de prender os ramos, a cadeia mais longa pode mudar!",
  principal: "Antes de dar o nome, procure a cadeia principal: a sequência mais longa de carbonos (e, quando há dupla ou tripla, a que passa por ela).",
  certo: ["Isso! Cadeia bem construída.", "Muito bem! Nome e estrutura conferem.", "Certo! A IUPAC concorda com você."],
  quase: ["Quase! Leia a explicação e compare com a sua resposta.", "Esse ponto engana muita gente. Veja o porquê abaixo.", "Errar faz parte: a explicação mostra o caminho."]
};
