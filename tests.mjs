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

import { generate as POST } from "./app/gemini.ts";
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
  };
  delete process.env.GOOGLE_API_KEY;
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
      candidates: [{ content: { parts: [{ text: "cevap" }] } }],
    });
  });
  const r = await request();
  assert.equal(await r.text(), "cevap");
  const [url, opts] = mock.mock.calls[0].arguments;
  assert.match(url.url, /gemini-3.1-flash-lite:generateContent/);
  const payload = await url.json();
  assert.equal(payload.contents[0].parts[0].text, "soru");
  delete process.env.GEMINI_API_KEY;
  assert.equal((await request()).status, 503);
});

test("Gemini ayarlarını düzeltir ve 400 sebeplerini sırları göstermeden ayırır", async (t) => {
  const original = process.env;
  process.env = {
    ...original,
    GEMINI_API_KEY: 'GEMINI_API_KEY="test-secret"',
    GEMINI_MODEL: '"Gemini 3.1 Flash Lite"',
  };
  t.after(() => {
    process.env = original;
  });
  let detail = "";
  t.mock.method(globalThis, "fetch", async (req) => {
    assert.equal(req.headers.get("x-goog-api-key"), "test-secret");
    assert.match(req.url, /gemini-3.1-flash-lite:generateContent/);
    return Response.json(
      {
        error: {
          code: 400,
          status: "INVALID_ARGUMENT",
          message: detail + " test-secret",
        },
      },
      { status: 400 },
    );
  });
  for (const [reason, expected] of [
    ["API key not valid", "geçersiz"],
    ["User location is not supported", "bölgesinde"],
    ["Invalid JSON payload", "biçimini"],
    ["model not supported", "modele"],
  ]) {
    detail = reason;
    const r = await POST(
      new Request("https://example.org/api/ai", {
        method: "POST",
        headers: { "x-finals": "study", "x-real-ip": "test" },
        body: "merhaba ip nedir?",
      }),
    );
    const text = await r.text();
    assert.ok(text.includes(expected), text);
    assert.ok(!text.includes("test-secret"));
  }
});

test("Düşünce metni gizlenir, kota hatasında tek istek", async (t) => {
  const original = process.env;
  process.env = {
    ...original,
    GEMINI_API_KEY: "test-secret",
    GEMINI_MODEL: "gemini-3.1-flash-lite",
  };
  t.after(() => {
    process.env = original;
  });
  let status = 400;
  const mock = t.mock.method(globalThis, "fetch", async (req) => {
    if (status === 429)
      return Response.json(
        {
          error: {
            code: status,
            message: "Request rejected",
            status: "INVALID_ARGUMENT",
          },
        },
        { status },
      );
    assert.equal(
      req.url,
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
    );
    assert.equal(req.headers.get("x-goog-api-key"), "test-secret");
    assert.match((await req.json()).contents[0].parts[0].text, /ip nedir/);
    return Response.json({
      candidates: [
        {
          content: {
            parts: [
              { thought: true, text: "private" },
              { text: "İnternet Protokolü" },
            ],
          },
        },
      ],
    });
  });
  const call = () =>
    POST(
      new Request("https://example.org/api/ai", {
        method: "POST",
        headers: { "x-finals": "study", "x-real-ip": "retry" },
        body: '{"istek":"ip nedir?"}',
      }),
    );
  assert.equal(await (await call()).text(), "İnternet Protokolü");
  assert.equal(mock.mock.callCount(), 1);
  status = 429;
  assert.equal((await call()).status, 429);
  assert.equal(mock.mock.callCount(), 2);
});

import { readExams, courseKey } from "./app/study.ts";
test("Takvim geçersiz tarihleri reddeder ve ders adlarını eşler", () => {
  assert.equal(courseKey("FİZİK - 1"), courseKey("Fizik 1"));
  assert.deepEqual(
    readExams(
      JSON.stringify([
        { name: "Mat", exam: "2026-02-29" },
        { name: "Fizik", exam: "2027-01-05", time: "25:11", room: "A" },
      ]),
    ),
    [{ name: "Fizik", exam: "2027-01-05", time: "", room: "A" }],
  );
});
test("OCR sadece JPEG alır ve program için JSON ister", async (t) => {
  const original = process.env;
  process.env = { ...original, GEMINI_API_KEY: "mock" };
  t.after(() => {
    process.env = original;
  });
  const mock = t.mock.method(globalThis, "fetch", async (req) => {
    const data = await req.json();
    assert.equal(data.contents[0].parts[1].inlineData.mimeType, "image/jpeg");
    assert.equal(data.generationConfig.responseMimeType, "application/json");
    return Response.json({
      candidates: [{ content: { parts: [{ text: "[]" }] } }],
    });
  });
  const call = (image) =>
    POST(
      new Request("https://example.org/api/ai", {
        method: "POST",
        headers: { "x-finals": "study", "x-document": "exam" },
        body: JSON.stringify({ image }),
      }),
    );
  assert.equal((await call("xx")).status, 400);
  assert.equal(await (await call("/9j/")).text(), "[]");
  assert.equal(mock.mock.callCount(), 1);
});

import { blank, fromDevice, workspace } from "./app/workspace.ts";
test("Yeni hesapların dersleri ve mesajları birbirinden ayrıdır", () => {
  const a = blank("Ada"),
    b = blank("Ece");
  a.conversation.push("Merhaba");
  assert.deepEqual(b.conversation, []);
  assert.deepEqual(b.courses, []);
  assert.equal(workspace.safeParse({ ...b, selected: 1 }).success, false);
  assert.equal(
    workspace.safeParse({ ...b, courses: [{ name: "Eksik" }] }).success,
    false,
  );
  assert.equal("user_id" in workspace.parse({ ...b, user_id: "other" }), false);
});
test("Eski tarayıcı verisinden notlar ve sohbet aktarılır", () => {
  const old = {
    ...blank("Ada"),
    conversation: undefined,
    courses: [
      {
        name: "Fizik",
        notes: "Kuvvet",
        exam: "",
        topics: [],
        cards: [],
        chat: ["Soru", "Cevap"],
      },
    ],
  };
  const value = fromDevice(JSON.stringify(old));
  assert.deepEqual(value.conversation, ["Soru", "Cevap"]);
  assert.equal(value.courses[0].notes, "Kuvvet");
  assert.equal(value.courses[0].daily, 30);
});

import { materials } from "./app/workspace.ts";
test("AI testi dört farklı şık ve şıklarla birebir eşleşen cevap ister", () => {
  const set = {
    subject: "Fizik",
    summary: "Kuvvet",
    topics: ["Hareket"],
    cards: [{ q: "Birim?", a: "Newton" }],
    questions: [{ q: "Kuvvet birimi?", a: "N", options: ["J", "N", "W", "V"] }],
  };
  assert.ok(materials.safeParse(set).success);
  set.questions[0].a = "X";
  assert.equal(materials.safeParse(set).success, false);
  set.questions[0].a = "N";
  set.questions[0].options[0] = "N";
  assert.equal(materials.safeParse(set).success, false);
});
test("Eski kayıtlarda sohbet arşivi zorunlu değil, yeni kayıtlarda korunur", () => {
  const user = blank("Ada");
  assert.ok(workspace.safeParse(user).success);
  user.archive = [
    { title: "Biyoloji", subject: "Biyoloji", messages: ["Soru", "Yanıt"] },
  ];
  assert.deepEqual(workspace.parse(user).archive, user.archive);
});
