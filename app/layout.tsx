import "@fontsource-variable/inter";
import "./style.css";
export const metadata = { title: "finalsdev • Çalışma alanı" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
