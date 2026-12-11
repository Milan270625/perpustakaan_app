import { BATAS_HARI_PINJAM, type Anggota, type Buku, type DB, type Peminjaman, type Result } from "./types";
import { hariDariString, tanggalValid } from "./dates";

/* ---------- utilitas ---------- */

/** Seperti bacaBaris() di C: tab/CR/LF diganti spasi agar tidak merusak TSV; wajib tidak kosong. */
export function bersihkanTeks(s: string): string {
  return s.replace(/[\t\r\n]+/g, " ").trim();
}

const ok = (db: DB, message: string): Result => ({ ok: true, db, message });
const gagal = (message: string): Result => ({ ok: false, message });

export const LIMIT = { judul: 99, penulis: 99, penerbit: 99, nama: 99, alamat: 199, telepon: 14 } as const;

export const cariIndexBuku = (db: DB, id: number) => db.buku.findIndex((b) => b.idBuku === id);
export const cariIndexAnggota = (db: DB, id: number) => db.anggota.findIndex((a) => a.idAnggota === id);
export const cariIndexPinjam = (db: DB, id: number) => db.pinjam.findIndex((p) => p.idPinjam === id);

export const idBerikutnya = (ids: number[]) => (ids.length ? Math.max(...ids) + 1 : 1);

/** Menyamakan status buku dengan data peminjaman aktif (sinkronkanStatusBuku di C). */
export function sinkronkanStatusBuku(db: DB): DB {
  const dipinjam = new Set(db.pinjam.filter((p) => !p.sudahKembali).map((p) => p.idBuku));
  return { ...db, buku: db.buku.map((b) => ({ ...b, sedangDipinjam: dipinjam.has(b.idBuku) })) };
}

/* ---------- Buku ---------- */

export interface InputBuku {
  idBuku: number;
  judul: string;
  penulis: string;
  penerbit: string;
  tahun: number;
}

function cekBuku(i: InputBuku): string | null {
  if (!Number.isInteger(i.idBuku) || i.idBuku < 1) return "ID Buku harus berupa angka bulat positif.";
  const judul = bersihkanTeks(i.judul), penulis = bersihkanTeks(i.penulis), penerbit = bersihkanTeks(i.penerbit);
  if (!judul || !penulis || !penerbit) return "Judul, penulis, dan penerbit tidak boleh kosong.";
  if (judul.length > LIMIT.judul || penulis.length > LIMIT.penulis || penerbit.length > LIMIT.penerbit)
    return "Teks terlalu panjang (maksimal 99 karakter).";
  if (!Number.isInteger(i.tahun) || i.tahun < 1 || i.tahun > 9999) return "Tahun terbit harus berupa angka (1-9999).";
  return null;
}

export function tambahBuku(db: DB, i: InputBuku): Result {
  const err = cekBuku(i);
  if (err) return gagal(err);
  if (cariIndexBuku(db, i.idBuku) !== -1) return gagal("ID Buku sudah ada.");
  const b: Buku = { idBuku: i.idBuku, judul: bersihkanTeks(i.judul), penulis: bersihkanTeks(i.penulis),
    penerbit: bersihkanTeks(i.penerbit), tahun: i.tahun, sedangDipinjam: false };
  return ok({ ...db, buku: [...db.buku, b] }, "Buku berhasil ditambahkan!");
}

export function ubahBuku(db: DB, i: InputBuku): Result {
  const idx = cariIndexBuku(db, i.idBuku);
  if (idx === -1) return gagal("ID Buku tidak ditemukan.");
  const err = cekBuku(i);
  if (err) return gagal(err);
  const lama = db.buku[idx];
  const baru: Buku = { ...lama, judul: bersihkanTeks(i.judul), penulis: bersihkanTeks(i.penulis),
    penerbit: bersihkanTeks(i.penerbit), tahun: i.tahun };
  return ok({ ...db, buku: db.buku.map((b, k) => (k === idx ? baru : b)) }, "Buku berhasil diubah!");
}

export function hapusBuku(db: DB, id: number): Result {
  const idx = cariIndexBuku(db, id);
  if (idx === -1) return gagal("ID Buku tidak ditemukan.");
  if (db.buku[idx].sedangDipinjam) return gagal("Tidak dapat dihapus: buku sedang dipinjam.");
  return ok({ ...db, buku: db.buku.filter((_, k) => k !== idx) }, "Buku berhasil dihapus!");
}

/* ---------- Anggota ---------- */

export interface InputAnggota {
  idAnggota: number;
  nama: string;
  alamat: string;
  telepon: string;
}

function cekAnggota(i: InputAnggota): string | null {
  if (!Number.isInteger(i.idAnggota) || i.idAnggota < 1) return "ID Anggota harus berupa angka bulat positif.";
  const nama = bersihkanTeks(i.nama), alamat = bersihkanTeks(i.alamat), telepon = bersihkanTeks(i.telepon);
  if (!nama || !alamat || !telepon) return "Nama, alamat, dan telepon tidak boleh kosong.";
  if (nama.length > LIMIT.nama || alamat.length > LIMIT.alamat) return "Teks terlalu panjang.";
  if (telepon.length > LIMIT.telepon) return "Nomor telepon maksimal 14 karakter.";
  return null;
}

export function tambahAnggota(db: DB, i: InputAnggota): Result {
  const err = cekAnggota(i);
  if (err) return gagal(err);
  if (cariIndexAnggota(db, i.idAnggota) !== -1) return gagal("ID Anggota sudah ada.");
  const a: Anggota = { idAnggota: i.idAnggota, nama: bersihkanTeks(i.nama), alamat: bersihkanTeks(i.alamat),
    telepon: bersihkanTeks(i.telepon) };
  return ok({ ...db, anggota: [...db.anggota, a] }, "Anggota berhasil ditambahkan!");
}

export function ubahAnggota(db: DB, i: InputAnggota): Result {
  const idx = cariIndexAnggota(db, i.idAnggota);
  if (idx === -1) return gagal("ID Anggota tidak ditemukan.");
  const err = cekAnggota(i);
  if (err) return gagal(err);
  const baru: Anggota = { idAnggota: i.idAnggota, nama: bersihkanTeks(i.nama), alamat: bersihkanTeks(i.alamat),
    telepon: bersihkanTeks(i.telepon) };
  return ok({ ...db, anggota: db.anggota.map((a, k) => (k === idx ? baru : a)) }, "Anggota berhasil diubah!");
}

export function hapusAnggota(db: DB, id: number): Result {
  if (cariIndexAnggota(db, id) === -1) return gagal("ID Anggota tidak ditemukan.");
  if (db.pinjam.some((p) => p.idAnggota === id && !p.sudahKembali))
    return gagal("Tidak dapat dihapus: anggota masih memiliki buku yang dipinjam.");
  return ok({ ...db, anggota: db.anggota.filter((a) => a.idAnggota !== id) }, "Anggota berhasil dihapus!");
}

/* ---------- Peminjaman ---------- */

export interface InputPinjam {
  idPinjam: number;
  idBuku: number;
  idAnggota: number;
  tglPinjam: string; // dd-mm-yyyy
}

export function pinjamBuku(db: DB, i: InputPinjam): Result {
  if (!Number.isInteger(i.idPinjam) || i.idPinjam < 1) return gagal("ID Peminjaman harus berupa angka bulat positif.");
  if (cariIndexPinjam(db, i.idPinjam) !== -1) return gagal("ID Peminjaman sudah ada.");
  const iBuku = cariIndexBuku(db, i.idBuku);
  if (iBuku === -1) return gagal("ID Buku tidak ditemukan.");
  if (db.buku[iBuku].sedangDipinjam) return gagal("Buku sedang dipinjam.");
  const iAnggota = cariIndexAnggota(db, i.idAnggota);
  if (iAnggota === -1) return gagal("ID Anggota tidak ditemukan.");
  if (!tanggalValid(i.tglPinjam)) return gagal("Tanggal tidak valid, gunakan format dd-mm-yyyy.");

  const p: Peminjaman = { idPinjam: i.idPinjam, idBuku: i.idBuku, idAnggota: i.idAnggota,
    tglPinjam: i.tglPinjam, tglKembali: "-", sudahKembali: false };
  const buku = db.buku.map((b, k) => (k === iBuku ? { ...b, sedangDipinjam: true } : b));
  return ok({ ...db, buku, pinjam: [...db.pinjam, p] },
    `Buku "${db.buku[iBuku].judul}" berhasil dipinjam oleh ${db.anggota[iAnggota].nama}!`);
}

export function kembalikanBuku(db: DB, idPinjam: number, tglKembali: string): Result {
  const idx = cariIndexPinjam(db, idPinjam);
  if (idx === -1) return gagal("ID Peminjaman tidak ditemukan.");
  const p = db.pinjam[idx];
  if (p.sudahKembali) return gagal(`Peminjaman ini sudah dikembalikan pada ${p.tglKembali}.`);
  if (!tanggalValid(tglKembali)) return gagal("Tanggal tidak valid, gunakan format dd-mm-yyyy.");
  if (hariDariString(tglKembali) < hariDariString(p.tglPinjam))
    return gagal(`Tanggal kembali tidak boleh sebelum tanggal pinjam (${p.tglPinjam}).`);
  const pinjam = db.pinjam.map((x, k) => (k === idx ? { ...x, tglKembali, sudahKembali: true } : x));
  const buku = db.buku.map((b) => (b.idBuku === p.idBuku ? { ...b, sedangDipinjam: false } : b));
  return ok({ ...db, buku, pinjam }, "Buku berhasil dikembalikan!");
}

/* ---------- Pencarian ---------- */

/** Pencarian judul (tidak peka huruf besar/kecil; program C memakai strstr yang peka huruf). */
export function cariBukuBerdasarkanJudul(db: DB, kataKunci: string): Buku[] {
  const k = kataKunci.trim().toLowerCase();
  if (!k) return db.buku;
  return db.buku.filter((b) => b.judul.toLowerCase().includes(k));
}

export const lamaPinjam = (p: Peminjaman, hariSekarang: number) =>
  (p.sudahKembali ? hariDariString(p.tglKembali) : hariSekarang) - hariDariString(p.tglPinjam);

export const terlambat = (p: Peminjaman, hariSekarang: number) => lamaPinjam(p, hariSekarang) > BATAS_HARI_PINJAM;
