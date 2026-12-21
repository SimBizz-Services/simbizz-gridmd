/* Copyright 2026 SimBizz. Licensed under the Apache License, Version 2.0. See LICENSE. */
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const port = Number(process.env.PORT ?? 4173);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".md": "text/markdown; charset=utf-8", ".gridmd": "text/plain; charset=utf-8", ".webmanifest":"application/manifest+json" };
if (!existsSync(root)) {
  console.error("Build output not found. Run `npm run build` first.");
  process.exit(1);
}
createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
  const safePath = path.normalize(path.join(root, pathname));
  if (safePath !== root && !safePath.startsWith(root + path.sep)) { response.writeHead(403); response.end("Forbidden"); return; }
  let target = safePath;
  if (existsSync(target) && statSync(target).isDirectory()) target = path.join(target, "index.html");
  if (!existsSync(target)) { response.writeHead(404); response.end("Not Found"); return; }
  response.writeHead(200, { "Content-Type": types[path.extname(target)] ?? "application/octet-stream", "X-Content-Type-Options": "nosniff" });
  createReadStream(target).pipe(response);
}).listen(port, () => console.log(`SimBizz GridMD: http://localhost:${port}`));
