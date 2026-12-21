/* Copyright 2026 SimBizz. Licensed under the Apache License, Version 2.0. See LICENSE. */
import { cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const entry of ["index.html", "office.html", "favicon.svg", "src", "docs", "examples", "LICENSE", "NOTICE", "README.md", "CHANGELOG.md", "OWNERSHIP.md", ".nojekyll"]) {
  await cp(path.join(root, entry), path.join(dist, entry), { recursive: true });
}
console.log(`SimBizz GridMD build created at ${dist}`);
