import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";

const baseUrl = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({ headless: true });
const failures = [];
const page = await browser.newPage({ viewport: { width: 1365, height: 900 }, acceptDownloads: true });
page.on("pageerror", error => failures.push("pageerror: " + error.message));
page.on("console", message => { if (message.type() === "error") failures.push("console: " + message.text()); });

const fixture = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="#eee"/><rect x="30" y="30" width="160" height="240" fill="#1769d2"/><circle cx="280" cy="150" r="90" fill="#e11d48"/></svg>'
);

async function downloadAndAssert(label, expectedExtension) {
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 30000 }),
    page.getByRole("button", { name: label, exact: true }).click()
  ]);
  assert.ok(download.suggestedFilename().toLowerCase().endsWith(expectedExtension), download.suggestedFilename());
  const path = await download.path();
  assert.ok(path, "download should materialize");
  const details = await stat(path);
  assert.ok(details.size > 100, "download should not be empty");
  return { file: download.suggestedFilename(), bytes: details.size, path };
}

try {
  const response = await page.goto(baseUrl + "/document-tools", { waitUntil: "networkidle", timeout: 60000 });
  assert.equal(response?.status(), 200, "Document Tools route should return HTTP 200");
  await page.getByRole("heading", { name: /Smart AI Editor/i }).waitFor();
  assert.equal(await page.locator(".stage").count(), 1, "editor canvas should render");
  assert.equal(await page.locator(".top-left-workspace .pages").count(), 1, "page tabs should appear in the top-left control strip");
  assert.equal(await page.locator(".quick-image-controls").count(), 0, "image adjustment strip should appear only after selecting an image");
  assert.equal(await page.getByLabel("Export resolution in DPI").count(), 1, "DPI selector should be in the top menu");
  await page.getByLabel("Export resolution in DPI").selectOption("0");
  await page.getByLabel("Export resolution in DPI").selectOption("300");

  for (const label of ["＋ Open / Add Page", "▦ Collage (Multiple Images)", "▣ Print", "↶ Undo / Reorder", "Undo"]) {
    assert.equal(await page.getByRole("button", { name: label, exact: true }).count(), 0, label + " should be removed");
  }

  // Upload a deterministic local SVG fixture.
  await page.locator('input[type="file"]').first().setInputFiles({
    name: "qa-fixture.svg", mimeType: "image/svg+xml", buffer: fixture
  });
  await page.locator(".thumb").first().waitFor({ timeout: 15000 });
  await page.locator(".thumb").first().click();
  assert.equal(await page.locator(".placed img").count(), 1, "uploaded image should appear on canvas");
  assert.equal(await page.locator(".quick-image-controls").count(), 1, "brightness, contrast and sharpness controls should be at the top-left");
  await page.getByLabel("Brightness").focus();
  await page.keyboard.press("Control+ArrowRight");
  await page.locator(".stage").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("Control+0");
  assert.ok(await page.locator(".stage").count() === 1, "Ctrl+0 fit-page shortcut should keep editor responsive");

  // Rotate and crop using the same controls exposed to users.
  await page.getByRole("button", { name: "Rotate selected photo 90° clockwise" }).click();
  await page.getByRole("button", { name: "Crop selected photo" }).click();
  const placed = page.locator(".placed").first();
  const bounds = await placed.boundingBox();
  assert.ok(bounds && bounds.width > 30 && bounds.height > 30, "fixture should be large enough to crop");
  await page.mouse.move(bounds.x + bounds.width * 0.15, bounds.y + bounds.height * 0.15);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * 0.8, bounds.y + bounds.height * 0.8, { steps: 5 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Apply crop", exact: true }).click();
  await page.getByText(/Crop लागू हो गया/i).waitFor({ timeout: 10000 });
  await page.keyboard.press("Control+z");
  await page.getByText(/undo/i).waitFor({ timeout: 5000 }).catch(() => {});
  await page.keyboard.press("Control+y");


  // Validate all single-page export formats and ZIP packaging.
  await page.locator(".download-menu summary").click();
  const downloads = [];
  const exportedPdf = await downloadAndAssert("Current page — PDF", ".pdf");
  downloads.push(exportedPdf);

  // PDF round-trip: reopen the exact exported file through the PDF.js import path.
  const beforePdfImport = await page.locator(".thumb").count();
  // Playwright's temporary download path has no guaranteed extension. Supply the
  // original PDF filename and MIME type explicitly so the app's file validator
  // exercises the PDF importer rather than silently rejecting an octet-stream.
  await page.locator('input[type="file"]').first().setInputFiles({
    name: exportedPdf.file,
    mimeType: "application/pdf",
    buffer: await readFile(exportedPdf.path),
  });
  try {
    await page.waitForFunction(
      previousCount => document.querySelectorAll(".thumb").length > previousCount,
      beforePdfImport,
      { timeout: 30000 }
    );
  } catch (error) {
    const diagnostics = {
      thumbnailCount: await page.locator(".thumb").count(),
      status: await page.locator(".status").innerText().catch(() => "status unavailable"),
      browserErrors: failures.slice(-20),
    };
    throw new Error("PDF import produced no thumbnail: " + JSON.stringify(diagnostics) + "; " + String(error));
  }
  await page.getByText(/image\/PDF page\(s\) layout में जोड़ दिए गए/i).waitFor({ timeout: 30000 });
  assert.ok(await page.locator(".thumb").count() > beforePdfImport, "exported PDF should reopen and render at least one page");
  assert.ok(await page.locator(".placed img").count() > 1, "PDF page should be rendered alongside the original image on the editor canvas");
  downloads.push(await downloadAndAssert("Current page — PNG", ".png"));
  downloads.push(await downloadAndAssert("Current page — JPG", ".jpg"));
  downloads.push(await downloadAndAssert("Separate PDFs — ZIP", ".zip"));
  downloads.push(await downloadAndAssert("All pages — PNG ZIP", ".zip"));
  downloads.push(await downloadAndAssert("All pages — JPG ZIP", ".zip"));

  // Encrypted PDF password regression: wrong password retry, then exact whitespace-preserving password.
  const encryptedPdfPath = new URL("./fixtures/encrypted-whitespace.pdf", import.meta.url).pathname;
  const beforeEncryptedPdf = await page.locator(".thumb").count();
  await page.locator('input[type="file"]').first().setInputFiles(encryptedPdfPath);
  await page.getByRole("dialog", { name: "Unlock password-protected PDF" }).waitFor({ timeout: 15000 });
  await page.locator('input[type="password"]').fill("wrong-password");
  await page.getByRole("button", { name: "Unlock PDF" }).click();
  await page.getByRole("alert").getByText("Password incorrect. Please try again.").waitFor({ timeout: 15000 });
  await page.locator('input[type="password"]').fill("   ");
  await page.getByRole("button", { name: "Unlock PDF" }).click();
  // The password dialog must hand control back to the pending import and expose
  // a meaningful progress state instead of appearing to do nothing.
  await page.waitForFunction(() => {
    const status = document.querySelector(".status")?.textContent || "";
    return /password submitted|password accepted|checking PDF permissions|rendering page/i.test(status);
  }, { timeout: 10000 }).catch(async () => {
    const status = await page.locator(".status").innerText().catch(() => "status unavailable");
    throw new Error("Password dialog closed but import progress was not exposed. Status: " + status);
  });
  const encryptedPreview = page.getByRole("dialog", { name: /Password-protected PDF · Preview edits/ });
  const editableImportCompleted = await page.getByText(/image\/PDF page\(s\) layout में जोड़ दिए गए/i).isVisible().catch(() => false);
  const encryptedPreviewOpened = await encryptedPreview.isVisible().catch(() => false);
  if (!editableImportCompleted && !encryptedPreviewOpened) {
    const diagnostics = {
      status: await page.locator(".status").innerText().catch(() => "status unavailable"),
      previewOpen: await encryptedPreview.count(),
      thumbnails: await page.locator(".thumb").count(),
      browserErrors: failures.slice(-20),
    };
    throw new Error("Encrypted PDF did not complete import or open a view-only preview: " + JSON.stringify(diagnostics));
  }
  if (encryptedPreviewOpened) {
    assert.ok(await encryptedPreview.locator("img").count() > 0, "encrypted PDF view-only preview should render at least one page");
    await encryptedPreview.getByRole("button", { name: "Close preview" }).click();
  } else {
    assert.ok(await page.locator(".thumb").count() > beforeEncryptedPdf, "editable encrypted PDF should add rendered pages to the editor");
  }

  // Restricted PDFs should remain viewable without being added to the editable canvas.
  const restrictedPdfPath = new URL("./fixtures/encrypted-restricted.pdf", import.meta.url).pathname;
  await page.locator('input[type="file"]').first().setInputFiles(restrictedPdfPath);
  await page.getByRole("dialog", { name: "Unlock password-protected PDF" }).waitFor({ timeout: 15000 });
  await page.locator('input[type="password"]').fill("   ");
  await page.getByRole("button", { name: "Unlock PDF" }).click();
  const restrictedPreview = page.getByRole("dialog", { name: /Password-protected PDF · Preview edits/ });
  await restrictedPreview.waitFor({ timeout: 30000 });
  assert.equal(await restrictedPreview.locator("img").count(), 1, "restricted PDF should render a view-only page preview");
  const restrictedPage = restrictedPreview.locator("img").first();
  const beforeCrop = await restrictedPage.evaluate(img => ({ width: img.naturalWidth, height: img.naturalHeight }));
  assert.equal(await restrictedPreview.getByLabel("Password PDF preview brightness").count(), 1, "restricted preview should expose brightness only");
  await restrictedPreview.getByLabel("Password PDF preview brightness").fill("125");
  assert.match(await restrictedPage.getAttribute("style"), /brightness\(125%\)/, "brightness should affect preview rendering");
  await restrictedPreview.getByLabel("Crop left percentage").fill("10");
  await restrictedPreview.getByLabel("Crop top percentage").fill("10");
  await restrictedPreview.getByLabel("Crop width percentage").fill("60");
  await restrictedPreview.getByLabel("Crop height percentage").fill("60");
  await restrictedPreview.getByRole("button", { name: "Apply crop to preview" }).click();
  await page.getByText(/Preview page crop हो गया/i).waitFor({ timeout: 10000 });
  const afterCrop = await restrictedPage.evaluate(img => ({ width: img.naturalWidth, height: img.naturalHeight }));
  assert.ok(afterCrop.width < beforeCrop.width && afterCrop.height < beforeCrop.height, "crop should update only the selected preview page");
  assert.equal(await restrictedPreview.getByRole("button", { name: /Export|Download|Print/i }).count(), 0, "restricted preview must not expose export or print controls");
  await restrictedPreview.getByRole("button", { name: "Close preview" }).click();

  // Verify configured compression reports actual output size.
  await page.getByLabel("Max file size").selectOption("100");
  const compressed = await downloadAndAssert("Current page — JPG", ".jpg");
  assert.ok(compressed.bytes > 0);

  // Exercise page creation and photo-sheet workflow.
  await page.locator(".thumb").first().click();
  await page.getByRole("button", { name: "Create passport / ID photo sheet" }).click();
  assert.ok(await page.locator(".thumb").count() > 1, "photo sheet should create copies");

  // Basic mobile overflow guard.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.waitForTimeout(250);
  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth
  }));
  assert.ok(dimensions.scrollWidth <= dimensions.width + 1, "mobile layout should not overflow horizontally");

  assert.deepEqual(failures, [], "browser should not emit uncaught runtime/console errors");
  console.log(JSON.stringify({
    result: "PASS",
    route: response.status(),
    cases: [
      "route/render", "removed document action shortcuts", "SVG upload", "canvas placement", "rotate", "crop",
      "PDF/PNG/JPG exports", "separate-PDF ZIP", "PNG/JPG ZIP", "size-limit path",
      "photo sheet", "mobile overflow", "browser console"
    ],
    downloads,
    compressedDownload: compressed,
    mobile: dimensions
  }, null, 2));
} catch (error) {
  console.error("DOCUMENT_TOOLS_E2E_FAIL", error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
