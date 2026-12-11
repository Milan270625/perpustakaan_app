import { describe, expect, it } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  hariDariString, tanggalValid, dariJumlahHari, hariIni, dmyKeIso, isoKeDmy,
} from "../src/lib/dates";
import {
  hapusAnggota, hapusBuku, kembalikanBuku, pinjamBuku, tambahAnggota, tambahBuku, ubahBuku,
  cariBukuBerdasarkanJudul, sinkronkanStatusBuku,
} from "../src/lib/library";
import { hitungStatistik, laporanTeks } from "../src/lib/stats";
import { anggotaKeTsv, bukuKeTsv, kenaliBerkas, parseAnggota, parseBuku, parsePinjam, pinjamKeTsv, terapkanImpor } from "../src/lib/tsv";
import { dataContoh, dbKosong } from "../src/lib/demo";
import type { DB } from "../src/lib/types";

const must = (r: ReturnType<typeof tambahBuku>): DB => {
  if (!r.ok) throw new Error(r.message);
  return r.db;
};

describe("tanggal", () => {
  it("memvalidasi dd-mm-yyyy termasuk tahun kabisat", () => {
    expect(tanggalValid("29-02-2024")).toBe(true);
    expect(tanggalValid("29-02-2026")).toBe(false);
    expect(tanggalValid("29-02-1900")).toBe(false);
    expect(tanggalValid("29-02-2000")).toBe(true);
    expect(tanggalValid("31-04-2026")).toBe(false);
    expect(tanggalValid("1-1-2026")).toBe(false);
    expect(tanggalValid("2026-01-01")).toBe(false);
  });
  it("menghitung selisih hari seperti epoch 1970", () => {
    expect(hariDariString("01-01-1970")).toBe(0);
    expect(hariDariString("02-01-1970")).toBe(1);
    expect(hariDariString("01-03-2024") - hariDariString("28-02-2024")).toBe(2);
    expect(dariJumlahHari(hariDariString("09-12-2026"))).toBe("09-12-2026");
  });
  it("konversi ISO", () => {
    expect(dmyKeIso("09-12-2026")).toBe("2026-12-09");
    expect(isoKeDmy("2026-12-09")).toBe("09-12-2026");
    expect(isoKeDmy("2026-13-09")).toBe("");
  });
});

describe("aturan bisnis (sama dengan program C)", () => {
  const dasar = (): DB => {
    let db = dbKosong();
    db = must(tambahBuku(db, { idBuku: 1, judul: "A", penulis: "P", penerbit: "Q", tahun: 2000 }));
    db = must(tambahAnggota(db, { idAnggota: 1, nama: "N", alamat: "Al", telepon: "08" }));
    return db;
  };
  it("ID unik dan teks dibersihkan dari tab", () => {
    const db = dasar();
    expect(tambahBuku(db, { idBuku: 1, judul: "x", penulis: "y", penerbit: "z", tahun: 1 })).toMatchObject({ ok: false, message: "ID Buku sudah ada." });
    const b = must(tambahBuku(db, { idBuku: 2, judul: "Dua\tKata", penulis: "y", penerbit: "z", tahun: 1999 }));
    expect(b.buku[1].judul).toBe("Dua Kata");
  });
  it("pinjam dan kembali, status buku ikut berubah", () => {
    let db = dasar();
    db = must(pinjamBuku(db, { idPinjam: 1, idBuku: 1, idAnggota: 1, tglPinjam: "01-01-2026" }));
    expect(db.buku[0].sedangDipinjam).toBe(true);
    expect(pinjamBuku(db, { idPinjam: 2, idBuku: 1, idAnggota: 1, tglPinjam: "02-01-2026" })).toMatchObject({ ok: false, message: "Buku sedang dipinjam." });
    expect(kembalikanBuku(db, 1, "31-12-2025")).toMatchObject({ ok: false });
    db = must(kembalikanBuku(db, 1, "05-01-2026"));
    expect(db.buku[0].sedangDipinjam).toBe(false);
    expect(kembalikanBuku(db, 1, "06-01-2026")).toMatchObject({ ok: false });
  });
  it("tidak boleh menghapus buku dipinjam atau anggota yang masih meminjam", () => {
    let db = dasar();
    db = must(pinjamBuku(db, { idPinjam: 1, idBuku: 1, idAnggota: 1, tglPinjam: "01-01-2026" }));
    expect(hapusBuku(db, 1)).toMatchObject({ ok: false, message: "Tidak dapat dihapus: buku sedang dipinjam." });
    expect(hapusAnggota(db, 1)).toMatchObject({ ok: false });
    db = must(kembalikanBuku(db, 1, "02-01-2026"));
    expect(hapusBuku(db, 1).ok).toBe(true);
    expect(hapusAnggota(db, 1).ok).toBe(true);
  });
  it("ubah buku dan pencarian judul", () => {
    let db = dasar();
    db = must(ubahBuku(db, { idBuku: 1, judul: "Laskar Pelangi", penulis: "AH", penerbit: "BP", tahun: 2005 }));
    expect(cariBukuBerdasarkanJudul(db, "pelangi")).toHaveLength(1);
    expect(cariBukuBerdasarkanJudul(db, "zzz")).toHaveLength(0);
  });
});

describe("statistik dan TSV", () => {
  it("data contoh konsisten dan statistik masuk akal", () => {
    const db = dataContoh(new Date(2026, 11, 9));
    const s = hitungStatistik(db, hariIni(new Date(2026, 11, 9)));
    expect(s.totalBuku).toBe(9);
    expect(s.bukuDipinjam).toBe(4);
    expect(s.pinjamAktif).toBe(4);
    expect(s.pinjamSelesai).toBe(4);
    expect(s.aktifTerlambat).toBe(2); // 12 hari dan 9 hari
    expect(s.selesaiTerlambat).toBe(1); // 12 hari
    expect(s.bukuTerpopuler).toEqual({ judul: "Laskar Pelangi", kali: 3 });
  });
  it("round-trip TSV", () => {
    const db = dataContoh();
    const b = parseBuku(bukuKeTsv(db.buku));
    const a = parseAnggota(anggotaKeTsv(db.anggota));
    const p = parsePinjam(pinjamKeTsv(db.pinjam));
    expect(b).toEqual(db.buku);
    expect(a).toEqual(db.anggota);
    expect(p).toEqual(db.pinjam);
    expect(kenaliBerkas(bukuKeTsv([]))).toBe("buku");
    expect(kenaliBerkas("x\ty")).toBe(null);
  });
  it("impor menyamakan status buku dengan peminjaman aktif", () => {
    const db = dataContoh();
    const rusak = db.buku.map((b) => ({ ...b, sedangDipinjam: false }));
    const gabung = terapkanImpor(db, { buku: rusak });
    expect(gabung.buku.filter((b) => b.sedangDipinjam).length).toBe(sinkronkanStatusBuku(db).buku.filter((b) => b.sedangDipinjam).length);
  });
});

const adaGcc = spawnSync("gcc", ["--version"]).status === 0;
describe.skipIf(!adaGcc)("kesesuaian dengan program C (perpustakaan.c)", () => {
  it("laporan statistik web sama dengan laporan_statistik.txt dari program C", () => {
    const dir = mkdtempSync(join(tmpdir(), "perpus-"));
    execFileSync("gcc", ["-std=c11", "-o", join(dir, "perpus"), join(__dirname, "fixtures/perpustakaan.c")]);
    const db = dataContoh();
    writeFileSync(join(dir, "buku.tsv"), bukuKeTsv(db.buku));
    writeFileSync(join(dir, "anggota.tsv"), anggotaKeTsv(db.anggota));
    writeFileSync(join(dir, "peminjaman.tsv"), pinjamKeTsv(db.pinjam));
    const r = spawnSync(join(dir, "perpus"), [], { cwd: dir, input: "11\n0\n", encoding: "utf8" });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain(`Data dimuat: ${db.buku.length} buku, ${db.anggota.length} anggota, ${db.pinjam.length} peminjaman.`);
    const dariC = readFileSync(join(dir, "laporan_statistik.txt"), "utf8").replace(/^Dibuat pada : .*$/m, "Dibuat pada : X");
    const dariWeb = laporanTeks(db).replace(/^Dibuat pada : .*$/m, "Dibuat pada : X");
    expect(dariWeb).toBe(dariC);
  });
  it("berkas TSV hasil ekspor web dapat dimuat program C tanpa kehilangan data", () => {
    const dir = mkdtempSync(join(tmpdir(), "perpus-"));
    execFileSync("gcc", ["-std=c11", "-o", join(dir, "perpus"), join(__dirname, "fixtures/perpustakaan.c")]);
    const db = dataContoh();
    writeFileSync(join(dir, "buku.tsv"), bukuKeTsv(db.buku));
    writeFileSync(join(dir, "anggota.tsv"), anggotaKeTsv(db.anggota));
    writeFileSync(join(dir, "peminjaman.tsv"), pinjamKeTsv(db.pinjam));
    // C menambah buku baru lalu menyimpan ulang; web memuat hasilnya
    const input = ["1", "50", "Buku Dari C", "Penulis C", "Penerbit C", "2020", "0", ""].join("\n");
    spawnSync(join(dir, "perpus"), [], { cwd: dir, input, encoding: "utf8" });
    const buku = parseBuku(readFileSync(join(dir, "buku.tsv"), "utf8"));
    expect(buku).toHaveLength(db.buku.length + 1);
    expect(buku[buku.length - 1]).toMatchObject({ idBuku: 50, judul: "Buku Dari C", tahun: 2020, sedangDipinjam: false });
    expect(buku.slice(0, db.buku.length)).toEqual(db.buku);
  });
});
