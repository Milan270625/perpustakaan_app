import type { Anggota, Buku, DB, Peminjaman } from "./types";
import { sinkronkanStatusBuku } from "./library";

/* Format file sama dengan program C: buku.tsv, anggota.tsv, peminjaman.tsv (header + baris dipisah tab). */

export const HEADER = {
  buku: "idBuku\tjudul\tpenulis\tpenerbit\ttahun\tsedangDipinjam",
  anggota: "idAnggota\tnama\talamat\ttelepon",
  pinjam: "idPinjam\tidBuku\tidAnggota\ttglPinjam\ttglKembali\tsudahKembali",
} as const;

export const NAMA_FILE = { buku: "buku.tsv", anggota: "anggota.tsv", pinjam: "peminjaman.tsv", laporan: "laporan_statistik.txt" } as const;

export const bukuKeTsv = (rows: Buku[]) =>
  [HEADER.buku, ...rows.map((b) => [b.idBuku, b.judul, b.penulis, b.penerbit, b.tahun, b.sedangDipinjam ? 1 : 0].join("\t"))].join("\n") + "\n";

export const anggotaKeTsv = (rows: Anggota[]) =>
  [HEADER.anggota, ...rows.map((a) => [a.idAnggota, a.nama, a.alamat, a.telepon].join("\t"))].join("\n") + "\n";

export const pinjamKeTsv = (rows: Peminjaman[]) =>
  [HEADER.pinjam, ...rows.map((p) => [p.idPinjam, p.idBuku, p.idAnggota, p.tglPinjam, p.tglKembali, p.sudahKembali ? 1 : 0].join("\t"))].join("\n") + "\n";

/** Seperti atoi() di C: angka di awal teks, 0 bila tidak ada. */
const atoi = (s: string) => {
  const n = parseInt(s, 10);
  return Number.isNaN(n) ? 0 : n;
};
const potong = (s: string, maks: number) => s.slice(0, maks);

/** Seperti pisahTab() di C: kolom terakhir memuat sisa baris. */
function pisahTab(baris: string, maks: number): string[] {
  const hasil: string[] = [];
  let sisa = baris;
  while (hasil.length < maks - 1) {
    const i = sisa.indexOf("\t");
    if (i === -1) break;
    hasil.push(sisa.slice(0, i));
    sisa = sisa.slice(i + 1);
  }
  hasil.push(sisa);
  return hasil;
}

function barisData(teks: string): string[] {
  const baris = teks.replace(/^\uFEFF/, "").split("\n").map((l) => l.replace(/\r$/, ""));
  return baris.slice(1); // baris pertama = header
}

export function parseBuku(teks: string): Buku[] {
  const out: Buku[] = [];
  for (const l of barisData(teks)) {
    const k = pisahTab(l, 6);
    if (k.length < 6) continue;
    out.push({ idBuku: atoi(k[0]), judul: potong(k[1], 99), penulis: potong(k[2], 99), penerbit: potong(k[3], 99),
      tahun: atoi(k[4]), sedangDipinjam: atoi(k[5]) !== 0 });
  }
  return out;
}

export function parseAnggota(teks: string): Anggota[] {
  const out: Anggota[] = [];
  for (const l of barisData(teks)) {
    const k = pisahTab(l, 4);
    if (k.length < 4) continue;
    out.push({ idAnggota: atoi(k[0]), nama: potong(k[1], 99), alamat: potong(k[2], 199), telepon: potong(k[3], 14) });
  }
  return out;
}

export function parsePinjam(teks: string): Peminjaman[] {
  const out: Peminjaman[] = [];
  for (const l of barisData(teks)) {
    const k = pisahTab(l, 6);
    if (k.length < 6) continue;
    out.push({ idPinjam: atoi(k[0]), idBuku: atoi(k[1]), idAnggota: atoi(k[2]), tglPinjam: potong(k[3], 10),
      tglKembali: potong(k[4], 10), sudahKembali: atoi(k[5]) !== 0 });
  }
  return out;
}

export type JenisBerkas = "buku" | "anggota" | "pinjam";

export function kenaliBerkas(teks: string): JenisBerkas | null {
  const h = teks.replace(/^\uFEFF/, "").split("\n")[0]?.replace(/\r$/, "") ?? "";
  if (h.startsWith("idBuku\t")) return "buku";
  if (h.startsWith("idAnggota\t")) return "anggota";
  if (h.startsWith("idPinjam\t")) return "pinjam";
  return null;
}

/** Gabungkan hasil impor ke DB (bagian yang tidak diimpor tetap), lalu sinkronkan status buku. */
export function terapkanImpor(db: DB, bagian: Partial<{ buku: Buku[]; anggota: Anggota[]; pinjam: Peminjaman[] }>): DB {
  return sinkronkanStatusBuku({
    buku: bagian.buku ?? db.buku,
    anggota: bagian.anggota ?? db.anggota,
    pinjam: bagian.pinjam ?? db.pinjam,
  });
}
