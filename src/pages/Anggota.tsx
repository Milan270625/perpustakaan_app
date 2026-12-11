import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin, Pencil, Phone, Plus, Trash2, Users } from "lucide-react";
import { Avatar, Button, Chip, EmptyState, SearchInput } from "@/components/ui/primitives";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { hapusAnggota } from "@/lib/library";

export default function AnggotaPage() {
  const { db, jalankan } = useStore();
  const ui = useUI();
  const [q, setQ] = useState("");

  const daftar = useMemo(() => {
    const k = q.trim().toLowerCase();
    return k ? db.anggota.filter((a) => a.nama.toLowerCase().includes(k) || a.telepon.includes(k)) : db.anggota;
  }, [db.anggota, q]);

  const info = (id: number) => ({
    aktif: db.pinjam.filter((p) => p.idAnggota === id && !p.sudahKembali).length,
    total: db.pinjam.filter((p) => p.idAnggota === id).length,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Cari nama atau telepon…" className="sm:max-w-sm sm:flex-1" />
        <Button className="sm:ml-auto" onClick={() => ui.anggotaForm()}><Plus className="size-4" /> Tambah Anggota</Button>
      </div>

      {daftar.length === 0 ? (
        <EmptyState icon={<Users className="size-6" />} title={db.anggota.length ? "Anggota tidak ditemukan" : "Belum ada anggota"}
          text={db.anggota.length ? "Coba kata kunci lain." : "Daftarkan anggota pertama agar dapat meminjam buku."}
          action={!db.anggota.length ? <Button onClick={() => ui.anggotaForm()}>Tambah Anggota</Button> : undefined} />
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-4">
          <AnimatePresence initial={false} mode="popLayout">
            {daftar.map((a) => {
              const i = info(a.idAnggota);
              return (
                <motion.li key={a.idAnggota} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2 }}
                  className="surface flex flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift">
                  <div className="flex items-center gap-3">
                    <Avatar id={a.idAnggota} nama={a.nama} />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-semibold">{a.nama}</h3>
                      <p className="text-xs text-muted-foreground">ID Anggota {a.idAnggota}</p>
                    </div>
                    <div className="flex">
                      <Button size="icon" variant="ghost" aria-label={`Ubah ${a.nama}`} onClick={() => ui.anggotaForm(a)}><Pencil className="size-4" /></Button>
                      <Button size="icon" variant="ghost" aria-label={`Hapus ${a.nama}`} className="hover:text-destructive"
                        onClick={() => ui.konfirmasi({ title: "Hapus anggota?", danger: true, label: "Hapus", text: <>Anggota <b className="text-foreground">{a.nama}</b> akan dihapus. Riwayat peminjamannya tetap tersimpan.</>, aksi: () => jalankan((d) => hapusAnggota(d, a.idAnggota)) })}><Trash2 className="size-4" /></Button>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-sm text-muted-foreground">
                    <p className="flex items-center gap-2"><Phone className="size-4 shrink-0" aria-hidden="true" /><a href={`tel:${a.telepon}`} className="hover:text-foreground hover:underline">{a.telepon}</a></p>
                    <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span className="line-clamp-2">{a.alamat}</span></p>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {i.aktif > 0 ? <Chip tone="gold">Meminjam {i.aktif} buku</Chip> : <Chip>Tanpa pinjaman</Chip>}
                      <Chip tone="muted">{i.total}× riwayat</Chip>
                    </div>
                    <Button size="sm" variant="soft" onClick={() => ui.pinjamForm({ idAnggota: a.idAnggota })}>Pinjamkan</Button>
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
