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
import { schedule } from "./app/study.ts";
test("Plan süreyi, düzeyi ve yanlışları kullanır", () => {
  const notes = "Konu başlığı ".repeat(500);
  const plan = schedule(notes, 15, "Başlangıç", 3, ["BFS"]);
  assert.equal(plan.length, 3);
  assert.match(plan[0].task, /9 dk.*temel.*6 dk.*BFS/);
  assert.equal(plan.map((x) => x.text).join(" "), notes.trim());
  assert.equal(schedule(notes, 60, "İleri", 8, []).length, 2);
});
test("Kod olmadan Gemini etkileşimi", async (t) => {
  const original = process.env;
  process.env = {
    ...original,
    GEMINI_API_KEY: "test-key",
    GEMINI_MODEL: "gemini-4-hydrogen",
  };
  t.after(() => {
    process.env = original;
  });
  const request = () =>
    POST(
      new Request("https://example.org/api/ai", {
        method: "POST",
        headers: { "x-finals": "study" },
        body: "soru",
      }),
    );
  const mock = t.mock.method(globalThis, "fetch", async (url, opts) => {
    return Response.json({
      id: "test",
      status: "completed",
      steps: [
        { type: "model_output", content: [{ type: "text", text: "cevap" }] },
      ],
    });
  });
  const r = await request();
  assert.equal(await r.text(), "cevap");
  const [url, opts] = mock.mock.calls[0].arguments;
  assert.match(url.url, /interactions/);
  const payload = await url.json();
  assert.equal(payload.input, "soru");
  assert.equal(payload.store, false);
  delete process.env.GEMINI_API_KEY;
  assert.equal((await request()).status, 503);
});
