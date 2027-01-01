import { chromium } from "playwright";
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const failures = [];
try {
  const response = await page.goto(base + "/jobs", { waitUntil: "domcontentloaded", timeout: 30000 });
  if (!response?.ok()) throw new Error("Jobs dashboard returned HTTP " + response?.status());
  await page.getByRole("heading", { name: "Exam Register" }).waitFor();
  for (const label of ["Vacancies per page", "State and UT filter", "Recruitment year filter", "Qualification filter", "Age range filter", "Recruitment date status filter"]) {
    if (await page.getByLabel(label).count() !== 1) failures.push("Missing filter: " + label);
  }
  const size = page.getByLabel("Vacancies per page");
  await size.selectOption("10");
  if (await size.inputValue() !== "10") failures.push("Page-size selector did not apply 10");
  await size.selectOption("50");
  if (await size.inputValue() !== "50") failures.push("Page-size selector did not return to 50");
  const rows = await page.locator(".table tbody tr").count();
  const empty = await page.getByText("इस category में कोई entry नहीं मिली।").count();
  if (rows === 0) failures.push("Table has no row or empty-state message");
  if (rows > 0 && empty === 0) {
    const badLinks = await page.locator(".table a.link").evaluateAll(links => links.filter(a => !a.href.startsWith("https://")).length);
    if (badLinks) failures.push("Found non-HTTPS action links");
  }
  if (failures.length) throw new Error(failures.join("; "));
  console.log("Recruitment dashboard smoke tests passed: page loads, filter controls exist, page size 10/50 works, and action links are HTTPS.");
} finally {
  await browser.close();
}
