import type { DB } from "./types";
import { dariJumlahHari, hariIni } from "./dates";
import { sinkronkanStatusBuku } from "./library";

/** Data contoh. Tanggal dibuat relatif terhadap hari ini agar contoh keterlambatan selalu terlihat. */
export function dataContoh(now = new Date()): DB {
  const h = hariIni(now);
  const t = (mundur: number) => dariJumlahHari(h - mundur);

  const db: DB = {
    buku: [
      { idBuku: 1, judul: "Laskar Pelangi", penulis: "Andrea Hirata", penerbit: "Bentang Pustaka", tahun: 2005, sedangDipinjam: false },
      { idBuku: 2, judul: "Bumi Manusia", penulis: "Pramoedya Ananta Toer", penerbit: "Hasta Mitra", tahun: 1980, sedangDipinjam: false },
      { idBuku: 3, judul: "Negeri 5 Menara", penulis: "A. Fuadi", penerbit: "Gramedia Pustaka Utama", tahun: 2009, sedangDipinjam: false },
      { idBuku: 4, judul: "Filosofi Teras", penulis: "Henry Manampiring", penerbit: "Penerbit Buku Kompas", tahun: 2018, sedangDipinjam: false },
      { idBuku: 5, judul: "Pulang", penulis: "Leila S. Chudori", penerbit: "Kepustakaan Populer Gramedia", tahun: 2012, sedangDipinjam: false },
      { idBuku: 6, judul: "Sang Pemimpi", penulis: "Andrea Hirata", penerbit: "Bentang Pustaka", tahun: 2006, sedangDipinjam: false },
      { idBuku: 7, judul: "Perahu Kertas", penulis: "Dee Lestari", penerbit: "Bentang Pustaka", tahun: 2009, sedangDipinjam: false },
      { idBuku: 8, judul: "Ronggeng Dukuh Paruk", penulis: "Ahmad Tohari", penerbit: "Gramedia Pustaka Utama", tahun: 1982, sedangDipinjam: false },
      { idBuku: 9, judul: "Dunia Sophie", penulis: "Jostein Gaarder", penerbit: "Mizan", tahun: 1996, sedangDipinjam: false },
    ],
    anggota: [
      { idAnggota: 1, nama: "Aisyah Putri", alamat: "Jl. Melati No. 12, Padang", telepon: "081234560001" },
      { idAnggota: 2, nama: "Rizky Pratama", alamat: "Jl. Sudirman No. 45, Bukittinggi", telepon: "081234560002" },
      { idAnggota: 3, nama: "Nadia Salsabila", alamat: "Komp. Griya Asri B3, Padang", telepon: "081234560003" },
      { idAnggota: 4, nama: "Fajar Ramadhan", alamat: "Jl. Veteran No. 7, Payakumbuh", telepon: "081234560004" },
      { idAnggota: 5, nama: "Salsa Maharani", alamat: "Jl. Pahlawan No. 21, Solok", telepon: "081234560005" },
    ],
    pinjam: [
      { idPinjam: 1, idBuku: 1, idAnggota: 1, tglPinjam: t(40), tglKembali: t(34), sudahKembali: true },
      { idPinjam: 2, idBuku: 2, idAnggota: 2, tglPinjam: t(33), tglKembali: t(21), sudahKembali: true },
      { idPinjam: 3, idBuku: 1, idAnggota: 3, tglPinjam: t(27), tglKembali: t(22), sudahKembali: true },
      { idPinjam: 4, idBuku: 4, idAnggota: 1, tglPinjam: t(16), tglKembali: t(11), sudahKembali: true },
      { idPinjam: 5, idBuku: 3, idAnggota: 4, tglPinjam: t(12), tglKembali: "-", sudahKembali: false },
      { idPinjam: 6, idBuku: 5, idAnggota: 2, tglPinjam: t(6), tglKembali: "-", sudahKembali: false },
      { idPinjam: 7, idBuku: 7, idAnggota: 1, tglPinjam: t(2), tglKembali: "-", sudahKembali: false },
      { idPinjam: 8, idBuku: 1, idAnggota: 5, tglPinjam: t(9), tglKembali: "-", sudahKembali: false },
    ],
  };
  return sinkronkanStatusBuku(db);
}

export const dbKosong = (): DB => ({ buku: [], anggota: [], pinjam: [] });
