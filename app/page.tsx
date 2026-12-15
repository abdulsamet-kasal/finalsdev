"use client";
import { useEffect, useState, useRef } from "react";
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
  Paperclip,
} from "lucide-react";
import { required, extract, schedule, courseKey, readExams } from "./study";
import { Gate, useCloud, ImportLocal, type Profile } from "./account";
import { prepare, switchChat } from "./materials";
import { Admin } from "./admin";
import type { Workspace } from "./workspace";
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
type Card = Workspace["courses"][number]["cards"][number];
function course(name: string): Workspace["courses"][number] {
  return {
    name,
    exam: "",
    time: "",
    room: "",
    notes: "",
    level: "Orta",
    daily: 30,
    topics: [],
    cards: [],
  };
}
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
  return <Gate>{(user) => <Study key={user.id} user={user} />}</Gate>;
}
function Study({ user }: { user: Profile }) {
  const [panel, openPanel] = useState(false);
  const [s, set] = useState(user.data);
  const { logout, feedback } = useCloud(user, s);
  const [page, go] = useState(0),
    [seconds, tick] = useState(s.minutes * 60),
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
  const [draft, write] = useState("");
  const [pending, send] = useState("");
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [page, pending, s.conversation, s.conversation.length]);
  const [report, result] = useState<string[]>([]);
  useEffect(() => {
    time(Date.now());
    const id = setInterval(() => time(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const c = s.courses[s.selected] ?? course("");
  const daily = c.daily || 30,
    level = c.level || "Orta";
  const weak = c.cards.filter((x) => x.wrong).map((x) => x.q);
  const days = c.exam
    ? Math.max(1, Math.round((Date.parse(c.exam) - Date.parse(date())) / day))
    : 7;
  const blocks = schedule(c.notes, daily, level, days, weak);
  async function ask(text: string, source = c.notes, history = true) {
    wait(true);
    warn("");
    try {
      const query = text.toLocaleLowerCase("tr");
      const relevant = history
        ? [...s.courses]
            .sort((a, b) => b.name.length - a.name.length)
            .find((x) => query.includes(x.name.toLocaleLowerCase("tr"))) ||
          s.courses.find((x) => x.name === s.chatSubject) ||
          c
        : c;
      const context = history
        ? {
            bugün: date(),
            ders: relevant.name,
            dersler: s.courses.slice(0, 35).map((x) => ({
              ders: x.name.slice(0, 80),
              sınav: x.exam,
              saat: x.time,
              salon: x.room,
              yanlış: x.cards
                .filter((a) => a.wrong)
                .slice(0, 2)
                .map((a) => a.q.slice(0, 100)),
              görev: x.topics
                .filter((a) => !a.done)
                .slice(0, 2)
                .map((a) => a.title.slice(0, 80)),
            })),
            sonTestler: s.history.slice(0, 5),
            odakSeansı: s.focus.length,
            geçmiş: s.conversation.slice(-12).map((x) => x.slice(0, 900)),
            notlar: relevant.notes.slice(-20000),
            istek: text,
          }
        : {
            ders: c.name,
            seviye: level,
            günlükDakika: daily,
            sınav: c.exam,
            zorlandıklarım: weak.slice(0, 5).map((x) => x.slice(0, 200)),
            notlar: source.slice(0, 40000),
            istek: text,
          };
      let prompt = JSON.stringify(context);
      while (prompt.length > 60000 && context.notlar.length) {
        context.notlar = context.notlar.slice(
          0,
          Math.floor(context.notlar.length * 0.7),
        );
        prompt = JSON.stringify(context);
      }
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "x-finals": "study", "x-account": user.id },
        body: prompt,
      });
      const answer = await res.text();
      if (!res.ok) throw Error(answer.slice(0, 250));
      if (history) {
        s.selected = s.courses.indexOf(relevant);
        s.chatSubject = relevant.name;
      }
      return answer;
    } catch (e) {
      warn(e instanceof Error ? e.message : "Bağlantı kurulamadı.");
      return "";
    } finally {
      wait(false);
    }
  }
  async function makeCards(source: string) {
    const answer = await ask(
      'Yalnızca bu ders notundan seviyeme uygun 5 farklı kısa sınav sorusu ve doğru yanıtını üret. Sadece JSON ver: [{"q":"soru","a":"cevap"}]',
      source,
      false,
    );
    if (!answer) return;
    try {
      const items = JSON.parse(
        answer.slice(answer.indexOf("["), answer.lastIndexOf("]") + 1),
      );
      const fresh = items
        .filter(
          (x: { q: string; a: string }) =>
            typeof x?.q === "string" &&
            typeof x.a === "string" &&
            x.q.trim() &&
            x.a.trim() &&
            !c.cards.some((a) => a.q === x.q),
        )
        .slice(0, 5);
      if (!fresh.length) throw Error();
      for (const { q, a } of fresh)
        c.cards.push({
          q: q.trim(),
          a: a.trim(),
          wrong: false,
          due: 0,
          gap: 0,
          star: false,
        });
      set((old) => ({ ...old }));
      warn(
        fresh.length + " yeni kart eklendi. Test merkezinde deneyebilirsin.",
      );
    } catch {
      warn("Yeni kart oluşturulamadı. Farklı bir not bölümü dene.");
    }
  }
  async function upload(file: File, exam: boolean) {
    wait(true);
    warn("Belge okunuyor…");
    try {
      const pages = await extract(file, exam, warn, user.id);
      if (exam) {
        const rows = pages.flatMap(readExams);
        if (!rows.length)
          throw Error(
            "Tam tarihli sınav bulunamadı. Yıl ve ders adları görünür olmalı.",
          );
        const seen = new Set<string>();
        let skipped = 0;
        for (const row of rows) {
          const key = courseKey(row.name);
          const matches = s.courses.filter((x) => courseKey(x.name) === key);
          if (seen.has(key) || matches.length > 1) {
            skipped++;
            continue;
          }
          seen.add(key);
          const target = matches[0] || course(row.name);
          if (!matches.length) s.courses.push(target);
          if (target.exam !== row.exam) {
            target.time = "";
            target.room = "";
          }
          target.exam = row.exam;
          target.time = row.time || target.time;
          target.room = row.room || target.room;
        }
        warn(
          seen.size +
            " sınav işlendi. " +
            (skipped
              ? skipped + " tekrarlı veya belirsiz kayıt atlandı. "
              : "") +
            "Tarih ve saatleri kontrol et.",
        );
      } else {
        const text = pages.join("\n").trim();
        if (!text) throw Error("Not bulunamadı.");
        if (c.notes.includes(text)) throw Error("Bu metin zaten notlarında.");
        c.notes = [c.notes, text].filter(Boolean).join("\n\n");
        warn(c.name + " notlarına eklendi.");
      }
      set((old) => ({ ...old }));
    } catch (e) {
      warn(e instanceof Error ? e.message : "Belge okunamadı.");
    } finally {
      wait(false);
    }
  }
  function chooseChat(index = -1) {
    switchChat(s, index);
    write("");
    warn("");
    save();
  }
  async function studyFile(file: File) {
    wait(true);
    warn("Notlar okunuyor…");
    try {
      const pack = await prepare(file, user.id, s, warn);
      const next = structuredClone(s);
      switchChat(next);
      let target = next.courses.find(
        (x) => courseKey(x.name) === courseKey(pack.subject),
      );
      if (!target) {
        target = course(pack.subject);
        next.courses.push(target);
      }
      next.selected = next.courses.indexOf(target);
      const title = file.name.slice(0, 100);
      if (!target.notes.includes(pack.notes))
        target.notes = [target.notes, pack.notes].filter(Boolean).join("\n\n");
      let added = 0;
      for (const item of pack.cards) {
        if (!target.cards.some((a) => a.q === item.q)) {
          target.cards.push({
            ...item,
            due: 0,
            gap: 0,
            wrong: false,
            star: false,
          });
          added++;
        }
      }
      for (const topic of pack.topics)
        if (!target.topics.some((a) => a.title === topic))
          target.topics.push({ title: topic, done: false });
      target.tests ??= [];
      if (
        !target.tests.some(
          (t) => JSON.stringify(t.questions) === JSON.stringify(pack.questions),
        )
      )
        target.tests.unshift({ title, questions: pack.questions });
      next.chatTitle = title;
      next.chatSubject = target.name;
      next.conversation = [
        "📎 " + title,
        target.name +
          " · " +
          added +
          " yeni kart · " +
          pack.questions.length +
          " soruluk test\n\n" +
          pack.summary +
          "\n\nÇalışma konuları\n• " +
          pack.topics.join("\n• "),
      ];
      if (new Blob([JSON.stringify(next)]).size > 4000000)
        throw Error("Çalışma alanına sığmadı. Daha kısa bir belge dene.");
      set(next);
      write("");
      warn("");
      go(6);
    } catch (e) {
      warn(e instanceof Error ? e.message : "Belge işlenemedi.");
    } finally {
      wait(false);
    }
  }
  function attachment() {
    return (
      <label className="attach">
        <Paperclip />
        Not yükle
        <input
          aria-label="AI ders notu yükle"
          disabled={busy}
          type="file"
          accept=".pdf,.png,.webp,.jpg,.jpeg"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void studyFile(file);
          }}
        />
      </label>
    );
  }
  function uploader(exam: boolean) {
    return (
      <div className="importer">
        <b>{exam ? "Final programını içe aktar" : "Notlarını içe aktar"}</b>
        <p>
          {exam
            ? "PDF veya fotoğraftaki sınavlar takvime eklenir. Aynı adlı derslerin tarihi güncellenir. Program sayfaları Google Gemini’ye gönderilir."
            : "PDF, fotoğraf, DOCX, PPTX veya TXT seç. Fotoğraflar ve taranmış sayfalar metin tanıma için Google Gemini’ye gönderilir."}{" "}
          En fazla 12 MB.
        </p>
        <input
          type="file"
          aria-label={exam ? "Final programı yükle" : "Ders notu yükle"}
          disabled={busy}
          accept={
            ".pdf,.jpg,.jpeg,.png,.webp" + (exam ? "" : ",.txt,.docx,.pptx")
          }
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void upload(file, exam);
          }}
        />
      </div>
    );
  }
  function save() {
    set({ ...s });
  }
  function navigate(p: number, i = s.selected) {
    if (quiz && p !== 2) return;
    s.selected = i;
    save();
    warn("");
    openPanel(false);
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
  function addCourse(name: string) {
    const key = courseKey(name);
    if (!key || s.courses.some((x) => courseKey(x.name) === key)) {
      warn("Farklı bir ders adı gir.");
      return;
    }
    warn("");
    s.selected = s.courses.push(course(name)) - 1;
  }
  if (!s.courses.length)
    return (
      <div className="shell entrance">
        <section>
          <div className="line">
            <strong>
              <GraduationCap />
              finals<span>dev</span>
            </strong>
            {logout}
          </div>
          <small>{user.email}</small>
          {user.admin && (
            <details>
              <summary>Yönetim</summary>
              <Admin id={user.id} />
            </details>
          )}
          <h1>İlk dersini ekle</h1>
          <p>
            Ders adını yaz veya final programını yükleyerek derslerini otomatik
            oluştur.
          </p>
          {feedback}
          {error && <p role="alert">{error}</p>}
          {!busy && add("Ders ekle", addCourse)}
          <div className="importer">
            {attachment()}
            <p>
              PDF veya fotoğrafı Google Gemini ile işle. Ders, konular, kartlar
              ve test yeni sohbette oluşturulur.
            </p>
          </div>
          {uploader(true)}
          {!busy && user.revision === 0 && (
            <ImportLocal
              onLoad={(data) => {
                set(data);
                tick(data.minutes * 60);
              }}
            />
          )}
        </section>
      </div>
    );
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
              className={!panel && page === i ? "active" : ""}
              disabled={busy || (!!quiz && i !== 2)}
              onClick={() => navigate(i)}
            >
              <Icon />
              {labels[i]}
            </button>
          ))}
          {user.admin && (
            <button
              className={panel ? "active" : ""}
              disabled={busy || !!quiz}
              onClick={() => openPanel(!panel)}
            >
              <Settings />
              Yönetim
            </button>
          )}
        </nav>
      </aside>
      <main>
        <header>
          <b>{panel ? "Yönetim" : labels[page]}</b>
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
          <button
            className="avatar"
            aria-label="Hesap ayarları"
            disabled={busy || !!quiz}
            onClick={() => navigate(8)}
          >
            {s.name[0] || user.email[0]}
          </button>
        </header>
        {feedback}
        {error && <p role="alert">{error}</p>}
        {panel && user.admin ? (
          <Admin id={user.id} />
        ) : page === 0 ? (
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
              {[1, 2, 3].includes(page) && chooser}
            </div>
            {page === 1 && (
              <>
                <section>{add("Ders ekle", addCourse)}</section>
                <section>
                  <h2>{c.name}</h2>
                  {list(false)}
                  {add("Görev ekle", (v) =>
                    c.topics.push({ title: v, done: false }),
                  )}
                </section>
                <section>
                  <h2>Ders notları</h2>
                  {uploader(false)}{" "}
                  <textarea
                    placeholder="Notlarını yaz veya belge seç…"
                    value={c.notes}
                    onChange={(e) => {
                      c.notes = e.target.value;
                      save();
                    }}
                  />
                  <button
                    onClick={() => {
                      if (s.chatSubject !== c.name) chooseChat();
                      s.chatSubject = c.name;
                      navigate(6);
                    }}
                  >
                    Notlarla sohbet et <Sparkles />
                  </button>
                </section>
                <section>
                  <h2>Kişisel çalışma planım</h2>
                  <label>
                    Seviyem
                    <select
                      value={level}
                      onChange={(e) => {
                        c.level = e.target.value;
                        save();
                      }}
                    >
                      {["Başlangıç", "Orta", "İleri"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Günlük süre
                    <select
                      value={daily}
                      onChange={(e) => {
                        c.daily = +e.target.value;
                        save();
                      }}
                    >
                      {[15, 30, 45, 60, 90].map((v) => (
                        <option value={v} key={v}>
                          {v} dk
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Final tarihi
                    <input
                      type="date"
                      value={c.exam}
                      onChange={(e) => {
                        c.exam = e.target.value;
                        save();
                      }}
                    />
                  </label>
                  {!blocks.length ? (
                    <p>Başlamak için bu derse not ekle.</p>
                  ) : (
                    <>
                      <p>
                        {blocks.length} çalışma günü · {weak.length} yanlış
                        soru. Kalan günlerde kartları tekrar et. Kart üretirken
                        seçtiğin bölümün ilk 40.000 karakteri, ders tercihlerin
                        ve yanlışların Google Gemini ile paylaşılır. Hassas
                        bilgi gönderme.
                      </p>
                      <button
                        className="primary"
                        onClick={() => {
                          for (const [i, b] of blocks.entries()) {
                            const title =
                              date(i) + " · " + b.title + " · " + b.task;
                            if (!c.topics.some((t) => t.title === title))
                              c.topics.push({ title, done: false });
                          }
                          save();
                          navigate(0);
                        }}
                      >
                        Planı görevlerime ekle
                      </button>
                      {blocks.map((b, i) => (
                        <div key={i}>
                          <h2>
                            {date(i)} · {daily} dk
                          </h2>
                          <b>{b.title}</b>
                          <p>{b.task}</p>
                          <details>
                            <summary>İlgili notları oku</summary>
                            <p style={{ whiteSpace: "pre-wrap" }}>{b.text}</p>
                          </details>
                          <button
                            disabled={busy}
                            onClick={() => makeCards(b.text)}
                          >
                            <Sparkles />
                            Bu bölümden kart üret
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </section>
              </>
            )}
            {page === 4 && (
              <section>
                <h2>Final tarihleri</h2>
                {uploader(true)}
                {s.courses.map((x, i) => (
                  <div className="line" key={i}>
                    <b>{x.name}</b>
                    <input
                      aria-label={x.name + " tarih"}
                      disabled={busy}
                      type="date"
                      value={x.exam}
                      onChange={(e) => {
                        x.exam = e.target.value;
                        save();
                      }}
                    />
                    <input
                      type="time"
                      aria-label={x.name + " saat"}
                      disabled={busy}
                      value={x.time || ""}
                      onChange={(e) => {
                        x.time = e.target.value;
                        save();
                      }}
                    />
                    <input
                      aria-label={x.name + " salon"}
                      maxLength={80}
                      placeholder="Salon"
                      disabled={busy}
                      value={x.room || ""}
                      onChange={(e) => {
                        x.room = e.target.value;
                        save();
                      }}
                    />
                  </div>
                ))}
                <button disabled={busy} onClick={() => navigate(1)}>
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
                    {c.tests?.map((test, i) => (
                      <div className="line" key={i}>
                        <b>
                          {test.title} · {test.questions.length} soru
                        </b>
                        <button
                          className="primary"
                          onClick={() => {
                            const questions = shuffle(test.questions);
                            start({
                              cards: questions.map(({ q, a }) => ({
                                q,
                                a,
                                wrong: false,
                                due: 0,
                                gap: 0,
                                star: false,
                              })),
                              choices: questions.map((q) => shuffle(q.options)),
                              answers: [],
                              flags: [],
                              index: 0,
                              until:
                                Date.now() +
                                60000 * Math.max(5, questions.length * 2),
                            });
                          }}
                        >
                          AI testini başlat
                        </button>
                      </div>
                    ))}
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
              <section className="assistant">
                <h2>
                  <Sparkles /> {s.chatTitle || "Çalışma sohbeti"}
                </h2>
                <small>
                  PDF veya fotoğraf yüklediğinde yeni sohbette konu, kart ve
                  test hazırlanır. Dosyaların, son mesajların, derslerin,
                  sınavların, görevlerin, test sonuçların ve ilgili notların
                  yanıt için Google Gemini’ye gönderilir. Hassas bilgi paylaşma.
                </small>
                <div className="line chatTools">
                  {attachment()}
                  <button disabled={busy} onClick={() => chooseChat()}>
                    <Plus />
                    Yeni sohbet
                  </button>
                  {!!s.archive?.length && (
                    <select
                      disabled={busy}
                      aria-label="Geçmiş sohbetler"
                      value=""
                      onChange={(e) => chooseChat(Number(e.target.value))}
                    >
                      <option value="" disabled>
                        Geçmiş sohbetler
                      </option>
                      {s.archive.map((a, i) => (
                        <option key={i} value={i}>
                          {a.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="thread" role="log" ref={thread}>
                  {!s.conversation.length && !pending && (
                    <p>
                      Merhaba {s.name}!{" "}
                      {exams.length
                        ? exams[0].name + " sınavından başlayabiliriz. "
                        : ""}
                      Bugün neye çalışalım?
                    </p>
                  )}
                  {s.conversation.map((v, i) => (
                    <p key={i} className={i % 2 ? "" : "mine"}>
                      <b>{i % 2 ? "Gemini" : "Sen"}</b>
                      {v}
                    </p>
                  ))}
                  {pending && (
                    <>
                      <p className="mine">
                        <b>Sen</b>
                        {pending}
                      </p>
                      <p>Yanıt hazırlanıyor…</p>
                    </>
                  )}
                </div>
                {s.chatTitle &&
                  s.courses.some((x) => x.name === s.chatSubject) && (
                    <div className="line shortcuts">
                      {[
                        [1, "Konular"],
                        [3, "Kartlar"],
                        [2, "Testler"],
                      ].map(([to, label]) => (
                        <button
                          key={to}
                          disabled={busy}
                          onClick={() =>
                            navigate(
                              Number(to),
                              Math.max(
                                0,
                                s.courses.findIndex(
                                  (x) => x.name === s.chatSubject,
                                ),
                              ),
                            )
                          }
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                <form
                  className="composer"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const text = draft.trim();
                    if (!text || busy) return;
                    send(text);
                    write("");
                    const answer = await ask(text);
                    if (answer) {
                      s.conversation.push(text, answer);
                      set((old) => ({ ...old }));
                    } else write(text);
                    send("");
                  }}
                >
                  <textarea
                    rows={2}
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        !e.shiftKey &&
                        !e.nativeEvent.isComposing
                      ) {
                        e.preventDefault();
                        e.currentTarget.form?.requestSubmit();
                      }
                    }}
                    name="ask"
                    aria-label="Mesaj"
                    maxLength={2500}
                    disabled={busy}
                    placeholder="Bir soru sor veya nasıl çalışmak istediğini anlat…"
                    value={draft}
                    onChange={(e) => write(e.target.value)}
                    required
                  />
                  <button disabled={busy || !draft.trim()} className="primary">
                    Gönder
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
                <div className="line">
                  <b>{user.email}</b>
                  {user.admin && (
                    <button onClick={() => openPanel(true)}>
                      Kullanıcı yönetimi
                    </button>
                  )}
                  {logout}
                </div>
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
                <h2>Derslerim</h2>
                {s.courses.map((x, i) => (
                  <label key={i}>
                    {x.name}
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (confirm("Ders, notlar ve kartlar silinsin mi?")) {
                          s.courses.splice(i, 1);
                          if (!s.courses.length) go(0);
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
