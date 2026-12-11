import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, Chip, Cover, EmptyState, Segmented, SearchInput } from "@/components/ui/primitives";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { cariBukuBerdasarkanJudul, hapusBuku } from "@/lib/library";
import { tanggalPendek } from "@/lib/dates";

type Filter = "semua" | "tersedia" | "dipinjam";

export default function BukuPage() {
  const { db, jalankan } = useStore();
  const ui = useUI();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("semua");

  const hasil = useMemo(() => {
    const f = cariBukuBerdasarkanJudul(db, q);
    return filter === "semua" ? f : f.filter((b) => (filter === "dipinjam") === b.sedangDipinjam);
  }, [db, q, filter]);
  const jumlah = { semua: db.buku.length, tersedia: db.buku.filter((b) => !b.sedangDipinjam).length, dipinjam: db.buku.filter((b) => b.sedangDipinjam).length };

  const peminjamAktif = (idBuku: number) => {
    const p = db.pinjam.find((x) => x.idBuku === idBuku && !x.sudahKembali);
    return p ? { p, a: db.anggota.find((a) => a.idAnggota === p.idAnggota) } : null;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Cari judul buku…" className="lg:max-w-sm lg:flex-1" />
        <Segmented label="Filter status buku" value={filter} onChange={setFilter}
          options={[{ id: "semua", label: "Semua", count: jumlah.semua }, { id: "tersedia", label: "Tersedia", count: jumlah.tersedia }, { id: "dipinjam", label: "Dipinjam", count: jumlah.dipinjam }]} />
        <Button className="lg:ml-auto" onClick={() => ui.bukuForm()}><Plus className="size-4" /> Tambah Buku</Button>
      </div>

      {hasil.length === 0 ? (
        <EmptyState icon={<BookOpen className="size-6" />} title={db.buku.length ? "Buku tidak ditemukan" : "Belum ada buku"}
          text={db.buku.length ? "Coba kata kunci lain atau ubah filter status." : "Tambahkan buku pertama untuk mulai membangun koleksi."}
          action={!db.buku.length ? <Button onClick={() => ui.bukuForm()}>Tambah Buku</Button> : undefined} />
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15.5rem),1fr))] gap-4">
          <AnimatePresence initial={false} mode="popLayout">
            {hasil.map((b) => {
              const pm = b.sedangDipinjam ? peminjamAktif(b.idBuku) : null;
              return (
                <motion.li key={b.idBuku} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2 }}
                  className="surface group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift">
                  <div className="p-3 pb-0"><Cover id={b.idBuku} judul={b.judul} className="h-40" /></div>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div className="min-w-0">
                      <h3 className="line-clamp-2 text-base font-semibold leading-snug">{b.judul}</h3>
                      <p className="truncate text-sm text-muted-foreground">{b.penulis}</p>
                      <p className="truncate text-xs text-muted-foreground">{b.penerbit} · {b.tahun}</p>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                      {b.sedangDipinjam ? <Chip tone="gold">Dipinjam</Chip> : <Chip tone="ok">Tersedia</Chip>}
                      <div className="flex items-center gap-0.5">
                        <Button size="icon" variant="ghost" aria-label={`Ubah ${b.judul}`} onClick={() => ui.bukuForm(b)}><Pencil className="size-4" /></Button>
                        <Button size="icon" variant="ghost" aria-label={`Hapus ${b.judul}`} className="hover:text-destructive"
                          onClick={() => ui.konfirmasi({ title: "Hapus buku?", danger: true, label: "Hapus", text: <>Buku <b className="text-foreground">{b.judul}</b> akan dihapus dari koleksi. Tindakan ini tidak dapat dibatalkan.</>, aksi: () => jalankan((d) => hapusBuku(d, b.idBuku)) })}><Trash2 className="size-4" /></Button>
                      </div>
                    </div>
                    {pm ? (
                      <p className="rounded-lg bg-muted/70 px-2.5 py-1.5 text-xs text-muted-foreground">Oleh <b className="text-foreground">{pm.a?.nama ?? "?"}</b> sejak {tanggalPendek(pm.p.tglPinjam)}</p>
                    ) : (
                      <Button size="sm" variant="soft" className="w-full" onClick={() => ui.pinjamForm({ idBuku: b.idBuku })}>Pinjam buku ini</Button>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
