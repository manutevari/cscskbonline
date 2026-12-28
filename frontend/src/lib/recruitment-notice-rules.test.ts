import test from "node:test";
import assert from "node:assert/strict";
import { extractTableDates, isNonNotice } from "./recruitment-notice-rules";

test("skips homepages, listings and petitions", () => {
  assert.ok(isNonNotice("https://uppsc.up.nic.in/", "Home | UPPSC, Prayagraj"));
  assert.ok(isNonNotice("https://ssc.gov.in/home/notice-board", "Notice Boards | Staff Selection Commission"));
  assert.ok(isNonNotice("https://api.sci.gov.in/x.pdf", "WRIT PETITION (C) NO. 432 OF 2023"));
});
test("keeps real notices, even with a URL as title", () => {
  assert.equal(isNonNotice("https://sbi.co.in/documents/a/Adv.pdf", "https://sbi.co.in/documents/a/Adv.pdf"), false);
  assert.equal(isNonNotice("https://licindia.in/web/guest/aao-2025", "AAO Generalist notification 2025-Final"), false);
});
test("reads table and long-label dates", () => {
  assert.equal(extractTableDates("|Last date for Online Registration & Online Payment of Application Fee/Intimation Charges|08.09.2025|").lastDate, "08.09.2025");
  assert.equal(extractTableDates("Last date and time for receipt of online applications 28.03.2024 (2300 hours)").lastDate, "28.03.2024");
  assert.deepEqual(extractTableDates("| Online registration including edit of application | 10/08/2026 to 31/08/2026 |"), { formStartDate: "10/08/2026", lastDate: "31/08/2026" });
});
test("ignores unrelated dates", () => {
  assert.equal(extractTableDates("within one year from the last date of receipt of application) otherwise. Dated 01.02.2025").lastDate, null);
  assert.equal(extractTableDates("Last date for printing your application | 15/09/2026").lastDate, null);
});
