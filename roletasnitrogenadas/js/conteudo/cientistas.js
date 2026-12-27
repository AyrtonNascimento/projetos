/* RoletasLab 3D · cientistas. fala: texto escrito para a plataforma, com base na história; não é citação.
   Etapa 1: só os três com retrato em domínio público já no projeto. A linha do tempo completa (dez nomes) chega na Etapa 3,
   e só com retratos de licença livre conferida; sem retrato livre, o cientista aparece com um cartão sem foto. */
const PD = "Domínio público, via Wikimedia Commons.";
export const CIENTISTAS = [
  { id: "wohler", nome: "Friedrich Wöhler", vida: "1800–1882 · Alemanha", u: [], tom: [0.9, 0.95],
    fala: "Em 1828 eu aquecia um sal de laboratório, o cianato de amônio, e obtive cristais de ureia, a mesma da urina. Muita gente achava que só um ser vivo podia fabricar uma substância assim. A ureia tem dois grupos NH₂ presos ao mesmo carbono: é uma diamida. Procure por ela entre as moléculas.",
    f: ["Obtive ureia a partir de um sal, sem precisar de um ser vivo."], cr: "Litografia de Rudolph Hoffmann, 1856. " + PD },
  { id: "hofmann", nome: "August von Hofmann", vida: "1818–1892 · Alemanha", u: ["amina", "nitro", "nitrila"], tom: [0.8, 0.95],
    fala: "Comparei as aminas com a amônia: troque um, dois ou três hidrogênios por cadeias de carbono e terá aminas primárias, secundárias e terciárias. Em 1865, dei uma aula com modelos feitos de bolas de croqué. O carbono preto, o oxigênio vermelho e o nitrogênio azul vêm daí. Reconhece as cores?",
    f: ["Montei moléculas com bolas de croqué: carbono preto, oxigênio vermelho, nitrogênio azul.", "Separei as aminas em primárias, secundárias e terciárias."], cr: "Pintura de Heinrich von Angeli, 1890. " + PD },
  { id: "pasteur", nome: "Louis Pasteur", vida: "1822–1895 · França", u: [], tom: [0.85, 0.95],
    fala: "Antes das vacinas, fui químico. Em 1848, com uma pinça e uma lupa, separei cristais que eram imagens no espelho um do outro. Muitos remédios nitrogenados também têm duas formas assim, como a fenilefrina e a nicotina, e o corpo reconhece só uma delas. Compare com atenção: a mesma fórmula pode ser outra molécula.",
    f: ["Separei com uma pinça cristais que eram imagens no espelho."], cr: "Fotografia de Paul Nadar, antes de 1895. " + PD }
];
export const doMundo = m => CIENTISTAS.find(c => c.mundo === m), daUnidade = u => CIENTISTAS.find(c => c.u.includes(u));
export const OUTROS_RETRATOS = [];
