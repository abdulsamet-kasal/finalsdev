"use client";
import { useState, useEffect, useRef } from "react";
import { GraduationCap } from "lucide-react";
import { fromDevice, type Workspace } from "./workspace";
export type Profile = {
  admin: boolean;
  id: string;
  email: string;
  revision: number;
  data: Workspace;
};
export function Gate({
  children,
}: {
  children: (user: Profile) => React.ReactNode;
}) {
  const [locked, block] = useState<{ reason: string; ip: string }>(null);
  const [user, set] = useState<Profile>(null);
  const [status, show] = useState("Yükleniyor…");
  const [signup, mode] = useState(false);
  const [loading, busy] = useState(true);
  useEffect(() => {
    let active = true;
    fetch("/api/workspace", { cache: "no-store" })
      .then(async (response) => {
        if (!active) return;
        if (response.status === 401) {
          show("");
          return;
        }
        if (response.status === 403) {
          block(await response.json());
          return;
        }
        if (!response.ok) throw Error();
        set(await response.json());
      })
      .catch(() => show("Hesaba bağlanılamadı. Sayfayı yenile."))
      .finally(() => busy(false));
    const check = (event: StorageEvent) => {
      if (event.key === "finals-session") location.reload();
    };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("storage", check);
    window.addEventListener("pageshow", restore);
    return () => {
      active = false;
      window.removeEventListener("storage", check);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  if (locked)
    return (
      <div className="shell entrance">
        <section>
          <strong>
            <GraduationCap />
            finals<span>dev</span>
          </strong>
          <h1>
            {locked.reason === "ip"
              ? "IP adresi değişti"
              : "Yönetici onayı bekleniyor"}
          </h1>
          <p>
            {locked.reason === "ip"
              ? "İzin verilen ağa bağlan veya yöneticiden adresini güncellemesini iste."
              : "Yönetici hesabını ve IP adresini onayladığında derslerine erişebilirsin."}
          </p>
          <b>Bağlantı adresin · {locked.ip || "Alınamadı"}</b>
          <div className="line">
            <button className="primary" onClick={() => location.reload()}>
              Tekrar kontrol et
            </button>
            <button
              onClick={async () => {
                if (
                  (
                    await fetch("/api/auth/sign-out", {
                      method: "POST",
                      headers: { "content-type": "application/json" },
                      body: "{}",
                    })
                  ).ok
                )
                  refresh();
              }}
            >
              Çıkış yap
            </button>
          </div>
        </section>
      </div>
    );
  if (user) return children(user);
  if (loading && status === "Yükleniyor…")
    return (
      <div className="shell entrance">
        <strong>
          <GraduationCap />
          finals<span>dev</span>
        </strong>
      </div>
    );
  return (
    <div className="shell entrance">
      <section>
        <strong>
          <GraduationCap />
          finals<span>dev</span>
        </strong>
        <h1>{signup ? "Hesap oluştur" : "Giriş yap"}</h1>
        <p>
          {signup
            ? "Hesabın yönetici onayıyla açılır. Erişim için IP adresin kaydedilir."
            : "Derslerine ve çalışma planına kaldığın yerden devam et."}
        </p>
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (loading) return;
            const fields = Object.fromEntries(new FormData(e.currentTarget));
            busy(true);
            show("");
            try {
              const response = await fetch(
                "/api/auth/" + (signup ? "sign-up" : "sign-in") + "/email",
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(fields),
                },
              );
              if (response.ok) {
                refresh();
                return;
              }
              show(
                response.status === 429
                  ? "Çok fazla deneme. Bir dakika sonra tekrar dene."
                  : response.status >= 500
                    ? "Sunucuya bağlanılamadı. Tekrar dene."
                    : signup
                      ? "Kayıt tamamlanamadı. Bilgilerini kontrol et veya giriş yap."
                      : "E-posta veya şifre hatalı.",
              );
            } catch {
              show("Bağlantı kurulamadı. Tekrar dene.");
            }
            busy(false);
          }}
        >
          {signup && (
            <label>
              Adın
              <input
                name="name"
                maxLength={32}
                pattern=".*\S.*"
                autoComplete="name"
                required
              />
            </label>
          )}
          <label>
            E-posta
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <label>
            Şifre
            <input
              type="password"
              name="password"
              autoComplete={signup ? "new-password" : "current-password"}
              minLength={10}
              maxLength={128}
              placeholder={signup ? "En az 10 karakter" : ""}
              required
            />
          </label>
          {status && <p role="alert">{status}</p>}
          <button disabled={loading} className="primary">
            {signup ? "Kaydol" : "Giriş yap"}
          </button>
        </form>
        <button
          className="alternate"
          disabled={loading}
          onClick={() => {
            mode(!signup);
            show("");
          }}
        >
          {signup ? "Zaten hesabım var · Giriş yap" : "Hesabın yok mu? Kaydol"}
        </button>
      </section>
    </div>
  );
}
function refresh() {
  try {
    localStorage.setItem("finals-session", String(Date.now()));
  } finally {
    location.reload();
  }
}

export function useCloud(user: Profile, data: Workspace) {
  const [status, show] = useState("Kaydedildi");
  const revision = useRef(user.revision);
  const saved = useRef<string>(null);
  if (saved.current === null) saved.current = JSON.stringify(user.data);
  const target = useRef(saved.current);
  const writing = useRef(false);
  const [failed, fail] = useState(false);
  async function flush() {
    if (writing.current) return;
    writing.current = true;
    fail(false);
    try {
      while (saved.current !== target.current) {
        show("Kaydediliyor…");
        const body = target.current;
        const r = await fetch("/api/workspace", {
          method: "PUT",
          headers: {
            "x-account": user.id,
            "if-match": String(revision.current),
            "Content-Type": "application/json",
          },
          body,
          signal: AbortSignal.timeout(20000),
        });
        if (!r.ok)
          throw Error(
            r.status === 409
              ? "Başka bir cihazda değişiklik var. Notlarını kopyalayıp sayfayı yenile."
              : r.status === 401
                ? "Oturumun sona erdi. Notlarını kopyalayıp tekrar giriş yap."
                : r.status === 413
                  ? "Alan sınırı aşıldı. Notları kısalt."
                  : "Değişiklikler kaydedilemedi.",
          );
        saved.current = body;
        revision.current++;
      }
      show("Kaydedildi");
    } catch (e) {
      fail(true);
      show(
        e instanceof Error &&
          !(e instanceof TypeError) &&
          !(e instanceof DOMException)
          ? e.message
          : "Bağlantı kurulamadı.",
      );
    } finally {
      writing.current = false;
    }
  }
  useEffect(() => {
    target.current = JSON.stringify(data);
    if (target.current === saved.current && !writing.current) {
      show("Kaydedildi");
      fail(false);
      return;
    }
    show("Kaydediliyor…");
    const timer = setTimeout(flush, 350);
    const before = (e: BeforeUnloadEvent) => {
      if (target.current !== saved.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    const hide = () => {
      if (document.hidden) void flush();
    };
    window.addEventListener("beforeunload", before);
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeunload", before);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [data]);
  const logout = (
    <button
      disabled={status === "Kaydediliyor…"}
      onClick={async () => {
        if (
          failed &&
          !confirm("Kaydedilmemiş değişiklikler kaybolacak. Çıkış yapılsın mı?")
        )
          return;
        try {
          const r = await fetch("/api/auth/sign-out", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: "{}",
          });
          if (!r.ok) throw Error();
          refresh();
        } catch {
          alert("Çıkış yapılamadı. Tekrar dene.");
        }
      }}
    >
      Çıkış yap
    </button>
  );
  const feedback = failed ? (
    <p role="alert">
      {status} <button onClick={flush}>Tekrar dene</button>
    </p>
  ) : (
    <small role="status">{status}</small>
  );
  return { logout, feedback };
}

export function ImportLocal({ onLoad }: { onLoad: (data: Workspace) => void }) {
  const [keys, set] = useState<string[]>([]);
  useEffect(() => {
    try {
      const list = JSON.parse(
        localStorage.getItem("studentList") || '["finals"]',
      );
      set(
        list.filter(
          (k: string) =>
            /^(finals|student-[a-f0-9-]+)$/.test(k) && localStorage.getItem(k),
        ),
      );
    } catch {}
  }, []);
  if (!keys.length) return null;
  return (
    <details>
      <summary>Eski tarayıcı verilerini aktar</summary>
      <p>Yalnızca sana ait profili seç. Bu cihazdaki eski kopya korunur.</p>
      {keys.map((key, i) => (
        <button
          key={key}
          onClick={() => {
            try {
              const data = fromDevice(localStorage.getItem(key));
              if (
                confirm(
                  data.name +
                    " · " +
                    data.courses.length +
                    " ders ve geçmiş bu hesaba aktarılsın mı?",
                )
              )
                onLoad(data);
            } catch {
              alert("Eski kayıt okunamadı. Cihazdaki kopya değiştirilmedi.");
            }
          }}
        >
          Profil {i + 1} · Aktar
        </button>
      ))}
    </details>
  );
}
