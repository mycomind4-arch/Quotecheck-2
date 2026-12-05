import { cp, mkdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const pdfjs = join(root, "node_modules", "pdfjs-dist");
const destination = join(root, "public", "pdfjs");

async function copy(source, target) {
  await stat(source);
  await mkdir(dirname(target), { recursive: true });
  await cp(source, target, { recursive: true, force: true });
}

try {
  await mkdir(destination, { recursive: true });
  await copy(
    join(pdfjs, "legacy", "build", "pdf.worker.min.mjs"),
    join(destination, "pdf.worker.min.mjs"),
  );
  for (const folder of ["wasm", "cmaps", "standard_fonts", "iccs"]) {
    await copy(join(pdfjs, folder), join(destination, folder));
  }
  await copy(join(pdfjs, "web", "images"), join(destination, "images"));
  process.stdout.write("QuoteCheck: synchronized self-hosted PDF.js assets.\n");
} catch (error) {
  process.stderr.write(`QuoteCheck: could not synchronize PDF.js assets: ${error.message}\n`);
  process.exitCode = 1;
}
