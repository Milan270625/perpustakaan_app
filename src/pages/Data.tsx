import { useRef, useState, type DragEvent } from "react";
import { Database, Download, FileUp, FolderArchive, RotateCcw, Trash2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { anggotaKeTsv, bukuKeTsv, kenaliBerkas, NAMA_FILE, parseAnggota, parseBuku, parsePinjam, pinjamKeTsv, terapkanImpor } from "@/lib/tsv";
import { laporanTeks } from "@/lib/stats";
import { buatZip, unduh } from "@/lib/download";
import { cn } from "@/lib/utils";
import type { Anggota, Buku, Peminjaman } from "@/lib/types";

function adaIdGanda(ids: number[]) {
  return new Set(ids).size !== ids.length;
}

export default function DataPage() {
  const { db, now, gantiDb, resetContoh, kosongkan, beri } = useStore();
  const ui = useUI();
  const input = useRef<HTMLInputElement>(null);
  const [seret, setSeret] = useState(false);

  const berkas = [
    { nama: NAMA_FILE.buku, isi: () => bukuKeTsv(db.buku), ket: `${db.buku.length} buku` },
    { nama: NAMA_FILE.anggota, isi: () => anggotaKeTsv(db.anggota), ket: `${db.anggota.length} anggota` },
    { nama: NAMA_FILE.pinjam, isi: () => pinjamKeTsv(db.pinjam), ket: `${db.pinjam.length} peminjaman` },
    { nama: NAMA_FILE.laporan, isi: () => laporanTeks(db, now), ket: "laporan statistik" },
  ];

  const unduhSemua = () => {
    const zip = buatZip(berkas.map((b) => ({ nama: b.nama, isi: b.isi() })), now);
    unduh("data-perpustakaan.zip", new Blob([zip as BlobPart], { type: "application/zip" }));
    beri("ok", "Cadangan diunduh: data-perpustakaan.zip");
  };

  const proses = async (daftar: FileList | File[]) => {
    const files = Array.from(daftar);
    if (!files.length) return;
    const bagian: { buku?: Buku[]; anggota?: Anggota[]; pinjam?: Peminjaman[] } = {};
    const ringkas: string[] = [];
    for (const f of files) {
      const teks = await f.text();
      const jenis = kenaliBerkas(teks);
      if (!jenis) { beri("err", `"${f.name}" bukan berkas TSV perpustakaan (header tidak dikenali).`); return; }
      if (jenis === "buku") {
        const d = parseBuku(teks);
        if (adaIdGanda(d.map((x) => x.idBuku))) { beri("err", `${f.name}: terdapat ID Buku ganda.`); return; }
        bagian.buku = d; ringkas.push(`Buku: ${db.buku.length} → ${d.length}`);
      } else if (jenis === "anggota") {
        const d = parseAnggota(teks);
        if (adaIdGanda(d.map((x) => x.idAnggota))) { beri("err", `${f.name}: terdapat ID Anggota ganda.`); return; }
        bagian.anggota = d; ringkas.push(`Anggota: ${db.anggota.length} → ${d.length}`);
      } else {
        const d = parsePinjam(teks);
        if (adaIdGanda(d.map((x) => x.idPinjam))) { beri("err", `${f.name}: terdapat ID Peminjaman ganda.`); return; }
        bagian.pinjam = d; ringkas.push(`Peminjaman: ${db.pinjam.length} → ${d.length}`);
      }
    }
    ui.konfirmasi({
      title: "Impor data?", label: "Ganti dengan data impor", danger: true,
      text: (<div className="space-y-2"><p>Data berikut akan <b className="text-foreground">diganti</b> dengan isi berkas:</p>
        <ul className="list-disc pl-5">{ringkas.map((r) => <li key={r}>{r}</li>)}</ul>
        <p>Status buku disinkronkan ulang dengan data peminjaman aktif.</p></div>),
      aksi: () => gantiDb(terapkanImpor(db, bagian), "Data berhasil diimpor."),
    });
  };

  const onDrop = (e: DragEvent) => { e.preventDefault(); setSeret(false); void proses(e.dataTransfer.files); };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
      <section className="surface p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Download className="size-5" /></span>
          <div><h2 className="text-lg font-semibold">Ekspor & cadangan</h2><p className="text-sm text-muted-foreground">Unduh data sebagai TSV, format yang sama dengan program C.</p></div>
        </div>
        <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
          {berkas.map((b) => (
            <li key={b.nama} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0"><p className="truncate font-mono text-sm font-medium">{b.nama}</p><p className="text-xs text-muted-foreground">{b.ket}</p></div>
              <Button size="sm" variant="outline" onClick={() => unduh(b.nama, b.isi())}><Download className="size-4" /> Unduh</Button>
            </li>
          ))}
        </ul>
        <Button className="mt-4 w-full" onClick={unduhSemua}><FolderArchive className="size-4" /> Unduh semua (.zip)</Button>
      </section>

      <section className="surface p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-secondary/20 text-[hsl(38_70%_30%)] dark:text-[hsl(42_70%_72%)]"><FileUp className="size-5" /></span>
          <div><h2 className="text-lg font-semibold">Impor data</h2><p className="text-sm text-muted-foreground">Pilih <span className="font-mono">buku.tsv</span>, <span className="font-mono">anggota.tsv</span>, dan/atau <span className="font-mono">peminjaman.tsv</span>.</p></div>
        </div>
        <div onDragOver={(e) => { e.preventDefault(); setSeret(true); }} onDragLeave={() => setSeret(false)} onDrop={onDrop}
          className={cn("mt-4 grid place-items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-9 text-center transition-colors", seret ? "border-primary bg-primary/5" : "border-border bg-muted/40")}>
          <UploadCloud className="size-8 text-primary" aria-hidden="true" />
          <p className="text-sm font-medium">Seret berkas ke sini atau</p>
          <Button variant="soft" onClick={() => input.current?.click()}>Pilih berkas</Button>
          <input ref={input} type="file" multiple accept=".tsv,.txt,text/tab-separated-values,text/plain" className="sr-only" aria-label="Pilih berkas TSV"
            onChange={(e) => { void proses(e.target.files ?? []); e.target.value = ""; }} />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Baris pertama adalah header. Kolom dipisah tab. Berkas dengan ID ganda ditolak. Teks yang lebih panjang dari batas program C dipotong, sama seperti di program C.</p>
      </section>

      <section className="surface p-5 lg:col-span-2">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-muted text-muted-foreground"><Database className="size-5" /></span>
          <div><h2 className="text-lg font-semibold">Pengelolaan data</h2><p className="text-sm text-muted-foreground">Data disimpan di penyimpanan lokal browser ini (tidak dikirim ke server).</p></div>
        </div>
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <Button variant="outline" onClick={() => ui.konfirmasi({ title: "Muat data contoh?", label: "Muat data contoh", text: "Seluruh data saat ini akan diganti dengan data contoh.", aksi: resetContoh })}><RotateCcw className="size-4" /> Muat data contoh</Button>
          <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => ui.konfirmasi({ title: "Hapus semua data?", danger: true, label: "Hapus semua", text: "Semua buku, anggota, dan peminjaman akan dihapus dari browser ini. Pertimbangkan mengunduh cadangan terlebih dahulu.", aksi: kosongkan })}><Trash2 className="size-4" /> Hapus semua data</Button>
        </div>
      </section>
    </div>
  );
}
