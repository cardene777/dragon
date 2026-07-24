import { test, expect } from "@playwright/test";

/**
 * AI 自身が verify する spec (Task #64、 user 依頼「confirm もできないのに渡すな」 対応)。
 *
 * 検証項目 (全 pass を条件に user に渡す):
 * 1. /editor で HTML canvas 経路が default 化されている (html-canvas-viewport が visible)
 * 2. ログイン API sample が初期表示、 lane 3 個 (Client / API / DB) が render
 * 3. edge 4 本の path.d を初回取得
 * 4. Client lane を 200px 右へ drag、 release 位置に留まる (transform の X が +200 変化)
 * 5. drop 後の edge path.d が初回と完全一致 = arrow 静止 (Miro-like 挙動、 user 意図)
 * 6. topic label 「ログインAPI」 が表示
 * 7. phase strip に phase label 4 個 が描画 (call / query / return / ok)
 */

const BASE_URL = process.env.AI_VERIFY_BASE_URL ?? "http://127.0.0.1:5173";

test.use({ baseURL: BASE_URL });

test("HTML canvas default + drag → arrow 静止 + topic/phase 描画", async ({ page }) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");

  // 1. HTML canvas 経路 default 化 verify
  const viewport = page.locator(".html-canvas-viewport");
  await expect(viewport).toBeVisible({ timeout: 10000 });

  // 2. lane 3 個 verify (Client / API / DB)
  const lanes = page.locator(".html-canvas-lane");
  await expect(lanes).toHaveCount(3);

  // 6. topic label verify
  const topic = page.locator(".html-canvas-topic");
  await expect(topic).toBeVisible();
  await expect(topic).toContainText("ログインAPI");

  // 7. phase strip verify (4 phase = call / query / return / ok)
  const phases = page.locator(".html-canvas-phase-strip [data-html-canvas-phase]");
  await expect(phases).toHaveCount(4);

  // 3. edge path.d を初回取得
  const edgePaths = page.locator(".html-canvas-edges path[d]").filter({ hasNot: page.locator("[fill]") });
  const initialDs = await edgePaths.evaluateAll((els) => els.map((el) => el.getAttribute("d")));
  expect(initialDs.length).toBeGreaterThan(0);

  // 4. Client lane を 200px 右へ drag
  const clientLane = page.locator('[data-html-canvas-lane-name="Client"]').first();
  await expect(clientLane).toBeVisible();
  const beforeBox = await clientLane.boundingBox();
  if (!beforeBox) throw new Error("Client lane boundingBox null");

  await page.mouse.move(beforeBox.x + beforeBox.width / 2, beforeBox.y + beforeBox.height / 2);
  await page.mouse.down();
  // 段階移動で drag 感知確実化
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(beforeBox.x + beforeBox.width / 2 + i * 20, beforeBox.y + beforeBox.height / 2, { steps: 2 });
  }
  await page.mouse.up();
  await page.waitForTimeout(500); // debounce + re-render 待ち

  // Client lane の drop 後位置 verify (200px 右へ移動していれば OK)
  const afterBox = await clientLane.boundingBox();
  if (!afterBox) throw new Error("Client lane afterBox null");
  const shift = afterBox.x - beforeBox.x;
  expect(shift).toBeGreaterThan(150); // drag 200px を許容誤差 50px で
  expect(shift).toBeLessThan(250);

  // 5. edge path.d が drop 後も不変 = arrow 静止 verify (Miro-like 挙動、 user 意図)
  const afterDs = await edgePaths.evaluateAll((els) => els.map((el) => el.getAttribute("d")));
  expect(afterDs.length).toBe(initialDs.length);
  for (let i = 0; i < initialDs.length; i++) {
    expect(afterDs[i]).toBe(initialDs[i]);
  }
});
