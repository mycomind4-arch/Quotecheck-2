import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
// Pin OCR runtime assets to a known commit in the original public QuoteCheck repo.
const sourceCommit = "49174537f4d02c7b23f4e07a4f865413a026b902";
const files = [
  [
    "public/tesseract/worker.min.js",
    "aca1229639fc9907d86f96e825955a2b7c5716d17f3bc3acd71f9c7ab66181fc",
  ],
  [
    "public/tesseract/tesseract-core-lstm.wasm",
    "5db58ea4d1bd4256be81e8ae3b4fa226c4625dfba1850b1b3308dbf3700e9929",
  ],
  [
    "public/tesseract/tesseract-core-lstm.wasm.js",
    "8f04aa0cc81e7bde33f80e92fa01a7a665f0b4884d098acf5de9c7104a11dfaa",
  ],
  [
    "public/tesseract/tesseract-core-simd-lstm.wasm",
    "66b601224a0c4a8977bc9d92dd39841189f9ca22cc4122fcd7208cdb0961eeef",
  ],
  [
    "public/tesseract/tesseract-core-simd-lstm.wasm.js",
    "ce20eda9533cbed1e6c2b4276fbae1e0adc61b6754b5513084be601787b457cf",
  ],
  [
    "public/tesseract/tesseract-core-simd.wasm",
    "baa2f54ef5af43ada4605fd7ae999bde3c6ecc96bfe0d0410b0b4f4a5f9c8b91",
  ],
  [
    "public/tesseract/tesseract-core-simd.wasm.js",
    "63f232c4f7a97b04e52eb940202700b2c6239783a75d0ff0553274fac530cd5c",
  ],
  [
    "public/tesseract/tesseract-core.wasm",
    "b47a852b19181ae0999f9d970c368cd351135a320ea978b35bd38602d8bcc0bc",
  ],
  [
    "public/tesseract/tesseract-core.wasm.js",
    "2b8c8c92b8788807061fb4bb16c5acdf000c149e100255f879f78d2c58ca9969",
  ],
  [
    "public/tessdata/eng.traineddata.gz",
    "ed350f3752f81ee8f38769edc14d92d997dababe23b565c59879372cc46a2468",
  ],
];

function sha256(data) {
  return createHash("sha256").update(data).digest("hex");
}

async function syncFile(relativePath, expectedHash) {
  const destination = join(root, relativePath);
  try {
    const current = await readFile(destination);
    if (sha256(current) === expectedHash) {
      process.stdout.write(`QuoteCheck OCR asset already present: ${relativePath}\n`);
      return;
    }
  } catch {
    // Missing file: fetch the pinned asset below.
  }

  const url = `https://raw.githubusercontent.com/mycomind4-arch/QuoteCheck/${sourceCommit}/${relativePath}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok) {
    throw new Error(`Could not fetch ${relativePath}: HTTP ${response.status}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const actualHash = sha256(bytes);
  if (actualHash !== expectedHash) {
    throw new Error(
      `Checksum mismatch for ${relativePath}: expected ${expectedHash}, got ${actualHash}`,
    );
  }

  await mkdir(dirname(destination), { recursive: true });
  const temporary = `${destination}.download`;
  await writeFile(temporary, bytes);
  await rename(temporary, destination);
  process.stdout.write(`QuoteCheck OCR asset downloaded and verified: ${relativePath}\n`);
}

for (const [relativePath, expectedHash] of files) {
  await syncFile(relativePath, expectedHash);
}

process.stdout.write("QuoteCheck: local Tesseract runtime and English data are ready.\n");
