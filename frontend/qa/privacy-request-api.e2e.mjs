import assert from "node:assert/strict";

const baseUrl = process.env.BASE_URL || "http://127.0.0.1:3000";
const endpoint = new URL("/api/privacy/data-deletion", baseUrl);
const trusted = "https://cscskb.online";
const valid = { requestType: "personal_data_deletion", email: "synthetic@example.com", consent: true };

async function post(body, headers = {}) {
  return fetch(endpoint, {
    method: "POST",
    headers: { origin: trusted, "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const cases = [
  ["missing origin", () => post(valid, { origin: "" }), 403],
  ["untrusted origin", () => post(valid, { origin: "https://attacker.vercel.app" }), 403],
  ["non-JSON content type", () => post("{}", { "content-type": "text/plain" }), 415],
  ["invalid request type", () => post({ ...valid, requestType: "unknown" }), 400],
  ["missing consent", () => post({ ...valid, consent: false }), 400],
  ["missing contact", () => post({ requestType: "personal_data_deletion", consent: true }), 400],
  ["invalid email", () => post({ ...valid, email: "not-an-email" }), 400],
  ["oversized payload", () => post("x".repeat(17000)), 400],
  ["unconfigured storage", () => post(valid), 503],
];

for (const [name, run, expected] of cases) {
  const response = await run();
  assert.equal(response.status, expected, name + ": expected HTTP " + expected + ", received " + response.status);
  console.log("PASS " + name);
}
