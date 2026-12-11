# Pustaka — Aplikasi Perpustakaan Web

Versi web dari program C `perpustakaan.c` (folder `referensi/`): kelola **buku**, **anggota**, dan **peminjaman**,
lengkap dengan pencarian, pengembalian, keterlambatan (batas 7 hari), dan laporan statistik.
Tampilan responsif (ponsel sampai desktop), mode terang/gelap, dan siap di-host di **Vercel**.

## Fitur
| Menu | Isi |
|---|---|
| Beranda | Kartu statistik animasi, peminjaman yang perlu perhatian, terpopuler, aktivitas terbaru |
| Koleksi Buku | Tambah, ubah, hapus, cari judul, filter tersedia/dipinjam |
| Anggota | Tambah, ubah, hapus, cari nama/telepon |
| Peminjaman | Pinjam, kembalikan, tab Aktif / Terlambat / Riwayat / Semua |
| Laporan | Statistik yang sama dengan menu 11 program C, pratinjau + unduh `laporan_statistik.txt` |
| Data & Cadangan | Ekspor `buku.tsv`, `anggota.tsv`, `peminjaman.tsv`, laporan, atau semua dalam `.zip`; impor TSV; data contoh |

Aturan bisnis sama dengan program C: ID unik; buku yang sedang dipinjam tidak bisa dipinjam lagi atau dihapus;
anggota yang masih meminjam tidak bisa dihapus; tanggal `dd-mm-yyyy` divalidasi (termasuk tahun kabisat);
tanggal kembali tidak boleh sebelum tanggal pinjam; lama pinjam lebih dari 7 hari dianggap terlambat.

Perbedaan kecil dari program C: pencarian judul tidak peka huruf besar/kecil, dan tidak ada batas 100 data.

## Menjalankan di komputer
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # tes logika + kesesuaian dengan program C (butuh gcc, dilewati bila tidak ada)
npm run build      # hasil di folder dist/
```

## Deploy ke Vercel
**Cara 1 — lewat GitHub (disarankan)**
1. Unggah folder proyek ini ke repository GitHub.
2. Buka <https://vercel.com/new>, pilih repository tersebut, lalu **Import**.
3. Vercel mendeteksi **Vite** otomatis (`vercel.json` sudah menyertakan build command, output `dist`, dan rewrite SPA). Klik **Deploy**.

**Cara 2 — lewat CLI**
```bash
npm i -g vercel
vercel          # login lalu ikuti pertanyaan (preview)
vercel --prod   # rilis produksi
```

Tidak ada variabel lingkungan dan tidak ada server/database yang diperlukan.

## Penyimpanan data
Data disimpan di **localStorage** browser (per perangkat dan per browser). Untuk memindahkan data atau membuat
cadangan, gunakan menu **Data & Cadangan**. Format TSV sama persis dengan berkas program C, sehingga file hasil
ekspor bisa dimuat program C, dan file dari program C bisa diimpor ke aplikasi web.

## Teknologi
Vite, React 18, TypeScript, Tailwind CSS 3, Framer Motion, lucide-react. Font: Fraunces dan Plus Jakarta Sans
(dimuat dari Google Fonts, dengan font cadangan sistem bila offline).

## Desain & kredit 21st.dev
- **Tema warna** *Taranom Emerald Gold* (emerald + emas, mode terang dan gelap) dari 21st.dev, dipasang sebagai token CSS di `src/index.css`.
- **Komponen** *Animated Stat Cards* dari 21st.dev (`src/components/ui/animated-stat-cards.tsx`) untuk kartu statistik di Beranda.
- Komponen lain (sidebar, kartu buku, modal, dan sebagainya) dibuat khusus untuk proyek ini dengan mengikuti token tema tersebut.

## Struktur
```
src/lib/        logika murni: library.ts (aturan bisnis), stats.ts, tsv.ts, dates.ts, demo.ts, store.tsx
src/pages/      Beranda, Buku, Anggota, Peminjaman, Laporan, Data
src/components/ui/  primitives.tsx, animated-stat-cards.tsx
tests/          tes logika dan kesesuaian dengan program C
referensi/      perpustakaan.c (program asal)
```
