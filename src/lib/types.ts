/** Struktur data mengikuti perpustakaan.c (Buku, Anggota, Peminjaman). */
export interface Buku {
  idBuku: number;
  judul: string;
  penulis: string;
  penerbit: string;
  tahun: number;
  sedangDipinjam: boolean;
}

export interface Anggota {
  idAnggota: number;
  nama: string;
  alamat: string;
  telepon: string;
}

export interface Peminjaman {
  idPinjam: number;
  idBuku: number;
  idAnggota: number;
  /** dd-mm-yyyy */
  tglPinjam: string;
  /** dd-mm-yyyy atau "-" bila belum kembali */
  tglKembali: string;
  sudahKembali: boolean;
}

export interface DB {
  buku: Buku[];
  anggota: Anggota[];
  pinjam: Peminjaman[];
}

export type Result = { ok: true; db: DB; message: string } | { ok: false; message: string };

export const BATAS_HARI_PINJAM = 7; // lebih dari ini dianggap terlambat (sama dengan program C)
