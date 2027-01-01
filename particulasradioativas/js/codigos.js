/* RadioLab 3D · os marcadores de RA dos cartões impressos (V6.0).
   NUNCA mude a ordem nem troque um código: há cartões impressos. Código ou cartão novo entra no fim.
   São 100 quadros de 6 × 6 (36 bits), próprios do RadioLab. Cada um difere em 10 pontos ou mais dos outros, em qualquer giro,
   e em 9 ou mais dos 250 do dicionário comum (ARUCO_MIP_36h12), dos cem do OxiNomes, dos cem dos dois Azo e dos 60 do Ludo.
   O leitor aceita no máximo 4 pontos errados: um cartão nunca passa por outro. Quem confere é scripts/testes.mjs. */
export const NOME = "RADIO", BITS = 36, CODIGOS = [
  "0xe50d4ed5f", "0x17c43afde", "0xa2978b326", "0xa2e040e79", "0xd6ac316ae", "0xf617d3c6", "0x3e6b99b", "0x627d39fba",
  "0x41d10f68d", "0x314ac7892", "0x2d621b6b9", "0xd65617c74", "0x6a6ef9760", "0x1a8fc7cd1", "0x863141855", "0x4e5f154d3",
  "0xb6d9bd874", "0xd5953608e", "0x5dc926d43", "0xec06c50bd", "0x8a06e7d0f", "0x72b4d375d", "0x292f3feab", "0xb312aefdb",
  "0xf7e420228", "0x2e632e86a", "0x9cebdeae3", "0xc5f472bc", "0x7341b4c5c", "0xfe965911c", "0x12a85c7f8", "0xcdcf98fd7",
  "0x98d6067d1", "0xbd03284f5", "0x242247f84", "0x7e61339d2", "0x1dbb9ab03", "0x821e6b2c7", "0xd7f3249a6", "0x6a77c6de4",
  "0xdd5554640", "0x1bec779a1", "0x5e4ffe415", "0x20e1a8163", "0xc51c053fc", "0x9afbfa3f5", "0x805045934", "0x93a5d1cd9",
  "0x9b2754831", "0x668f9090b", "0xfa96e8562", "0x23a1af2d1", "0xdf6ad8613", "0x3c8fd8c3", "0xfb838a8c4", "0xeb680e7c3",
  "0xc99b5daad", "0x92d010aac", "0xc44cb3aca", "0x953b5c21", "0x4d254ac8a", "0xf4c390082", "0x15a561124", "0xcf4d3b226",
  "0xca9104182", "0x66f8550e9", "0x6d96991ba", "0x69dfcc167", "0xe7ff47e20", "0xb8991cf66", "0xc9b796abb", "0x8b4068e2e",
  "0x45393c0d0", "0x828faf9c5", "0xacaa433dd", "0x46dfc5dbf", "0xaf7ab8cb5", "0xa441b3831", "0x7d1caf293", "0x6e1d691e3",
  "0x7f08ba185", "0x24e4a76f4", "0xca13d5e3", "0xee6ac0f7f", "0xb43d61576", "0x62d0c5764", "0x985c5df7c", "0x119318925",
  "0x5551900ed", "0x1d506b0a7", "0xc77eba04", "0x4a9f5ed79", "0xffc0c487c", "0x630ad1c18", "0xe517ff14a", "0xdb90cde6b",
  "0xe6a62c255", "0x46fd3fed", "0xe9ec69f65", "0x24dec68fa"
];
/* o que cada marcador mostra (o número do marcador é a posição na lista): primeiro as seis emissões, depois os núcleos */
export const ORDEM = [
  "em:alfa", "em:betaMenos", "em:gama", "em:betaMais", "em:captura", "em:ti", "np-237", "u-238",
  "u-235", "u-234", "u-233", "pa-234", "pa-234m", "pa-233", "pa-231", "th-234",
  "th-232", "th-231", "th-230", "th-229", "th-228", "th-227", "ac-228", "ac-227",
  "ac-225", "ra-228", "ra-226", "ra-225", "ra-224", "ra-223", "ra-221", "fr-223",
  "fr-221", "rn-222", "rn-220", "rn-219", "rn-218", "rn-217", "at-219", "at-218",
  "at-217", "at-215", "po-218", "po-216", "po-215", "po-214", "po-213", "po-212",
  "po-211", "po-210", "bi-215", "bi-214", "bi-213", "bi-212", "bi-211", "bi-210",
  "bi-209", "pb-214", "pb-212", "pb-211", "pb-210", "pb-209", "pb-208", "pb-207",
  "pb-206", "tl-210", "tl-209", "tl-208", "tl-207", "tl-206", "tl-205", "hg-206",
  "am-241", "cs-137", "i-131", "tc-99", "sr-90", "co-60", "k-40", "f-18",
  "c-14", "h-3"
];
export const marcadorDe = id => ORDEM.indexOf(id);
export const codigoDe = id => "RL-" + String(marcadorDe(id)).padStart(2, "0");
