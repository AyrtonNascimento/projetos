/* GeoMol Quest · captura de foto e vídeo (usa ../../captura.js, compartilhado).
   Arquivo próprio, e não dentro do lab.js: assim um lab.js antigo guardado no celular não quebra a RA e a RV. */
import { barraCaptura } from "../../captura.js?v=5";

/* 📸 Foto e ⏺️ Gravar de um visor 3D (só administrador) */
export const MARCA_CAP = "GeoMol Quest · GEPTEC/IFAL";
export const capturarVisor = (onde, visor, nome, video = () => null) =>
  barraCaptura(onde, () => ({ canvas: visor.renderer.domElement, renderer: visor.renderer, camera: visor.camera, video: video(), fundo: ["#22345f", "#14213D"] }), nome, { marca: MARCA_CAP });
