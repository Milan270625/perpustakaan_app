import { BATAS_HARI_PINJAM, type DB } from "./types";
import { hariDariString, hariIni, pad } from "./dates";

export interface Statistik {
  totalBuku: number;
  bukuTersedia: number;
  bukuDipinjam: number;
  persenDipinjam: number | null;
  totalAnggota: number;
  anggotaMeminjam: number;
  anggotaTanpaPinjaman: number;
  totalPinjam: number;
  pinjamAktif: number;
  pinjamSelesai: number;
  rataLamaPinjam: number | null;
  batasHari: number;
  aktifTerlambat: number;
  selesaiTerlambat: number;
  bukuTerpopuler: { judul: string; kali: number } | null;
  anggotaTeraktif: { nama: string; kali: number } | null;
}

/** Perhitungan sama dengan tulisLaporan() pada program C. */
export function hitungStatistik(db: DB, hariSekarang = hariIni()): Statistik {
  let bukuDipinjam = 0, pinjamAktif = 0, pinjamSelesai = 0, aktifTerlambat = 0, selesaiTerlambat = 0, totalHari = 0;

  for (const b of db.buku) if (b.sedangDipinjam) bukuDipinjam++;

  for (const p of db.pinjam) {
    const awal = hariDariString(p.tglPinjam);
    if (p.sudahKembali) {
      const lama = hariDariString(p.tglKembali) - awal;
      pinjamSelesai++;
      totalHari += lama;
      if (lama > BATAS_HARI_PINJAM) selesaiTerlambat++;
    } else {
      pinjamAktif++;
      if (hariSekarang - awal > BATAS_HARI_PINJAM) aktifTerlambat++;
    }
  }

  const aktifAnggota = new Set(db.pinjam.filter((p) => !p.sudahKembali).map((p) => p.idAnggota));
  const anggotaMeminjam = db.anggota.filter((a) => aktifAnggota.has(a.idAnggota)).length;

  // Terpopuler: pertama yang mencapai nilai maksimum (perbandingan ">" seperti di C)
  let bukuTop: Statistik["bukuTerpopuler"] = null, maksBuku = 0;
  for (const b of db.buku) {
    const n = db.pinjam.filter((p) => p.idBuku === b.idBuku).length;
    if (n > maksBuku) { maksBuku = n; bukuTop = { judul: b.judul, kali: n }; }
  }
  let anggotaTop: Statistik["anggotaTeraktif"] = null, maksAnggota = 0;
  for (const a of db.anggota) {
    const n = db.pinjam.filter((p) => p.idAnggota === a.idAnggota).length;
    if (n > maksAnggota) { maksAnggota = n; anggotaTop = { nama: a.nama, kali: n }; }
  }

  return {
    totalBuku: db.buku.length,
    bukuTersedia: db.buku.length - bukuDipinjam,
    bukuDipinjam,
    persenDipinjam: db.buku.length > 0 ? (100 * bukuDipinjam) / db.buku.length : null,
    totalAnggota: db.anggota.length,
    anggotaMeminjam,
    anggotaTanpaPinjaman: db.anggota.length - anggotaMeminjam,
    totalPinjam: db.pinjam.length,
    pinjamAktif,
    pinjamSelesai,
    rataLamaPinjam: pinjamSelesai > 0 ? totalHari / pinjamSelesai : null,
    batasHari: BATAS_HARI_PINJAM,
    aktifTerlambat,
    selesaiTerlambat,
    bukuTerpopuler: bukuTop,
    anggotaTeraktif: anggotaTop,
  };
}

/** Teks laporan dengan format yang sama dengan laporan_statistik.txt dari program C. */
export function laporanTeks(db: DB, now = new Date()): string {
  const s = hitungStatistik(db, hariIni(now));
  const waktu = `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const L: string[] = [];
  L.push("", "===== LAPORAN STATISTIK PERPUSTAKAAN =====", `Dibuat pada : ${waktu}`);
  L.push("", "[Koleksi Buku]");
  L.push(`Total buku           : ${s.totalBuku}`);
  L.push(`Buku tersedia        : ${s.bukuTersedia}`);
  L.push(`Buku sedang dipinjam : ${s.bukuDipinjam}` + (s.persenDipinjam !== null ? ` (${s.persenDipinjam.toFixed(1)}%)` : ""));
  L.push("", "[Keanggotaan]");
  L.push(`Total anggota              : ${s.totalAnggota}`);
  L.push(`Anggota sedang meminjam    : ${s.anggotaMeminjam}`);
  L.push(`Anggota tanpa pinjaman     : ${s.anggotaTanpaPinjaman}`);
  L.push("", "[Peminjaman]");
  L.push(`Total transaksi peminjaman : ${s.totalPinjam}`);
  L.push(`Masih dipinjam             : ${s.pinjamAktif}`);
  L.push(`Sudah dikembalikan         : ${s.pinjamSelesai}`);
  L.push(`Rata-rata lama pinjam      : ${s.rataLamaPinjam !== null ? s.rataLamaPinjam.toFixed(1) + " hari" : "-"}`);
  L.push(`Batas waktu pinjam         : ${s.batasHari} hari`);
  L.push(`Terlambat (belum kembali)  : ${s.aktifTerlambat}`);
  L.push(`Terlambat (sudah kembali)  : ${s.selesaiTerlambat}`);
  L.push("", "[Terpopuler]");
  L.push(`Buku paling sering dipinjam : ${s.bukuTerpopuler ? `${s.bukuTerpopuler.judul} (${s.bukuTerpopuler.kali} kali)` : "-"}`);
  L.push(`Anggota paling aktif        : ${s.anggotaTeraktif ? `${s.anggotaTeraktif.nama} (${s.anggotaTeraktif.kali} kali)` : "-"}`);
  L.push("==========================================");
  return L.join("\n") + "\n";
}

/** Jumlah peminjaman aktif pada akhir tiap hari yang diminta (untuk sparkline). */
export function pinjamAktifPadaHari(db: DB, hari: number): number {
  return db.pinjam.filter((p) => {
    const awal = hariDariString(p.tglPinjam);
    if (awal > hari) return false;
    return !p.sudahKembali || hariDariString(p.tglKembali) > hari;
  }).length;
}
