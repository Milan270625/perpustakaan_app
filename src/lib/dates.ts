/** Utilitas tanggal berformat dd-mm-yyyy (sama dengan program C). */

const MS_HARI = 86_400_000;

export const pad = (n: number, w = 2) => String(n).padStart(w, "0");

export function tanggalValid(t: string): boolean {
  if (!/^\d{2}-\d{2}-\d{4}$/.test(t)) return false;
  const hari = parseInt(t.slice(0, 2), 10);
  const bulan = parseInt(t.slice(3, 5), 10);
  const tahun = parseInt(t.slice(6, 10), 10);
  if (tahun < 1 || bulan < 1 || bulan > 12) return false;
  const kabisat = (tahun % 4 === 0 && tahun % 100 !== 0) || tahun % 400 === 0;
  const hariPerBulan = [31, kabisat ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return hari >= 1 && hari <= hariPerBulan[bulan - 1];
}

/** Jumlah hari sejak 01-01-1970 untuk tanggal dd-mm-yyyy. */
export function hariDariString(t: string): number {
  const hari = parseInt(t.slice(0, 2), 10);
  const bulan = parseInt(t.slice(3, 5), 10);
  const tahun = parseInt(t.slice(6, 10), 10);
  return Math.round(Date.UTC(tahun, bulan - 1, hari) / MS_HARI);
}

export function formatDMY(d: Date): string {
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

export const todayDMY = (now = new Date()) => formatDMY(now);

/** Hari ini (zona waktu lokal) sebagai jumlah hari sejak 1970. */
export function hariIni(now = new Date()): number {
  return Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / MS_HARI);
}

export function dariJumlahHari(h: number): string {
  const d = new Date(h * MS_HARI);
  return `${pad(d.getUTCDate())}-${pad(d.getUTCMonth() + 1)}-${d.getUTCFullYear()}`;
}

/** dd-mm-yyyy -> yyyy-mm-dd (untuk <input type="date">). */
export function dmyKeIso(t: string): string {
  return tanggalValid(t) ? `${t.slice(6, 10)}-${t.slice(3, 5)}-${t.slice(0, 2)}` : "";
}

/** yyyy-mm-dd -> dd-mm-yyyy ("" bila tidak valid). */
export function isoKeDmy(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const t = `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(0, 4)}`;
  return tanggalValid(t) ? t : "";
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "09-12-2026" -> "9 Des 2026". */
export function tanggalPendek(t: string): string {
  if (!tanggalValid(t)) return t;
  return `${parseInt(t.slice(0, 2), 10)} ${BULAN[parseInt(t.slice(3, 5), 10) - 1]} ${t.slice(6, 10)}`;
}
