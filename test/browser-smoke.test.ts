import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";

it("checks the browser smoke destination before copying fixtures", () => {
  const cwd = mkdtempSync(join(tmpdir(), "libopus-target-"));
  const run = (...args: string[]) => spawnSync(process.execPath, [resolve("scripts/browser-smoke.mjs"), ...args], {
    cwd, encoding: "utf8", timeout: 5000,
  });
  try {
    for (const args of [[], [""], ["  "]]) {
      const result = run(...args);
      expect(result.status).toBe(1);
      expect(result.stderr).toMatch(/consumer directory/);
    }
    const help = run("--help");
    expect(help.status).toBe(0);
    expect(help.stdout).toMatch(/^Usage:/);
    expect(help.stderr).toBe("");
    expect(readdirSync(cwd)).toEqual([]);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
