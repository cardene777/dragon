import { test } from "@playwright/test";

const BASE_URL = process.env.AI_VERIFY_BASE_URL ?? "http://localhost:4323";
test.use({ baseURL: BASE_URL, viewport: { width: 1920, height: 1080 } });

test("debug cdl drag DSL", async ({ page }) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2500);
  const header = page.locator('[data-cdl-node="client-header"]').first();
  const bb = await header.boundingBox();
  if (!bb) throw new Error("null");
  const nodesBefore = await page.evaluate(() =>
    Array.from(document.querySelectorAll("[data-cdl-node]")).map((el) => ({
      id: el.getAttribute("data-cdl-node"),
      r: el.getBoundingClientRect(),
    })).filter((n) => (n.id ?? "").includes("client")),
  );
  console.log("[before]", JSON.stringify(nodesBefore.map((n) => ({ id: n.id, x: Math.round(n.r.x), y: Math.round(n.r.y) }))));
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.waitForTimeout(300);
  await page.mouse.down();
  await page.mouse.move(bb.x + bb.width / 2 + 120, bb.y + bb.height / 2 + 60, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(1000);
  const dsl = await page.evaluate(() => document.querySelector(".cm-content")?.textContent ?? "");
  console.log("[DSL]", dsl.slice(0, 900));
  const nodesAfter = await page.evaluate(() =>
    Array.from(document.querySelectorAll("[data-cdl-node]")).map((el) => ({
      id: el.getAttribute("data-cdl-node"),
      r: el.getBoundingClientRect(),
    })).filter((n) => (n.id ?? "").includes("client")),
  );
  console.log("[after]", JSON.stringify(nodesAfter.map((n) => ({ id: n.id, x: Math.round(n.r.x), y: Math.round(n.r.y) }))));
});
