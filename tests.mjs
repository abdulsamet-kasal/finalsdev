import { test } from "node:test";
import assert from "node:assert/strict";
import { required } from "./app/study.ts";
for (const [input, result] of [
  [[60, 40, 0, 0, 50, 0], "44"],
  [[90, 40, 0, 0, 50, 50], "50"],
  [[0, 50, 0, 0, 90, 0], "Hedefe ulaşılamıyor"],
  [[50, 30, 80, 20, 60, 0], "58"],
])
  test(input.join(), () => assert.equal(required(input), result));

import { POST } from "./app/api/ai/route.ts";
test("Gemini sunucu erişimi ve kota kontrolü", async (t) => {
  const original = process.env;
  process.env = {
    ...original,
    GEMINI_API_KEY: "test-key",
    FINALS_TOKEN: "test-code",
    GEMINI_MODEL: "test-model",
  };
  t.after(() => {
    process.env = original;
  });
  const request = (code) =>
    POST(
      new Request("https://example.org/api/ai", {
        method: "POST",
        headers: { Authorization: "Bearer " + code },
        body: "soru",
      }),
    );
  const upstream = t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(
      url,
      "https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent",
    );
    assert.equal(opts.headers["x-goog-api-key"], "test-key");
    assert.equal(JSON.parse(opts.body).contents[0].parts[0].text, "soru");
    return Response.json({
      candidates: [{ content: { parts: [{ text: "cevap" }] } }],
    });
  });
  assert.equal((await request("wrong")).status, 401);
  assert.equal(upstream.mock.callCount(), 0);
  assert.equal(await (await request("test-code")).text(), "cevap");
  upstream.mock.mockImplementation(
    async () => new Response(null, { status: 429 }),
  );
  assert.equal((await request("test-code")).status, 429);
  delete process.env.GEMINI_API_KEY;
  assert.equal((await request("test-code")).status, 503);
});
