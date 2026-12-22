import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test("reference tables fit mobile screens", async ({ page }) => {
  execFileSync(process.execPath, ["scripts/build-docs-site.mjs"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("https://**", route => route.abort());
  for (const name of ["ctl", "api-reference", "discordjs", "encoder-tuning", "errors", "install"]) {
    await page.goto(`/dist/docs-site/${name}.html`);
    await expect(page.locator("table").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
});
