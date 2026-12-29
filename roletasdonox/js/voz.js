/* Roletas do NOX · leitura em voz alta, com a voz do próprio aparelho. Só fala quando a pessoa pede. */
const S = window.speechSynthesis;
export const temVoz = () => !!S && "SpeechSynthesisUtterance" in window;
/* fórmulas e sinais em palavras: +2 → mais 2, H⁺ → H mais, CO₂ → C O 2 */
export const falado = t => String(t).replace(/<[^>]+>/g, "").replace(/[A-Z][A-Za-z₀-₉()]*[₀-₉][A-Za-z₀-₉()]*|\bNaClO\b|\bHClO?\b|\bNaCl\b/g, f => f.replace(/([A-Z][a-z]?|[₀-₉]+|[()])/g, "$1 ").replace(/[()]/g, "").trim()).replace(/[₀-₉]/g, c => "₀₁₂₃₄₅₆₇₈₉".indexOf(c))
  .replace(/([²³]?)⁺/g, (m, n) => ` ${n === "²" ? "2 " : n === "³" ? "3 " : ""}mais`).replace(/(^|[\s(])\+(?=\d)/g, "$1mais ").replace(/(^|[\s(])[−-](?=\d)/g, "$1menos ").replace(/→/g, " forma ").replace(/\s\+\s/g, " mais ").replace(/\s+/g, " ");
export function falar(t, aoFim = () => {}){ if (!temVoz()) return aoFim(); S.cancel(); const u = new SpeechSynthesisUtterance(falado(t)), v = S.getVoices().find(v => /^pt[-_]BR/i.test(v.lang)); u.lang = "pt-BR"; if (v) u.voice = v; u.rate = 0.95; u.onend = u.onerror = () => aoFim(); S.speak(u); }
export const calar = () => { if (S) S.cancel(); };
