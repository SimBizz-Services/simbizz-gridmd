/* Copyright 2026 SimBizz. Licensed under the Apache License, Version 2.0. See LICENSE. */
import { cp, mkdir, rm, readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createHash } from "node:crypto";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const entry of ["index.html", "office.html", "manifest.webmanifest", "favicon.svg", "src", "docs", "examples", "LICENSE", "NOTICE", "README.md", "CHANGELOG.md", "OWNERSHIP.md", ".nojekyll"]) {
  await cp(path.join(root, entry), path.join(dist, entry), { recursive: true });
}
console.log(`SimBizz GridMD build created at ${dist}`);

const walk=async(dir)=>{const entries=await readdir(dir,{withFileTypes:true});return (await Promise.all(entries.map(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]))).flat();};
const assets=(await walk(dist)).filter(file=>/\.(?:html|js|css|svg|webmanifest|gridmd|md)$/.test(file)).sort();
const hash=createHash('sha256');for(const asset of assets){hash.update(path.relative(dist,asset));hash.update(await readFile(asset));}
const version='simbizz-office-'+hash.digest('hex').slice(0,16);
const urls=assets.map(file=>'./'+path.relative(dist,file).split(path.sep).join('/'));urls.push('./');
await writeFile(path.join(dist,'sw.js'),`const CACHE=${JSON.stringify(version)},ASSETS=${JSON.stringify(urls)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('simbizz-office-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const url=new URL(e.request.url);if(e.request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;e.respondWith(caches.open(CACHE).then(async cache=>{const hit=await cache.match(e.request,{ignoreSearch:true});return hit||fetch(e.request);}));});
`);
