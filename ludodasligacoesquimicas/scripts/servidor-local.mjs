/* Servidor para testar no computador, sem PHP e sem banco. Uso: node scripts/servidor-local.mjs (ou ABRIR-NO-COMPUTADOR.cmd)
   Só responde neste computador (127.0.0.1). Entra com uma conta de teste de mentira; o progresso vive na memória e some ao fechar.
   Nunca entrega .php, .sql, .env nem arquivos ocultos (a pasta projetos/ tem segredos.php). */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exec } from "node:child_process";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), PORTA = +process.env.PORTA || 8140;
const TIPO = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".webp": "image/webp", ".glb": "model/gltf-binary", ".woff2": "font/woff2" };
const USUARIO = { id: 0, nome: "Visitante de Teste", email: "teste@local", admin: false, pcd: [], ajustes: [] }, progresso = {};
const json = (r, o, c = 200) => { r.writeHead(c, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); r.end(JSON.stringify(o)); };

http.createServer((q, r) => {
  const u = new URL(q.url, "http://local"); let p;
  try { p = decodeURIComponent(u.pathname); } catch (e) { r.writeHead(400); return r.end(); }
  if (p === "/") { r.writeHead(302, { Location: "/ludodasligacoesquimicas/" }); return r.end(); }
  if (p.startsWith("/api/")) {
    if (p === "/api/me.php") return json(r, { success: "true", usuario: USUARIO });
    if (p === "/api/progresso.php") {
      if (q.method !== "POST") return json(r, { success: "true", dados: progresso[u.searchParams.get("jogo")] || null });
      let c = ""; q.on("data", d => { c += d; if (c.length > 1e6) q.destroy(); }); q.on("end", () => { try { const j = JSON.parse(c); progresso[j.jogo] = j.dados; } catch (e) { /* ignora */ } json(r, { success: "true" }); }); return;
    }
    return json(r, { success: "false", message: "Este recurso só funciona no site publicado." }, 503);
  }
  if (p.endsWith("/")) p += "index.html";
  const arq = path.resolve(RAIZ, "." + p), ext = path.extname(arq).toLowerCase();
  if (!arq.startsWith(RAIZ + path.sep) || !TIPO[ext] || p.split("/").some(s => s.startsWith("."))) { r.writeHead(404); return r.end("não encontrado"); }
  fs.readFile(arq, (e, d) => { if (e) { r.writeHead(404); return r.end("não encontrado"); } r.writeHead(200, { "Content-Type": TIPO[ext], "Cache-Control": "no-store" }); r.end(d); });
}).on("error", e => { if (e.code === "EADDRINUSE" && process.argv.includes("--abrir")) exec(`start "" "http://localhost:${PORTA}/ludodasligacoesquimicas/"`); console.error(e.code === "EADDRINUSE" ? `A porta ${PORTA} já está em uso: talvez a plataforma já esteja aberta em http://localhost:${PORTA}/ludodasligacoesquimicas/` : e.message); process.exitCode = 1; })
  .listen(PORTA, "127.0.0.1", () => {
    const url = `http://localhost:${PORTA}/ludodasligacoesquimicas/`;
    console.log(`\n  OxiNomes aberto em ${url}\n  Deixe esta janela aberta enquanto testa. Para encerrar, feche a janela.\n`);
    if (process.argv.includes("--abrir")) exec(`start "" "${url}"`);
  });
