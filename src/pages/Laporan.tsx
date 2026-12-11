import { useMemo } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Download } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/primitives";
import { useStore } from "@/lib/store";
import { hitungStatistik, laporanTeks } from "@/lib/stats";
import { hariIni } from "@/lib/dates";
import { unduh } from "@/lib/download";
import { NAMA_FILE } from "@/lib/tsv";
import { cn } from "@/lib/utils";

function Baris({ label, nilai, tebal }: { label: string; nilai: string | number; tebal?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("min-w-0 break-words text-right tabular-nums", tebal && "font-semibold")}>{nilai}</dd>
    </div>
  );
}

function Bar({ persen, tone = "primary" }: { persen: number; tone?: "primary" | "gold" }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(persen)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className={cn("h-full rounded-full", tone === "gold" ? "bg-secondary" : "bg-primary")} initial={{ width: 0 }} animate={{ width: `${Math.min(100, persen)}%` }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
    </div>
  );
}

export default function LaporanPage() {
  const { db, now, beri } = useStore();
  const s = useMemo(() => hitungStatistik(db, hariIni(now)), [db, now]);
  const teks = useMemo(() => laporanTeks(db, now), [db, now]);
  const [tersalin, setTersalin] = useState(false);

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(teks);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 1800);
    } catch {
      beri("err", "Tidak dapat menyalin. Salin manual dari pratinjau.");
    }
  };

  const persenPinjam = s.persenDipinjam ?? 0;
  const persenAnggota = s.totalAnggota ? (100 * s.anggotaMeminjam) / s.totalAnggota : 0;
  const persenAktif = s.totalPinjam ? (100 * s.pinjamAktif) / s.totalPinjam : 0;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="space-y-5">
        <section className="surface p-5">
          <h2 className="text-lg font-semibold">Koleksi Buku</h2>
          <div className="mt-3 space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground"><span>Sedang dipinjam</span><span className="tabular-nums">{s.persenDipinjam !== null ? `${s.persenDipinjam.toFixed(1)}%` : "—"}</span></div>
            <Bar persen={persenPinjam} />
          </div>
          <dl className="mt-3 divide-y divide-border">
            <Baris label="Total buku" nilai={s.totalBuku} tebal />
            <Baris label="Buku tersedia" nilai={s.bukuTersedia} />
            <Baris label="Buku sedang dipinjam" nilai={s.bukuDipinjam} />
          </dl>
        </section>

        <section className="surface p-5">
          <h2 className="text-lg font-semibold">Keanggotaan</h2>
          <div className="mt-3 space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground"><span>Anggota sedang meminjam</span><span className="tabular-nums">{persenAnggota.toFixed(0)}%</span></div>
            <Bar persen={persenAnggota} tone="gold" />
          </div>
          <dl className="mt-3 divide-y divide-border">
            <Baris label="Total anggota" nilai={s.totalAnggota} tebal />
            <Baris label="Anggota sedang meminjam" nilai={s.anggotaMeminjam} />
            <Baris label="Anggota tanpa pinjaman" nilai={s.anggotaTanpaPinjaman} />
          </dl>
        </section>

        <section className="surface p-5">
          <h2 className="text-lg font-semibold">Peminjaman</h2>
          <div className="mt-3 space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground"><span>Masih dipinjam dari seluruh transaksi</span><span className="tabular-nums">{persenAktif.toFixed(0)}%</span></div>
            <Bar persen={persenAktif} />
          </div>
          <dl className="mt-3 divide-y divide-border">
            <Baris label="Total transaksi" nilai={s.totalPinjam} tebal />
            <Baris label="Masih dipinjam" nilai={s.pinjamAktif} />
            <Baris label="Sudah dikembalikan" nilai={s.pinjamSelesai} />
            <Baris label="Rata-rata lama pinjam" nilai={s.rataLamaPinjam !== null ? `${s.rataLamaPinjam.toFixed(1)} hari` : "—"} />
            <Baris label="Batas waktu pinjam" nilai={`${s.batasHari} hari`} />
            <Baris label="Terlambat (belum kembali)" nilai={s.aktifTerlambat} />
            <Baris label="Terlambat (sudah kembali)" nilai={s.selesaiTerlambat} />
          </dl>
        </section>

        <section className="surface p-5">
          <h2 className="text-lg font-semibold">Terpopuler</h2>
          <dl className="mt-3 divide-y divide-border">
            <Baris label="Buku paling sering dipinjam" nilai={s.bukuTerpopuler ? `${s.bukuTerpopuler.judul} (${s.bukuTerpopuler.kali}×)` : "—"} />
            <Baris label="Anggota paling aktif" nilai={s.anggotaTeraktif ? `${s.anggotaTeraktif.nama} (${s.anggotaTeraktif.kali}×)` : "—"} />
          </dl>
        </section>
      </div>

      <section className="lg:sticky lg:top-24 lg:self-start">
        <div className="surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div>
              <h2 className="text-base font-semibold">Pratinjau {NAMA_FILE.laporan}</h2>
              <p className="text-xs text-muted-foreground">Format sama dengan laporan dari program C</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={salin}>{tersalin ? <Check className="size-4 text-primary" /> : <Copy className="size-4" />} {tersalin ? "Tersalin" : "Salin"}</Button>
              <Button size="sm" onClick={() => unduh(NAMA_FILE.laporan, teks)}><Download className="size-4" /> Unduh .txt</Button>
            </div>
          </div>
          <pre className="scroll-thin max-h-[32rem] overflow-auto bg-muted/50 p-4 font-mono text-[12.5px] leading-relaxed" tabIndex={0} aria-label="Isi laporan statistik">{teks}</pre>
        </div>
      </section>
    </div>
  );
}
