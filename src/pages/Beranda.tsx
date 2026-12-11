import { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowLeftRight, BookMarked, BookOpen, Clock, Crown, Library, Plus, UserPlus, Users } from "lucide-react";
import { Component as StatCards, type StatItem } from "@/components/ui/animated-stat-cards";
import { Button, Chip, EmptyState, MiniCover, SectionTitle } from "@/components/ui/primitives";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { hitungStatistik, pinjamAktifPadaHari } from "@/lib/stats";
import { hariIni, tanggalPendek } from "@/lib/dates";
import { lamaPinjam } from "@/lib/library";
import { BATAS_HARI_PINJAM } from "@/lib/types";
import { href } from "@/lib/route";

function sapaan(now: Date) {
  const j = now.getHours();
  return j < 11 ? "Selamat pagi" : j < 15 ? "Selamat siang" : j < 18 ? "Selamat sore" : "Selamat malam";
}

export default function Beranda() {
  const { db, now } = useStore();
  const ui = useUI();
  const h = hariIni(now);
  const s = useMemo(() => hitungStatistik(db, h), [db, h]);

  const stats: StatItem[] = useMemo(() => {
    const titik = Array.from({ length: 8 }, (_, i) => pinjamAktifPadaHari(db, h - (7 - i) * 7));
    const dulu = pinjamAktifPadaHari(db, h - 7);
    return [
      { id: "buku", label: "Total Buku", value: s.totalBuku, caption: `${s.bukuTersedia} tersedia`, icon: <BookOpen className="size-[18px]" /> },
      { id: "anggota", label: "Anggota", value: s.totalAnggota, caption: `${s.anggotaMeminjam} sedang meminjam`, icon: <Users className="size-[18px]" /> },
      { id: "aktif", label: "Sedang Dipinjam", value: s.pinjamAktif, trend: titik, change: dulu > 0 ? ((s.pinjamAktif - dulu) / dulu) * 100 : undefined, positiveIsGood: true, caption: "vs 7 hari lalu", icon: <BookMarked className="size-[18px]" /> },
      { id: "telat", label: "Terlambat", value: s.aktifTerlambat, caption: `lebih dari ${BATAS_HARI_PINJAM} hari`, icon: <AlertTriangle className="size-[18px]" /> },
    ];
  }, [db, h, s]);

  const perhatian = useMemo(() =>
    db.pinjam.filter((p) => !p.sudahKembali).map((p) => ({ p, lama: lamaPinjam(p, h) })).sort((a, b) => b.lama - a.lama).slice(0, 5), [db, h]);
  const terbaru = useMemo(() => [...db.pinjam].sort((a, b) => b.idPinjam - a.idPinjam).slice(0, 4), [db]);
  const buku = (id: number) => db.buku.find((b) => b.idBuku === id);
  const anggota = (id: number) => db.anggota.find((a) => a.idAnggota === id);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative isolate overflow-hidden rounded-3xl bg-primary p-6 dark:bg-[hsl(160_45%_18%)] text-primary-foreground shadow-lift sm:p-8">
        <div className="absolute -right-10 -top-16 -z-10 size-64 rounded-full bg-secondary/25 blur-2xl" />
        <div className="absolute -bottom-24 left-1/3 -z-10 size-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-0 right-4 -z-10 hidden items-end gap-1.5 opacity-90 sm:flex" aria-hidden="true">
          {[52, 78, 64, 96, 70, 88, 58].map((t, i) => (
            <motion.span key={i} initial={{ height: 0 }} animate={{ height: t }} transition={{ delay: 0.2 + i * 0.06, type: "spring", stiffness: 140, damping: 16 }}
              className="w-5 rounded-t-md" style={{ background: ["hsl(42 55% 58%)", "hsl(0 0% 100% / .35)", "hsl(42 55% 48%)", "hsl(0 0% 100% / .22)", "hsl(42 60% 66%)", "hsl(0 0% 100% / .3)", "hsl(42 50% 44%)"][i] }} />
          ))}
        </div>
        <p className="text-sm font-medium text-primary-foreground/80">{sapaan(now)} 👋</p>
        <h2 className="mt-1 max-w-xl text-[clamp(1.6rem,1.1rem+2vw,2.4rem)] font-semibold leading-[1.15]">Kelola koleksi, anggota, dan peminjaman dalam satu tempat.</h2>
        <p className="mt-2 max-w-md text-sm text-primary-foreground/80">
          {s.aktifTerlambat > 0 ? `Ada ${s.aktifTerlambat} peminjaman yang melewati batas ${BATAS_HARI_PINJAM} hari.` : "Semua peminjaman masih dalam batas waktu."}
        </p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Button variant="gold" onClick={() => ui.pinjamForm()}><ArrowLeftRight className="size-4" /> Pinjam Buku</Button>
          <Button className="bg-white/15 hover:bg-white/25" onClick={() => ui.bukuForm()}><Plus className="size-4" /> Tambah Buku</Button>
          <Button className="bg-white/15 hover:bg-white/25" onClick={() => ui.anggotaForm()}><UserPlus className="size-4" /> Tambah Anggota</Button>
        </div>
      </motion.section>

      <StatCards stats={stats} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="perhatian">
          <SectionTitle title="Perlu perhatian" action={<a href={href("peminjaman")} className="text-sm font-semibold text-primary hover:underline">Lihat semua</a>} />
          {perhatian.length === 0 ? (
            <EmptyState icon={<Library className="size-6" />} title="Tidak ada peminjaman aktif" text="Semua buku sudah kembali. Pinjamkan buku untuk memulai." action={<Button onClick={() => ui.pinjamForm()}>Pinjam Buku</Button>} />
          ) : (
            <ul className="surface divide-y divide-border overflow-hidden">
              {perhatian.map(({ p, lama }) => {
                const b = buku(p.idBuku), a = anggota(p.idAnggota);
                const telat = lama > BATAS_HARI_PINJAM;
                return (
                  <li key={p.idPinjam} className="flex items-center gap-3.5 p-3.5 sm:p-4">
                    <MiniCover id={p.idBuku} className="h-14 w-11" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{b?.judul ?? "(buku dihapus)"}</p>
                      <p className="truncate text-sm text-muted-foreground">{a?.nama ?? "(anggota dihapus)"} · sejak {tanggalPendek(p.tglPinjam)}</p>
                    </div>
                    <Chip tone={telat ? "bad" : "ok"} className="shrink-0"><Clock className="size-3" /> {telat ? `Terlambat ${lama - BATAS_HARI_PINJAM} hr` : `Hari ke-${lama}`}</Chip>
                    <Button size="sm" variant="soft" onClick={() => ui.kembaliForm(p)}>Kembalikan</Button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section>
            <SectionTitle title="Terpopuler" />
            <div className="surface space-y-4 p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-secondary/20 text-[hsl(38_70%_30%)] dark:text-[hsl(42_70%_72%)]"><BookOpen className="size-5" /></span>
                <div className="min-w-0"><p className="text-xs text-muted-foreground">Buku paling sering dipinjam</p>
                  <p className="truncate font-semibold">{s.bukuTerpopuler ? `${s.bukuTerpopuler.judul}` : "—"}</p>
                  {s.bukuTerpopuler && <p className="text-xs text-muted-foreground">{s.bukuTerpopuler.kali} kali dipinjam</p>}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Crown className="size-5" /></span>
                <div className="min-w-0"><p className="text-xs text-muted-foreground">Anggota paling aktif</p>
                  <p className="truncate font-semibold">{s.anggotaTeraktif ? s.anggotaTeraktif.nama : "—"}</p>
                  {s.anggotaTeraktif && <p className="text-xs text-muted-foreground">{s.anggotaTeraktif.kali} peminjaman</p>}</div>
              </div>
            </div>
          </section>
          <section>
            <SectionTitle title="Aktivitas terbaru" />
            <ul className="surface divide-y divide-border">
              {terbaru.length === 0 && <li className="p-4 text-sm text-muted-foreground">Belum ada aktivitas.</li>}
              {terbaru.map((p) => (
                <li key={p.idPinjam} className="flex items-center gap-3 p-3.5">
                  <span className={`size-2 shrink-0 rounded-full ${p.sudahKembali ? "bg-muted-foreground/40" : "bg-primary"}`} aria-hidden="true" />
                  <p className="min-w-0 flex-1 truncate text-sm"><b>{anggota(p.idAnggota)?.nama ?? "?"}</b> {p.sudahKembali ? "mengembalikan" : "meminjam"} <span className="text-muted-foreground">{buku(p.idBuku)?.judul ?? "?"}</span></p>
                  <span className="shrink-0 text-xs text-muted-foreground">{tanggalPendek(p.sudahKembali ? p.tglKembali : p.tglPinjam)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
