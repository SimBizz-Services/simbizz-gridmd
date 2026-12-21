// QA trigger: capture rendered desktop/mobile behavior in Chromium.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(error.message));

try {
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  assert.match(await page.title(), /SimBizz GridMD/);
  assert.match(await page.locator("h1").innerText(), /Spreadsheets, in a language you can read/);
  assert.equal(await page.locator("#spreadsheet tbody tr").count(), 6, "example workbook should render six rows");
  assert.equal(await page.locator("#sheet-tabs .sheet-tab").count(), 2, "example workbook should contain two worksheets");

  await page.locator('input[data-row="1"][data-column="3"]').click();
  assert.equal(await page.locator("#formula-input").inputValue(), "=B2-C2", "formula bar should show the selected cell formula");

  await page.locator("#formula-input").fill("=B2-C2-10");
  await page.locator("#formula-input").press("Enter");
  assert.equal(await page.locator('input[data-row="1"][data-column="3"]').inputValue(), "-10", "editing a formula should recalculate its result");
  await page.getByRole("button", { name: /Undo/ }).click();
  assert.equal(await page.locator('input[data-row="1"][data-column="3"]').inputValue(), "0", "undo should restore the previous formula result");

  await page.getByRole("button", { name: /Row/ }).click();
  assert.equal(await page.locator("#spreadsheet tbody tr").count(), 7, "adding a row should increase the row count");
  await page.getByRole("button", { name: /Undo/ }).click();
  assert.equal(await page.locator("#spreadsheet tbody tr").count(), 6, "undo should remove the added row");

  await page.getByRole("button", { name: /Column/ }).click();
  assert.match(await page.locator("#grid-status").innerText(), /5 columns/, "adding a column should increase the column count");
  await page.getByRole("button", { name: /Undo/ }).click();
  assert.match(await page.locator("#grid-status").innerText(), /4 columns/, "undo should remove the added column");

  await page.getByRole("button", { name: "Add worksheet" }).click();
  assert.equal(await page.locator("#sheet-tabs .sheet-tab").count(), 3, "adding a worksheet should create a tab");
  assert.equal(await page.locator("#sheet-tabs .sheet-tab.active").innerText(), "Sheet1", "new worksheet should become active");
  await page.getByRole("button", { name: /Undo/ }).click();
  assert.equal(await page.locator("#sheet-tabs .sheet-tab").count(), 2, "undo should remove the added worksheet");
  assert.equal(await page.locator("#sheet-tabs .sheet-tab.active").innerText(), "Budget", "undo should restore the previously active worksheet");

  await page.getByRole("tab", { name: /Source/ }).click();
  assert.equal(await page.locator("#source-panel").isVisible(), true, "Source view should be visible");
  assert.equal(await page.locator("#grid-panel").isVisible(), false, "Grid should be hidden in Source view");

  await page.getByRole("tab", { name: /Split/ }).click();
  assert.equal(await page.locator("#source-panel").isVisible(), true, "Source panel should be visible in Split view");
  assert.equal(await page.locator("#grid-panel").isVisible(), true, "Grid panel should be visible in Split view");

  await page.getByRole("button", { name: /Help/ }).click();
  assert.equal(await page.locator("#help-dialog").evaluate(dialog => dialog.open), true, "Help dialog should open");
  await page.getByRole("button", { name: "Done" }).click();
  assert.equal(await page.locator("#help-dialog").evaluate(dialog => dialog.open), false, "Help dialog should close");

  await page.locator('.toolbar-right details summary').click();
  const csvDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /CSV/ }).click();
  const csvDownload = await csvDownloadPromise;
  assert.match(csvDownload.suggestedFilename(), /\.csv$/i, "CSV export should download a CSV");

  await page.locator('.top-actions details summary').click();
  const gridmdDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save .gridmd" }).click();
  const gridmdDownload = await gridmdDownloadPromise;
  assert.match(gridmdDownload.suggestedFilename(), /\.gridmd$/i, "GridMD save should download a .gridmd file");

  await page.getByRole("tab", { name: /Grid/ }).click();
  await mkdir("artifacts", { recursive: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: "artifacts/desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "artifacts/mobile.png", fullPage: true });
  const mobileWidths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth
  }));
  assert.ok(mobileWidths.document <= mobileWidths.viewport + 1, `mobile page has horizontal overflow: ${JSON.stringify(mobileWidths)}`);
  assert.deepEqual(pageErrors, [], `browser runtime errors: ${pageErrors.join("; ")}`);
  console.log("Browser smoke tests passed. Mobile dimensions:", mobileWidths);
} finally {
  await browser.close();
}
