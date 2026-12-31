/* AzoNomes e AzoCartas · os marcadores de RA dos dois jogos. NUNCA mude a ordem nem troque um código: há cartões impressos. Código novo entra no fim.
   São cem quadros de 6 × 6 (36 bits), próprios dos dois Azo, que têm as mesmas moléculas: um cartão impresso em um funciona no outro.
   Cada um difere em 11 pontos ou mais dos outros cem, em qualquer giro, e em 10 ou mais dos 250 do dicionário comum e dos cem do OxiNomes. O leitor aceita no máximo 4 pontos errados: um cartão nunca passa por outro.
   Quem confere é scripts/testes.mjs. */
export const NOME = "AZO", BITS = 36, CODIGOS = [
  "0x49eb56a8f", "0xa936d0383", "0x15ee6960a", "0x81d0c0516", "0x148588080", "0x6bbbdff47", "0xcc155e44b", "0xbe718aa1",
  "0x1446b3e2c", "0x8bbe9e24b", "0x9f67f912b", "0xbe13d7e93", "0x9ce0d4e0c", "0x88812624b", "0xcf334a667", "0xe5c63ef77",
  "0xaa6f62adf", "0xb5ffd115a", "0x1de825fa7", "0xa650bedbc", "0x63d5b3fab", "0x1ca0ec370", "0xf9c2211f7", "0x154e2cd9d",
  "0x9abf22f10", "0x96f65c685", "0x51a236123", "0x20ef4c343", "0x7cbe01c12", "0x3e95fa4ff", "0x3e2319089", "0x1c09eec16",
  "0x3f2892ad0", "0xbbcdcbb52", "0x15ad5b3c8", "0x26d8eed9", "0x22b8e9e55", "0x26765fab3", "0x13b2006ea", "0x5dd9fdd6c",
  "0x53a8d984d", "0x8a31f78cf", "0x9ab032c2b", "0x688852079", "0xfc4f6055d", "0xd712ea92f", "0x5cb736e6a", "0x3327aee3c",
  "0xad40442c4", "0xdec673a91", "0xe868bc3a8", "0xe1a2ead4", "0x361fc0242", "0x6cd94aa4", "0x8f9d30535", "0x87d49e466",
  "0x6c9fe35f2", "0x3c8b3b7b7", "0xcff9a182b", "0xe4d6f2143", "0x4dbf41a78", "0x606ac19f4", "0x4fa2a5d5b", "0xc4703364b",
  "0xb65025699", "0x750cc45f5", "0x965be6ab8", "0xd2ebf17b1", "0x8d386f987", "0x5cfc4faa2", "0x4272a4c8b", "0x4cd420a5e",
  "0x5e340328f", "0x3a4aba896", "0x16d0df60b", "0xecf68540f", "0x3d69e5201", "0x6efe7f7ae", "0x6be18941f", "0x42a4171f4",
  "0xdd41acfa9", "0x4c58d75fb", "0x6ee04caa9", "0x2b14fcd3b", "0x509b7f26c", "0xd9af9a235", "0x43c169831", "0xbb7f34bd1",
  "0x81648a2bd", "0xe57bba2ca", "0x4a6925cb5", "0x1f89f3ebb", "0x5780e7253", "0xdf6c4ca4", "0x2e3a80471", "0x505f9b314",
  "0xac138b986", "0x5f6bf0f67", "0x41fef53ed", "0x905964d58"
];
