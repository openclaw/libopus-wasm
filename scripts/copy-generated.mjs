import fs from "node:fs/promises";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");
const sourceDir = path.join(repoRoot, "src", "generated");
const outputDir = path.join(repoRoot, "dist", "generated");

await fs.mkdir(outputDir, { recursive: true });
await fs.copyFile(
  path.join(sourceDir, "libopus.generated.mjs"),
  path.join(outputDir, "libopus.generated.mjs"),
);
