import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeftRight, BarChart3, BookOpen, Database, LayoutDashboard, Moon, Sun, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { ROUTES, href, useRoute, type Route } from "@/lib/route";
import { useStore } from "@/lib/store";
import { UIProvider } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { Toasts } from "@/components/ui/primitives";
import { tanggalPendek, todayDMY } from "@/lib/dates";
import Beranda from "@/pages/Beranda";
import BukuPage from "@/pages/Buku";
import AnggotaPage from "@/pages/Anggota";
import PeminjamanPage from "@/pages/Peminjaman";
import LaporanPage from "@/pages/Laporan";
import DataPage from "@/pages/Data";

const NAV: Record<Route, { label: string; short: string; icon: typeof BookOpen; judul: string; sub: string }> = {
  beranda: { label: "Beranda", short: "Beranda", icon: LayoutDashboard, judul: "Beranda", sub: "Ringkasan perpustakaan hari ini" },
  buku: { label: "Koleksi Buku", short: "Buku", icon: BookOpen, judul: "Koleksi Buku", sub: "Cari, tambah, dan kelola judul buku" },
  anggota: { label: "Anggota", short: "Anggota", icon: Users, judul: "Anggota", sub: "Data anggota dan aktivitas peminjamannya" },
  peminjaman: { label: "Peminjaman", short: "Pinjam", icon: ArrowLeftRight, judul: "Peminjaman", sub: "Pinjam, kembalikan, dan pantau keterlambatan" },
  laporan: { label: "Laporan", short: "Laporan", icon: BarChart3, judul: "Laporan Statistik", sub: "Statistik koleksi, anggota, dan peminjaman" },
  data: { label: "Data & Cadangan", short: "Data", icon: Database, judul: "Data & Cadangan", sub: "Impor/ekspor TSV yang kompatibel dengan program C" },
};

function useTema() {
  const [gelap, setGelap] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    document.documentElement.classList.toggle("dark", gelap);
    try { localStorage.setItem("pustaka.theme", gelap ? "dark" : "light"); } catch { /* abaikan */ }
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", gelap ? "#0f1f1a" : "#1b5e47");
  }, [gelap]);
  return [gelap, () => setGelap((g) => !g)] as const;
}

function Brand() {
  return (
    <a href={href("beranda")} className="flex items-center gap-3 rounded-xl" aria-label="Pustaka — ke Beranda">
      <span className="grid size-10 place-items-center rounded-xl bg-primary shadow-lift">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="hsl(var(--secondary))" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 20V4h5.5a4.5 4.5 0 0 1 0 9H7" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block font-display text-xl font-semibold">Pustaka</span>
        <span className="block text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Perpustakaan</span>
      </span>
    </a>
  );
}

function Shell() {
  const route = useRoute();
  const { toasts, tutupToast, now, db } = useStore();
  const [gelap, toggle] = useTema();
  const meta = NAV[route];
  const jumlahAktif = db.pinjam.filter((p) => !p.sudahKembali).length;

  const Halaman = { beranda: Beranda, buku: BukuPage, anggota: AnggotaPage, peminjaman: PeminjamanPage, laporan: LaporanPage, data: DataPage }[route];

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[var(--sidebar)_minmax(0,1fr)]">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-border bg-card/70 p-5 backdrop-blur md:flex">
        <Brand />
        <nav aria-label="Menu utama" className="flex flex-1 flex-col gap-1">
          {ROUTES.map((r) => {
            const N = NAV[r];
            const aktif = r === route;
            return (
              <a key={r} href={href(r)} aria-current={aktif ? "page" : undefined}
                className={cn("group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors", aktif ? "text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                {aktif && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-xl bg-primary shadow-lift" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                <N.icon className="relative size-[18px]" aria-hidden="true" />
                <span className="relative">{N.label}</span>
                {r === "peminjaman" && jumlahAktif > 0 && (
                  <span className={cn("relative ml-auto rounded-full px-2 py-0.5 text-[11px] tabular-nums", aktif ? "bg-white/20" : "bg-secondary/25 text-[hsl(38_70%_30%)] dark:text-[hsl(42_70%_72%)]")}>{jumlahAktif}</span>
                )}
              </a>
            );
          })}
        </nav>
        <div className="rounded-2xl border border-border bg-muted/60 p-3.5 text-xs leading-relaxed text-muted-foreground">
          Data tersimpan di browser ini. Gunakan menu <b className="text-foreground">Data & Cadangan</b> untuk ekspor/impor TSV.
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6 md:py-4">
            <div className="md:hidden"><Brand /></div>
            <div className="hidden min-w-0 md:block">
              <h1 className="truncate text-[clamp(1.35rem,1rem+1vw,1.9rem)] font-semibold leading-tight">{meta.judul}</h1>
              <p className="truncate text-sm text-muted-foreground">{meta.sub}</p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-muted-foreground sm:inline">{tanggalPendek(todayDMY(now))}</span>
              <button onClick={toggle} aria-label={gelap ? "Aktifkan mode terang" : "Aktifkan mode gelap"} aria-pressed={gelap}
                className="grid size-10 place-items-center rounded-full border border-border bg-card text-muted-foreground transition hover:text-foreground">
                {gelap ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
              </button>
            </div>
          </div>
        </header>

        <main className="pb-nav mx-auto max-w-6xl px-4 pt-5 sm:px-6 md:pt-7">
          <div className="mb-5 md:hidden">
            <h1 className="text-[1.6rem] font-semibold leading-tight">{meta.judul}</h1>
            <p className="text-sm text-muted-foreground">{meta.sub}</p>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={route} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease: "easeOut" }}>
              <Halaman />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Navigasi bawah (ponsel) */}
      <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/90 pb-[var(--safe-b)] backdrop-blur-xl md:hidden">
        <ul className="mx-auto grid max-w-xl grid-cols-6">
          {ROUTES.map((r) => {
            const N = NAV[r];
            const aktif = r === route;
            return (
              <li key={r}>
                <a href={href(r)} aria-current={aktif ? "page" : undefined} className={cn("flex flex-col items-center gap-1 px-1 pb-2 pt-2.5 text-[10.5px] font-semibold transition-colors", aktif ? "text-primary" : "text-muted-foreground")}>
                  <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", aktif && "bg-primary/12")}><N.icon className="size-[18px]" aria-hidden="true" /></span>
                  {N.short}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <Toasts toasts={toasts} onClose={tutupToast} />
    </div>
  );
}

export default function App() {
  return (
    <UIProvider>
      <Shell />
    </UIProvider>
  );
}
