import { useState, useEffect } from "react";
type Row = {
  id: string;
  email: string;
  name: string;
  approved: boolean;
  ip: string;
  recent: string;
};
export function Admin({ id }: { id: string }) {
  const [rows, set] = useState<Row[]>([]);
  const [message, show] = useState("");
  const [busy, wait] = useState(false);
  async function load() {
    wait(true);
    try {
      const r = await fetch("/api/admin", { cache: "no-store" });
      if (!r.ok) throw Error();
      set(await r.json());
    } catch {
      show("Liste alınamadı. Yeniden giriş yap.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function update(row: Row, approved: boolean, ip: string) {
    wait(true);
    try {
      const r = await fetch("/api/admin", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "x-account": id },
        body: JSON.stringify({ id: row.id, approved, ip: ip.trim() }),
      });
      if (!r.ok) {
        show(
          r.status === 400
            ? "Tek bir geçerli IPv4 veya IPv6 adresi yaz."
            : "İşlem yapılamadı.",
        );
        return;
      }
      show(
        row.email +
          (approved ? " için erişim güncellendi." : " için erişim durduruldu."),
      );
      await load();
    } catch {
      show("Sunucuya ulaşılamadı.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="admin">
      <div className="line">
        <h2>Kullanıcı yönetimi</h2>
        <button
          disabled={busy}
          onClick={() => {
            show("");
            void load();
          }}
        >
          Yenile
        </button>
      </div>
      <p>
        Her kullanıcı tek bir genel IP adresinden erişebilir. Son görülen adresi
        kullanıcıyla teyit et. Ağ değişirse izin verilen adresi güncelle.
      </p>
      {message && <p role="alert">{message}</p>}
      {!busy && !rows.length && <p>Henüz başka kullanıcı yok.</p>}
      {rows.map((row) => (
        <form
          className="stack"
          key={JSON.stringify(row)}
          onSubmit={(e) => {
            e.preventDefault();
            void update(
              row,
              true,
              String(new FormData(e.currentTarget).get("ip")),
            );
          }}
        >
          <div className="line">
            <b>
              {row.name} · {row.email}
            </b>
            <small>{row.approved ? "Onaylı" : "Onay bekliyor"}</small>
          </div>
          <small>Son görülen IP · {row.recent || "Henüz yok"}</small>
          <label>
            İzin verilen IP
            <input
              name="ip"
              required
              maxLength={45}
              defaultValue={row.ip || row.recent || ""}
            />
          </label>
          <div className="line">
            <button className="primary" disabled={busy}>
              {row.approved ? "IP adresini güncelle" : "Onayla"}
            </button>
            {row.approved && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (confirm("Bu hesabın erişimi durdurulsun mu?"))
                    void update(row, false, "");
                }}
              >
                Erişimi durdur
              </button>
            )}
          </div>
        </form>
      ))}
    </section>
  );
}
