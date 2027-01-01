import { chromium } from "playwright";
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const failures = [];
const records = Array.from({ length: 12 }, (_, i) => ({
  id: "qa-" + i,
  exam: i < 6 ? "SSC QA " + i : "Railway QA " + i,
  cat: i < 6 ? "SSC" : "Railway",
  state: i % 2 ? "Uttar Pradesh" : "Delhi",
  age: i % 2 ? "18-25" : "31-35",
  fee: i < 6 ? "₹100" : "₹200",
  qual: i % 2 ? "Graduate" : "12th Pass",
  url: "https://ssc.gov.in/notice/" + i,
  sourceUrl: "https://ssc.gov.in/notice/" + i,
  sourceStatus: "verified",
  verificationStatus: "verified",
  publishedAt: "2026-01-" + String((i % 9) + 1).padStart(2, "0"),
  fields: { start: "2026-01-01", last: "2026-02-01" },
  dateStatuses: { start: "verified", last: "verified" }
}));
try {
  await page.route("**/api/recruitment/verified-dates", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ status: "supervisor_persistence_direct", count: records.length, records })
  }));
  const response = await page.goto(base + "/jobs", { waitUntil: "domcontentloaded", timeout: 30000 });
  if (!response?.ok()) throw new Error("Jobs dashboard returned HTTP " + response?.status());
  await page.getByRole("heading", { name: "Exam Register" }).waitFor();
  for (const label of ["Search exams", "Category filter", "State and UT filter", "Recruitment year filter", "Qualification filter", "Age range filter", "Category-wise fee filter", "Recruitment date status filter", "Sort filter"]) {
    if (await page.getByLabel(label).count() !== 1) failures.push("Missing filter: " + label);
    if (await page.locator(".table .filter-row").getByLabel(label).count() !== 1) failures.push("Filter is not inside table header: " + label);
  }
  if (await page.locator(".table-toolbar").getByLabel("Category filter").count()) failures.push("Category filter remains outside table header");
  const size = page.getByLabel("Vacancies per page");
  await size.selectOption("10");
  if (await page.locator(".table tbody tr").count() !== 10) failures.push("Page-size 10 did not show 10 records");
  await size.selectOption("50");
  if (await page.locator(".table tbody tr").count() !== 12) failures.push("Page-size 50 did not show all 12 fixture records");
  await page.getByLabel("Category-wise fee filter").selectOption({ label: "₹100" });
  if (await page.locator(".table tbody tr").count() !== 6) failures.push("Fee filter did not reduce records to six");
  await page.getByLabel("Category-wise fee filter").selectOption({ label: "All Fees" });
  await page.getByLabel("Age range filter").selectOption({ label: "18–30" });
  if (await page.locator(".table tbody tr").count() !== 6) failures.push("Age filter did not reduce records to six");
  await page.getByLabel("Age range filter").selectOption({ label: "All Ages" });
  await page.getByLabel("Search exams").fill("Railway QA");
  if (await page.locator(".table tbody tr").count() !== 6) failures.push("Search filter did not reduce records to six");
  await page.getByLabel("Search exams").fill("");
  const badLinks = await page.locator(".table a.link").evaluateAll(links => links.filter(a => !a.href.startsWith("https://")).length);
  if (badLinks) failures.push("Found non-HTTPS action links");
  if (failures.length) throw new Error(failures.join("; "));
  console.log("Recruitment dashboard E2E passed: table-header filters, fee/age/search filtering, page sizes 10/50, and HTTPS source links.");
} finally {
  await browser.close();
}
