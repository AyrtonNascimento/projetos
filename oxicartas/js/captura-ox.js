/* OxiCartas · foto e gravação do 3D. Os botões vêm de ../../captura.js e só aparecem para o administrador. */
import { barraCaptura } from "../../captura.js?v=7";
export const capturar = (onde, F) => barraCaptura(onde, () => ({ canvas: F.renderer.domElement, renderer: F.renderer, camera: F.camera, fundo: ["#ffffff", "#d6e4f7"] }), () => "oxicartas-3d", { marca: "OxiCartas · GEPTEC/IFAL" });
