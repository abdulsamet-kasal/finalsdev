"use client";
import { useEffect, useState } from "react";
import {
  LayoutGrid,
  BookOpen,
  Layers,
  ClipboardList,
  CalendarDays,
  Calculator,
  Sparkles,
  ChartColumn,
  Moon,
  Sun,
  ArrowRight,
  Play,
  RotateCcw,
  Pause,
  GraduationCap,
  Timer,
  Plus,
  CheckCircle2,
  Circle,
  Settings,
  ChevronRight,
} from "lucide-react";
import { required, extract } from "./study";
const labels = [
  "Genel bakış",
  "Derslerim",
  "Test merkezi",
  "Tekrar kartları",
  "Takvim",
  "Not hesapla",
  "AI asistan",
  "İstatistikler",
  "Ayarlar",
];
const icons = [
  LayoutGrid,
  BookOpen,
  ClipboardList,
  Layers,
  CalendarDays,
  Calculator,
  Sparkles,
  ChartColumn,
  Settings,
];
const day = 86400000;
function date(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
function course(
  name: string,
  exam = "",
  topics: string[] = [],
  pairs: string[][] = [],
) {
  return {
    name,
    exam,
    notes: "",
    topics: topics.map((title) => ({ title, done: false })),
    cards: pairs.map(([q, a]) => ({
      q,
      a,
      due: 0,
      gap: 0,
      wrong: false,
      star: false,
    })),
    chat: [] as string[],
  };
}
const initial = {
  name: "Abdulsamet",
  dark: false,
  minutes: 25,
  selected: 0,
  history: [] as { date: string; name: string; right: number; total: number }[],
  focus: [] as string[],
  courses: [
    course(
      "Veri Yapıları",
      "",
      [
        "Bağlı listeleri tekrar et",
        "Ağaçlarda gezinme soruları çöz",
        "Sıralama algoritmalarını karşılaştır",
      ],
      [
        ["Son giren ilk çıkar ilkesini kullanan yapı", "Yığın"],
        ["İlk giren ilk çıkar ilkesini kullanan yapı", "Kuyruk"],
        ["İkili aramada zaman karmaşıklığı (en kötü durum)", "O(log n)"],
        ["Genişlik öncelikli aramanın kısaltması", "BFS"],
        ["Derinlik öncelikli aramanın kısaltması", "DFS"],
      ],
    ),
    course(
      "Olasılık",
      "",
      ["Koşullu olasılık notlarını oku"],
      [
        ["Adil zarla çift sayı gelme olasılığı", "1/2"],
        ["İmkânsız olayın olasılığı", "0"],
        ["Kesin olayın olasılığı", "1"],
      ],
    ),
  ],
};
type Card = (typeof initial.courses)[number]["cards"][number];
function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
function clock(t: number) {
  return [Math.floor(t / 60), t % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
export default function Home() {
  const [s, set] = useState(initial),
    [ready, load] = useState(false),
    [page, go] = useState(0),
    [seconds, tick] = useState(1500),
    [end, run] = useState(0),
    [now, time] = useState(0),
    [grades, grade] = useState([60, 40, 0, 0, 50, 0]),
    [flip, turn] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const [quiz, start] = useState<{
    cards: Card[];
    choices: string[][];
    answers: string[];
    until: number;
    index: number;
    flags: boolean[];
  } | null>(null);
  const [report, result] = useState<string[]>([]);
  useEffect(() => {
    const d = JSON.parse(localStorage.getItem("finals") || "null") || initial;
    set(d);
    tick(d.minutes * 60);
    load(true);
    time(Date.now());
    const id = setInterval(() => time(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem("finals", JSON.stringify(s));
      } catch {
        warn("Depolama dolu. Son değişiklikler kaydedilemedi.");
      }
  }, [s, ready]);
  const c = s.courses[s.selected];
  function save() {
    set({ ...s });
  }
  function navigate(p: number, i = s.selected) {
    if (quiz && p !== 2) return;
    s.selected = i;
    save();
    go(p);
    turn(false);
    result([]);
  }
  function finish() {
    if (!quiz) return;
    const lines = quiz.cards.map((a, i) => {
      a.wrong =
        quiz.answers[i]?.trim().toLocaleLowerCase("tr") !==
        a.a.toLocaleLowerCase("tr");
      return (
        (a.wrong ? "✗ " : "✓ ") +
        a.q +
        " → " +
        a.a +
        " · Cevabın: " +
        (quiz.answers[i] || "Boş")
      );
    });
    s.history.unshift({
      name: c.name,
      date: date(),
      right: quiz.cards.filter((a) => !a.wrong).length,
      total: lines.length,
    });
    save();
    result(lines);
    start(null);
  }
  useEffect(() => {
    if (end) {
      const left = Math.max(0, Math.ceil((end - now) / 1000));
      tick(left);
      if (!left) {
        run(0);
        s.focus.push(date());
        tick(s.minutes * 60);
        save();
      }
    }
    if (quiz && now >= quiz.until) finish();
  }, [now]);
  if (!ready) return null;
  const exams = s.courses
    .filter((x) => x.exam >= date())
    .sort((a, b) => a.exam.localeCompare(b.exam));
  const tasks = s.courses.flatMap((x, i) => x.topics.map((t) => ({ t, i, x })));
  const due = c.cards.filter((a) => a.due <= now).sort((a, b) => a.due - b.due);
  const card = due[0];
  const next = tasks.find((a) => !a.t.done);
  const chooser = (
    <select
      aria-label="Ders"
      value={s.selected}
      disabled={!!quiz || busy}
      onChange={(e) => navigate(page, +e.target.value)}
    >
      {s.courses.map((x, i) => (
        <option value={i} key={i}>
          {x.name}
        </option>
      ))}
    </select>
  );
  function add(label: string, fn: (text: string) => void) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const text = e.currentTarget.entry.value.trim();
          if (text) {
            fn(text);
            save();
            e.currentTarget.reset();
          }
        }}
      >
        <input required name="entry" placeholder={label} />
        <button className="primary">
          <Plus />
          {label}
        </button>
      </form>
    );
  }
  const list = (all: boolean) =>
    (all ? tasks : tasks.filter((a) => a.x === c)).map(({ t, x }, j) => (
      <button
        key={j}
        className="row"
        onClick={() => {
          t.done = !t.done;
          save();
        }}
      >
        {t.done ? <CheckCircle2 /> : <Circle />}
        <span style={{ textDecoration: t.done ? "line-through" : "" }}>
          {t.title}
        </span>
        <small>{x.name}</small>
      </button>
    ));
  const stats = [
    ["Çözülen soru", s.history.reduce((a, b) => a + b.total, 0)],
    ["Doğru cevap", s.history.reduce((a, b) => a + b.right, 0)],
    ["Odak seansı", s.focus.length],
  ];
  return (
    <div className={s.dark ? "shell dark" : "shell"}>
      <aside>
        <strong>
          <GraduationCap />
          finals<span>dev</span>
        </strong>
        <nav>
          {icons.map((Icon, i) => (
            <button
              key={i}
              className={page === i ? "active" : ""}
              disabled={!!quiz && i !== 2}
              onClick={() => navigate(i)}
            >
              <Icon />
              {labels[i]}
            </button>
          ))}
        </nav>
        <small>Bu cihazda saklanıyor</small>
      </aside>
      <main>
        <header>
          <b>{labels[page]}</b>
          <small>
            {new Date(now).toLocaleDateString("tr", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </small>
          <button
            aria-label="Tema"
            onClick={() => {
              s.dark = !s.dark;
              save();
            }}
          >
            {s.dark ? <Sun /> : <Moon />}
          </button>
          <b className="avatar">{s.name[0]}</b>
        </header>
        {error && <p role="alert">{error}</p>}
        {page === 0 ? (
          <>
            <article>
              <small>FİNAL DÖNEMİ</small>
              <h1>Merhaba, {s.name}!</h1>
              <p>
                {exams.length
                  ? exams[0].name +
                    " finaline " +
                    Math.round(
                      (Date.parse(exams[0].exam) - Date.parse(date())) / day,
                    ) +
                    " gün kaldı."
                  : "İlk final tarihini ekle, geri sayımı başlat."}
              </p>
              <button
                onClick={() =>
                  navigate(
                    exams.length ? 1 : 4,
                    exams.length ? s.courses.indexOf(exams[0]) : s.selected,
                  )
                }
              >
                {exams.length ? "Derse git" : "Takvimi aç"}
                <ArrowRight />
              </button>
            </article>
            <div className="grid">
              <div>
                <section>
                  <div className="line">
                    <h2>Çalışma planı</h2>
                    <button onClick={() => navigate(1)}>
                      <Plus /> Görev ekle
                    </button>
                  </div>
                  <progress
                    max={tasks.length || 1}
                    value={tasks.filter((a) => a.t.done).length}
                  />
                  <p>
                    {tasks.filter((a) => a.t.done).length} / {tasks.length}{" "}
                    görev tamamlandı
                  </p>
                  {list(true)}
                </section>
                <section>
                  <h2>Derslerim</h2>
                  {s.courses.map((x, i) => (
                    <button
                      key={i}
                      className="row"
                      onClick={() => navigate(1, i)}
                    >
                      <BookOpen />
                      {x.name}
                      <small>{x.cards.length} kart</small>
                      <ChevronRight />
                    </button>
                  ))}
                </section>
              </div>
              <div>
                <section className="center">
                  <h2>
                    <Timer /> Odak süresi
                  </h2>
                  <div
                    className="dial"
                    style={{
                      background:
                        "conic-gradient(#ff875d " +
                        (100 * seconds) / (60 * s.minutes) +
                        "%,var(--line) 0)",
                    }}
                  >
                    <b>{clock(seconds)}</b>
                  </div>
                  <div className="line">
                    <button
                      className="primary"
                      onClick={() => run(end ? 0 : Date.now() + seconds * 1000)}
                    >
                      {end ? <Pause /> : <Play />}
                      {end ? "Duraklat" : "Başlat"}
                    </button>
                    <button
                      aria-label="Sıfırla"
                      onClick={() => {
                        run(0);
                        tick(s.minutes * 60);
                      }}
                    >
                      <RotateCcw />
                    </button>
                  </div>
                  <p>
                    Bugün {s.focus.filter((t) => t === date()).length} seans
                    tamamladın
                  </p>
                </section>
                <section>
                  <h2>
                    <Sparkles /> Sıradaki adım
                  </h2>
                  <p>{next?.t.title || "Tekrar kartlarını gözden geçir."}</p>
                  <button onClick={() => navigate(next ? 1 : 3, next?.i)}>
                    Çalışmaya geç <ArrowRight />
                  </button>
                </section>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="line">
              <h1>{labels[page]}</h1>
              {[1, 2, 3, 6].includes(page) && chooser}
            </div>
            {page === 1 && (
              <>
                <section>
                  {add("Ders ekle", (v) => {
                    s.selected = s.courses.push(course(v)) - 1;
                  })}
                </section>
                <section>
                  <h2>{c.name}</h2>
                  {list(false)}
                  {add("Görev ekle", (v) =>
                    c.topics.push({ title: v, done: false }),
                  )}
                </section>
                <section>
                  <h2>Ders notları</h2>
                  <input
                    type="file"
                    disabled={busy}
                    accept=".pdf,.txt,.docx,.pptx"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      wait(true);
                      try {
                        const text = await extract(file);
                        if (!text.trim()) throw Error();
                        c.notes += "\n" + text;
                        set((old) => ({ ...old }));
                      } catch {
                        warn(
                          "Belge okunamadı. Metin içeren en fazla 12 MB dosya seç.",
                        );
                      } finally {
                        wait(false);
                      }
                    }}
                  />
                  <textarea
                    placeholder="Notlarını yaz veya belge seç…"
                    value={c.notes}
                    onChange={(e) => {
                      c.notes = e.target.value;
                      save();
                    }}
                  />
                  <button onClick={() => navigate(6)}>
                    Notlarla sohbet et <Sparkles />
                  </button>
                </section>
              </>
            )}
            {page === 4 && (
              <section>
                <h2>Final tarihleri</h2>
                {s.courses.map((x, i) => (
                  <label key={i}>
                    {x.name}
                    <input
                      type="date"
                      value={x.exam}
                      onChange={(e) => {
                        x.exam = e.target.value;
                        save();
                      }}
                    />
                  </label>
                ))}
                <button onClick={() => navigate(1)}>
                  Ders ekle <Plus />
                </button>
              </section>
            )}
            {page === 5 && (
              <section>
                {[
                  "Vize notu",
                  "Vize ağırlığı (%)",
                  "Proje / ödev notu",
                  "Proje ağırlığı (%)",
                  "Hedef ortalama",
                  "Final barajı",
                ].map((l, i) => (
                  <label key={i}>
                    {l}
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={grades[i]}
                      onChange={(e) =>
                        grade(
                          grades.map((v, j) =>
                            i === j
                              ? Math.min(
                                  100,
                                  Math.max(0, Math.round(+e.target.value)),
                                )
                              : v,
                          ),
                        )
                      }
                    />
                  </label>
                ))}
                <h2>Final veya bütünlemede gereken en düşük not</h2>
                <h1>{required(grades)}</h1>
              </section>
            )}
            {page === 3 && (
              <>
                <section className="center">
                  <h2>{due.length} kart tekrara hazır</h2>
                  {card && (
                    <>
                      <button className="card" onClick={() => turn(!flip)}>
                        {flip ? card.a : card.q}
                      </button>
                      {flip ? (
                        <div className="line">
                          {["Tekrar", "Zor", "Biliyorum"].map((v, i) => (
                            <button
                              key={v}
                              onClick={() => {
                                card.gap = [0, 1, Math.max(3, card.gap * 2)][i];
                                card.due =
                                  Date.now() + (card.gap * day || 60000);
                                save();
                                turn(false);
                              }}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p>Cevabı görmek için karta dokun</p>
                      )}
                    </>
                  )}
                </section>
                <section>
                  <h2>Kart destesi</h2>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = e.currentTarget;
                      const q = f.question.value.trim(),
                        a = f.answer.value.trim();
                      if (q && a) {
                        c.cards.push({
                          q,
                          a,
                          due: 0,
                          gap: 0,
                          wrong: false,
                          star: false,
                        });
                        save();
                        f.reset();
                      }
                    }}
                  >
                    <input required name="question" placeholder="Soru" />
                    <input required name="answer" placeholder="Cevap" />
                    <button className="primary">Kart ekle</button>
                  </form>
                  {c.cards.map((a, i) => (
                    <button
                      key={i}
                      className="row"
                      onClick={() => {
                        a.star = !a.star;
                        save();
                      }}
                    >
                      {a.star ? "★" : "☆"} {a.q}
                    </button>
                  ))}
                </section>
              </>
            )}
            {page === 2 && (
              <section>
                {quiz ? (
                  <>
                    <div className="line">
                      <b>
                        Soru {quiz.index + 1} / {quiz.cards.length}
                      </b>
                      {clock(Math.max(0, Math.ceil((quiz.until - now) / 1000)))}
                    </div>
                    <h2>{quiz.cards[quiz.index].q}</h2>
                    {quiz.choices[quiz.index].length ? (
                      quiz.choices[quiz.index].map((v) => (
                        <button
                          key={v}
                          className={
                            quiz.answers[quiz.index] === v
                              ? "row active"
                              : "row"
                          }
                          onClick={() => {
                            quiz.answers[quiz.index] = v;
                            start({ ...quiz });
                          }}
                        >
                          {v}
                        </button>
                      ))
                    ) : (
                      <input
                        placeholder="Kısa cevap"
                        value={quiz.answers[quiz.index] || ""}
                        onChange={(e) => {
                          quiz.answers[quiz.index] = e.target.value;
                          start({ ...quiz });
                        }}
                      />
                    )}
                    <div className="line">
                      {quiz.cards.map((a, i) => (
                        <button
                          key={i}
                          className={quiz.index === i ? "active" : ""}
                          onClick={() => start({ ...quiz, index: i })}
                        >
                          {i + 1}
                          {quiz.flags[i] ? " ⚑" : quiz.answers[i] ? " ✓" : ""}
                        </button>
                      ))}
                    </div>
                    <div className="line">
                      <button
                        onClick={() => {
                          quiz.flags[quiz.index] = !quiz.flags[quiz.index];
                          start({ ...quiz });
                        }}
                      >
                        İşaretle
                      </button>
                      <button className="primary" onClick={finish}>
                        Sınavı bitir
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    {report.length > 0 && (
                      <>
                        <h2>
                          {s.history[0].right} / {report.length} doğru
                        </h2>
                        {report.map((v, i) => (
                          <p key={i}>{v}</p>
                        ))}
                      </>
                    )}
                    <h2>Final denemesi</h2>
                    <p>
                      Sorular seçili dersin tekrar kartlarından hazırlanır. Kısa
                      cevapta tam eşleşme aranır.
                    </p>
                    <form
                      className="stack"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = e.currentTarget;
                        const cards = shuffle(
                          c.cards.filter(
                            (a) =>
                              f.pool.value === "all" ||
                              (f.pool.value === "wrong" ? a.wrong : a.star),
                          ),
                        ).slice(0, +f.count.value);
                        if (!cards.length) {
                          alert("Bu grupta kart yok.");
                          return;
                        }
                        const choices = cards.map((a) => {
                          const others = shuffle([
                            ...new Set(
                              c.cards.map((b) => b.a).filter((b) => b !== a.a),
                            ),
                          ]).slice(0, 3);
                          return f.kind.value === "short" || !others.length
                            ? []
                            : shuffle([...others, a.a]);
                        });
                        start({
                          cards,
                          choices,
                          answers: [],
                          flags: [],
                          index: 0,
                          until: Date.now() + 60000 * +f.duration.value,
                        });
                      }}
                    >
                      <select name="pool">
                        <option value="all">
                          Tüm kartlar ({c.cards.length})
                        </option>
                        <option value="wrong">Yanlışlarım</option>
                        <option value="star">Favoriler</option>
                      </select>
                      <select name="kind">
                        <option>Çoktan seçmeli</option>
                        <option value="short">Kısa cevap</option>
                      </select>
                      <label>
                        En fazla soru
                        <input
                          name="count"
                          type="number"
                          required
                          min="1"
                          max="100"
                          defaultValue="10"
                        />
                      </label>
                      <label>
                        Dakika
                        <input
                          name="duration"
                          required
                          type="number"
                          min="1"
                          max="180"
                          defaultValue="15"
                        />
                      </label>
                      <button className="primary">Denemeyi başlat</button>
                    </form>
                    <button onClick={() => navigate(3)}>
                      Kartları düzenle
                    </button>
                  </>
                )}
              </section>
            )}
            {page === 6 && (
              <section>
                <h2>{c.name}</h2>
                <p>
                  Gönderdiğinde ilk 12.000 karakterlik ders notun ve sorun
                  Google Gemini hizmetiyle paylaşılır. Hassas bilgi gönderme.
                </p>
                {c.chat.map((v, i) => (
                  <p key={i} style={{ whiteSpace: "pre-wrap" }}>
                    {v}
                  </p>
                ))}
                <form
                  className="stack"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = e.currentTarget;
                    const text = f.mode.value + " • " + f.ask.value;
                    wait(true);
                    try {
                      const res = await fetch("/api/ai", {
                        method: "POST",
                        headers: { Authorization: "Bearer " + f.code.value },
                        body: text + "\nKaynak:\n" + c.notes.slice(0, 12000),
                      });
                      const answer = await res.text();
                      if (!res.ok) {
                        warn(answer);
                        return;
                      }
                      warn("");
                      c.chat.push(text, answer);
                      set((old) => ({ ...old }));
                      f.ask.value = "";
                    } catch {
                      warn("Bağlantı kurulamadı.");
                    } finally {
                      wait(false);
                    }
                  }}
                >
                  <select name="mode">
                    {[
                      "Öğretmen",
                      "Özet",
                      "Sınav hazırla",
                      "Sokratik",
                      "Hızlı tekrar",
                      "Yanlış analizi",
                      "Belge sohbeti",
                    ].map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                  <input
                    type="password"
                    name="code"
                    placeholder="AI erişim kodu"
                    required
                  />
                  <input
                    name="ask"
                    placeholder="Konuyla ilgili bir soru sor…"
                    required
                  />
                  <button disabled={busy} className="primary">
                    {busy ? "Bekle…" : "Gönder"}
                  </button>
                </form>
              </section>
            )}
            {page === 7 && (
              <section>
                {stats.map(([k, v]) => (
                  <label key={k}>
                    {k}
                    <b>{v}</b>
                  </label>
                ))}
                <h2>Denemeler</h2>
                {s.history.length === 0 && (
                  <p>İlk denemenden sonra sonuçlar burada görünecek.</p>
                )}
                {s.history.map((h, i) => (
                  <div key={i}>
                    <label>
                      {h.date} · {h.name}
                      <b>
                        {h.right}/{h.total}
                      </b>
                    </label>
                    <progress value={h.right} max={h.total} />
                  </div>
                ))}
              </section>
            )}
            {page === 8 && (
              <section>
                <label>
                  Adın
                  <input
                    value={s.name}
                    maxLength={32}
                    onChange={(e) => {
                      s.name = e.target.value;
                      save();
                    }}
                  />
                </label>
                <label>
                  Odak süresi
                  <select
                    value={s.minutes}
                    onChange={(e) => {
                      s.minutes = +e.target.value;
                      tick(s.minutes * 60);
                      run(0);
                      save();
                    }}
                  >
                    {[1, 15, 25, 45, 60].map((m) => (
                      <option key={m} value={m}>
                        {m} dk
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  Verilerin yalnızca bu tarayıcıda saklanır. Örnek dersleri ve
                  görevleri silebilirsin.
                </p>
                {s.courses.map((x, i) => (
                  <label key={i}>
                    {x.name}
                    <button
                      disabled={busy || s.courses.length === 1}
                      onClick={() => {
                        if (confirm("Ders, notlar ve kartlar silinsin mi?")) {
                          s.courses.splice(i, 1);
                          s.selected = 0;
                          save();
                        }
                      }}
                    >
                      Dersi sil
                    </button>
                  </label>
                ))}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
