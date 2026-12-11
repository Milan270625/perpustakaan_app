import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeftRight, CalendarDays, Plus, Undo2 } from "lucide-react";
import { Avatar, Button, Chip, EmptyState, MiniCover, Segmented } from "@/components/ui/primitives";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { lamaPinjam } from "@/lib/library";
import { hariIni, tanggalPendek } from "@/lib/dates";
import { BATAS_HARI_PINJAM } from "@/lib/types";

type Tab = "aktif" | "terlambat" | "riwayat" | "semua";

export default function PeminjamanPage() {
  const { db, now } = useStore();
  const ui = useUI();
  const h = hariIni(now);
  const [tab, setTab] = useState<Tab>("aktif");

  const baris = useMemo(() => [...db.pinjam].sort((a, b) => b.idPinjam - a.idPinjam).map((p) => ({ p, lama: lamaPinjam(p, h) })), [db.pinjam, h]);
  const n = {
    aktif: baris.filter((x) => !x.p.sudahKembali).length,
    terlambat: baris.filter((x) => !x.p.sudahKembali && x.lama > BATAS_HARI_PINJAM).length,
    riwayat: baris.filter((x) => x.p.sudahKembali).length,
    semua: baris.length,
  };
  const tampil = baris.filter((x) => tab === "semua" || (tab === "aktif" && !x.p.sudahKembali) || (tab === "terlambat" && !x.p.sudahKembali && x.lama > BATAS_HARI_PINJAM) || (tab === "riwayat" && x.p.sudahKembali));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Segmented label="Filter peminjaman" value={tab} onChange={setTab}
          options={[{ id: "aktif", label: "Aktif", count: n.aktif }, { id: "terlambat", label: "Terlambat", count: n.terlambat }, { id: "riwayat", label: "Riwayat", count: n.riwayat }, { id: "semua", label: "Semua", count: n.semua }]} />
        <Button className="sm:ml-auto" onClick={() => ui.pinjamForm()}><Plus className="size-4" /> Pinjam Buku</Button>
      </div>

      {tampil.length === 0 ? (
        <EmptyState icon={<ArrowLeftRight className="size-6" />} title="Tidak ada data" text={tab === "terlambat" ? "Tidak ada peminjaman yang terlambat. Kerja bagus!" : "Belum ada peminjaman pada kategori ini."} />
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))] gap-4">
          <AnimatePresence initial={false} mode="popLayout">
            {tampil.map(({ p, lama }) => {
              const b = db.buku.find((x) => x.idBuku === p.idBuku);
              const a = db.anggota.find((x) => x.idAnggota === p.idAnggota);
              const telat = lama > BATAS_HARI_PINJAM;
              return (
                <motion.li key={p.idPinjam} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2 }}
                  className="surface flex flex-col gap-3 p-4">
                  <div className="flex items-start gap-3">
                    <MiniCover id={p.idBuku} className="h-14 w-11" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground">Peminjaman #{p.idPinjam}</p>
                      <h3 className="line-clamp-2 text-base font-semibold leading-snug">{b?.judul ?? "(buku dihapus)"}</h3>
                    </div>
                    {p.sudahKembali
                      ? <Chip tone={telat ? "bad" : "ok"}>{telat ? "Kembali terlambat" : "Selesai"}</Chip>
                      : <Chip tone={telat ? "bad" : "gold"}>{telat ? `Terlambat ${lama - BATAS_HARI_PINJAM} hr` : "Dipinjam"}</Chip>}
                  </div>
                  <div className="flex items-center gap-2.5 text-sm">
                    <Avatar id={p.idAnggota} nama={a?.nama ?? "?"} className="size-8 text-xs" />
                    <span className="truncate font-medium">{a?.nama ?? "(anggota dihapus)"}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted/70 p-2.5 text-xs">
                    <div><p className="text-muted-foreground">Pinjam</p><p className="font-semibold">{tanggalPendek(p.tglPinjam)}</p></div>
                    <div><p className="text-muted-foreground">Kembali</p><p className="font-semibold">{p.sudahKembali ? tanggalPendek(p.tglKembali) : "—"}</p></div>
                    <div><p className="text-muted-foreground">Lama</p><p className="font-semibold tabular-nums">{lama} hari</p></div>
                  </div>
                  {!p.sudahKembali && (
                    <Button size="sm" variant="soft" className="w-full" onClick={() => ui.kembaliForm(p)}><Undo2 className="size-4" /> Kembalikan</Button>
                  )}
                  {p.sudahKembali && <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="size-3.5" /> Batas {BATAS_HARI_PINJAM} hari</p>}
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
