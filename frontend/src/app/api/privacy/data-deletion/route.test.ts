import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { POST } from "./route";

const originalFetch = globalThis.fetch;
const originalUrl = process.env.SUPABASE_URL;
const originalKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const originalOrigins = process.env.PRIVACY_ALLOWED_ORIGINS;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = originalUrl;
  if (originalKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY; else process.env.SUPABASE_SERVICE_ROLE_KEY = originalKey;
  if (originalOrigins === undefined) delete process.env.PRIVACY_ALLOWED_ORIGINS; else process.env.PRIVACY_ALLOWED_ORIGINS = originalOrigins;
});

function request(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest("https://cscskb.online/api/privacy/data-deletion", {
    method: "POST",
    headers: {
      origin: "https://cscskb.online",
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

const validBody = {
  requestType: "personal_data_deletion",
  email: "person@example.com",
  consent: true,
};

describe("privacy request POST API", () => {
  it("rejects missing Origin", async () => {
    const req = new NextRequest("https://cscskb.online/api/privacy/data-deletion", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(validBody),
    });
    const response = await POST(req);
    assert.equal(response.status, 403);
  });

  it("rejects untrusted origins, including arbitrary Vercel preview domains", async () => {
    const response = await POST(request(validBody, { origin: "https://attacker.vercel.app" }));
    assert.equal(response.status, 403);
  });

  it("rejects non-JSON content types", async () => {
    const response = await POST(new NextRequest("https://cscskb.online/api/privacy/data-deletion", {
      method: "POST", headers: { origin: "https://cscskb.online", "content-type": "text/plain" }, body: "{}",
    }));
    assert.equal(response.status, 415);
  });

  it("rejects invalid request type and missing consent without calling storage", async () => {
    let calls = 0;
    globalThis.fetch = async () => { calls++; return new Response("[]", { status: 201 }); };
    assert.equal((await POST(request({ ...validBody, requestType: "unknown" }))).status, 400);
    assert.equal((await POST(request({ ...validBody, consent: false }))).status, 400);
    assert.equal(calls, 0);
  });

  it("returns 503 when storage credentials are missing", async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const response = await POST(request(validBody));
    assert.equal(response.status, 503);
  });

  it("stores a valid request and returns only the request reference", async () => {
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
    let savedBody: Record<string, unknown> | undefined;
    globalThis.fetch = async (_input, init) => {
      savedBody = JSON.parse(String(init?.body));
      return Response.json([{ id: "synthetic-request-id" }], { status: 201 });
    };
    const response = await POST(request(validBody));
    const data = await response.json();
    assert.equal(response.status, 201);
    assert.equal(data.requestId, "synthetic-request-id");
    assert.equal(savedBody?.status, "RECEIVED");
    assert.equal(savedBody?.email, "person@example.com");
    assert.equal(data.email, undefined);
  });

  it("does not expose provider failures or submitted details", async () => {
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
    globalThis.fetch = async () => new Response("sensitive provider body", { status: 500 });
    const response = await POST(request(validBody));
    const data = await response.json();
    assert.equal(response.status, 502);
    assert.equal(JSON.stringify(data).includes("sensitive provider body"), false);
  });
});
