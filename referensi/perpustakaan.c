/*
 * Sistem Manajemen Perpustakaan Sederhana
 * - Seluruh data (CRUD) disimpan ke file TSV (Tab-Separated Values):
 *     buku.tsv, anggota.tsv, peminjaman.tsv
 * - Laporan statistik dibuat otomatis (menu 11 dan saat program keluar)
 *   dan disimpan ke laporan_statistik.txt
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdbool.h>
#include <time.h>

#define MAKS_BUKU 100
#define MAKS_ANGGOTA 100
#define MAKS_PINJAM 100

#define FILE_BUKU "buku.tsv"
#define FILE_ANGGOTA "anggota.tsv"
#define FILE_PEMINJAMAN "peminjaman.tsv"
#define FILE_LAPORAN "laporan_statistik.txt"

#define UKURAN_BARIS 1024
#define BATAS_HARI_PINJAM 7   /* lebih dari ini dianggap terlambat */

typedef struct {
    int idBuku;
    char judul[100];
    char penulis[100];
    char penerbit[100];
    int tahun;
    bool sedangDipinjam;
} Buku;

typedef struct {
    int idAnggota;
    char nama[100];
    char alamat[200];
    char telepon[15];
} Anggota;

typedef struct {
    int idPinjam;
    int idBuku;
    int idAnggota;
    char tglPinjam[11];    /* dd-mm-yyyy */
    char tglKembali[11];   /* dd-mm-yyyy atau "-" jika belum kembali */
    bool sudahKembali;
} Peminjaman;

Buku daftarBuku[MAKS_BUKU];
Anggota daftarAnggota[MAKS_ANGGOTA];
Peminjaman daftarPinjam[MAKS_PINJAM];
int jumlahBuku = 0, jumlahAnggota = 0, jumlahPinjam = 0;


/* ===================== UTILITAS INPUT ===================== */

void bersihkanInput() {
    int c;
    while ((c = getchar()) != '\n' && c != EOF);
}

int bacaInteger(const char *pesan) {
    int x, r;
    printf("%s", pesan);
    while ((r = scanf("%d", &x)) != 1) {
        if (r == EOF) exit(0);
        bersihkanInput();
        printf("Input harus berupa angka. %s", pesan);
    }
    bersihkanInput();
    return x;
}

/* Membaca satu baris teks tidak kosong. Tab diganti spasi supaya
   tidak merusak format TSV. */
void bacaBaris(const char *pesan, char *buf, int ukuran) {
    do {
        printf("%s", pesan);
        if (fgets(buf, ukuran, stdin) == NULL) exit(0);
        size_t panjang = strlen(buf);
        if (panjang > 0 && buf[panjang - 1] == '\n')
            buf[panjang - 1] = '\0';
        else
            bersihkanInput();
        for (size_t i = 0; buf[i] != '\0'; i++)
            if (buf[i] == '\t' || buf[i] == '\r') buf[i] = ' ';
    } while (buf[0] == '\0');
}


/* ===================== UTILITAS TANGGAL ===================== */

bool tanggalValid(const char *t) {
    if (strlen(t) != 10 || t[2] != '-' || t[5] != '-') return false;
    for (int i = 0; i < 10; i++)
        if (i != 2 && i != 5 && (t[i] < '0' || t[i] > '9')) return false;

    int hari = atoi(t);
    int bulan = atoi(t + 3);
    int tahun = atoi(t + 6);
    int hariPerBulan[] = {31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};

    if (tahun < 1 || bulan < 1 || bulan > 12) return false;
    if ((tahun % 4 == 0 && tahun % 100 != 0) || tahun % 400 == 0)
        hariPerBulan[1] = 29;
    return hari >= 1 && hari <= hariPerBulan[bulan - 1];
}

/* Mengubah tanggal menjadi jumlah hari sejak 01-01-1970 */
long hariDariTanggal(int hari, int bulan, int tahun) {
    tahun -= bulan <= 2;
    long era = (tahun >= 0 ? tahun : tahun - 399) / 400;
    long yoe = tahun - era * 400;
    long doy = (153 * (bulan + (bulan > 2 ? -3 : 9)) + 2) / 5 + hari - 1;
    long doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    return era * 146097 + doe - 719468;
}

long hariDariString(const char *t) {
    return hariDariTanggal(atoi(t), atoi(t + 3), atoi(t + 6));
}

long hariIni() {
    time_t sekarang = time(NULL);
    struct tm *w = localtime(&sekarang);
    return hariDariTanggal(w->tm_mday, w->tm_mon + 1, w->tm_year + 1900);
}

void bacaTanggal(const char *pesan, char *buf) {
    char temp[100];
    while (1) {
        bacaBaris(pesan, temp, sizeof(temp));
        if (tanggalValid(temp)) {
            strcpy(buf, temp);
            return;
        }
        printf("Tanggal tidak valid, gunakan format dd-mm-yyyy.\n");
    }
}


/* ===================== PENCARIAN ===================== */

int cariIndexBuku(int idBuku) {
    for (int i = 0; i < jumlahBuku; i++)
        if (daftarBuku[i].idBuku == idBuku) return i;
    return -1;
}

int cariIndexAnggota(int idAnggota) {
    for (int i = 0; i < jumlahAnggota; i++)
        if (daftarAnggota[i].idAnggota == idAnggota) return i;
    return -1;
}

int cariIndexPinjam(int idPinjam) {
    for (int i = 0; i < jumlahPinjam; i++)
        if (daftarPinjam[i].idPinjam == idPinjam) return i;
    return -1;
}


/* ===================== PENYIMPANAN TSV ===================== */

void hapusAkhirBaris(char *s) {
    size_t n = strlen(s);
    while (n > 0 && (s[n - 1] == '\n' || s[n - 1] == '\r'))
        s[--n] = '\0';
}

/* Memecah baris berdasarkan tab. Mengembalikan jumlah kolom. */
int pisahTab(char *baris, char *kolom[], int maks) {
    int n = 0;
    char *p = baris;
    while (n < maks) {
        kolom[n++] = p;
        p = strchr(p, '\t');
        if (p == NULL) break;
        *p++ = '\0';
    }
    return n;
}

void salinAman(char *tujuan, const char *sumber, size_t ukuran) {
    strncpy(tujuan, sumber, ukuran - 1);
    tujuan[ukuran - 1] = '\0';
}

void simpanBuku() {
    FILE *f = fopen(FILE_BUKU, "w");
    if (f == NULL) {
        printf("Gagal menyimpan ke %s.\n", FILE_BUKU);
        return;
    }
    fprintf(f, "idBuku\tjudul\tpenulis\tpenerbit\ttahun\tsedangDipinjam\n");
    for (int i = 0; i < jumlahBuku; i++)
        fprintf(f, "%d\t%s\t%s\t%s\t%d\t%d\n",
                daftarBuku[i].idBuku, daftarBuku[i].judul,
                daftarBuku[i].penulis, daftarBuku[i].penerbit,
                daftarBuku[i].tahun, daftarBuku[i].sedangDipinjam ? 1 : 0);
    fclose(f);
}

void simpanAnggota() {
    FILE *f = fopen(FILE_ANGGOTA, "w");
    if (f == NULL) {
        printf("Gagal menyimpan ke %s.\n", FILE_ANGGOTA);
        return;
    }
    fprintf(f, "idAnggota\tnama\talamat\ttelepon\n");
    for (int i = 0; i < jumlahAnggota; i++)
        fprintf(f, "%d\t%s\t%s\t%s\n",
                daftarAnggota[i].idAnggota, daftarAnggota[i].nama,
                daftarAnggota[i].alamat, daftarAnggota[i].telepon);
    fclose(f);
}

void simpanPeminjaman() {
    FILE *f = fopen(FILE_PEMINJAMAN, "w");
    if (f == NULL) {
        printf("Gagal menyimpan ke %s.\n", FILE_PEMINJAMAN);
        return;
    }
    fprintf(f, "idPinjam\tidBuku\tidAnggota\ttglPinjam\ttglKembali\tsudahKembali\n");
    for (int i = 0; i < jumlahPinjam; i++)
        fprintf(f, "%d\t%d\t%d\t%s\t%s\t%d\n",
                daftarPinjam[i].idPinjam, daftarPinjam[i].idBuku,
                daftarPinjam[i].idAnggota, daftarPinjam[i].tglPinjam,
                daftarPinjam[i].tglKembali,
                daftarPinjam[i].sudahKembali ? 1 : 0);
    fclose(f);
}

void muatBuku() {
    FILE *f = fopen(FILE_BUKU, "r");
    char baris[UKURAN_BARIS];
    char *kol[6];
    if (f == NULL) return;                       /* file belum ada */
    if (fgets(baris, sizeof(baris), f) == NULL) { fclose(f); return; } /* header */
    while (jumlahBuku < MAKS_BUKU && fgets(baris, sizeof(baris), f) != NULL) {
        hapusAkhirBaris(baris);
        if (pisahTab(baris, kol, 6) < 6) continue;
        Buku *b = &daftarBuku[jumlahBuku];
        b->idBuku = atoi(kol[0]);
        salinAman(b->judul, kol[1], sizeof(b->judul));
        salinAman(b->penulis, kol[2], sizeof(b->penulis));
        salinAman(b->penerbit, kol[3], sizeof(b->penerbit));
        b->tahun = atoi(kol[4]);
        b->sedangDipinjam = atoi(kol[5]) != 0;
        jumlahBuku++;
    }
    fclose(f);
}

void muatAnggota() {
    FILE *f = fopen(FILE_ANGGOTA, "r");
    char baris[UKURAN_BARIS];
    char *kol[4];
    if (f == NULL) return;
    if (fgets(baris, sizeof(baris), f) == NULL) { fclose(f); return; }
    while (jumlahAnggota < MAKS_ANGGOTA && fgets(baris, sizeof(baris), f) != NULL) {
        hapusAkhirBaris(baris);
        if (pisahTab(baris, kol, 4) < 4) continue;
        Anggota *a = &daftarAnggota[jumlahAnggota];
        a->idAnggota = atoi(kol[0]);
        salinAman(a->nama, kol[1], sizeof(a->nama));
        salinAman(a->alamat, kol[2], sizeof(a->alamat));
        salinAman(a->telepon, kol[3], sizeof(a->telepon));
        jumlahAnggota++;
    }
    fclose(f);
}

void muatPeminjaman() {
    FILE *f = fopen(FILE_PEMINJAMAN, "r");
    char baris[UKURAN_BARIS];
    char *kol[6];
    if (f == NULL) return;
    if (fgets(baris, sizeof(baris), f) == NULL) { fclose(f); return; }
    while (jumlahPinjam < MAKS_PINJAM && fgets(baris, sizeof(baris), f) != NULL) {
        hapusAkhirBaris(baris);
        if (pisahTab(baris, kol, 6) < 6) continue;
        Peminjaman *p = &daftarPinjam[jumlahPinjam];
        p->idPinjam = atoi(kol[0]);
        p->idBuku = atoi(kol[1]);
        p->idAnggota = atoi(kol[2]);
        salinAman(p->tglPinjam, kol[3], sizeof(p->tglPinjam));
        salinAman(p->tglKembali, kol[4], sizeof(p->tglKembali));
        p->sudahKembali = atoi(kol[5]) != 0;
        jumlahPinjam++;
    }
    fclose(f);
}

/* Menyamakan status buku dengan data peminjaman aktif */
void sinkronkanStatusBuku() {
    for (int i = 0; i < jumlahBuku; i++) daftarBuku[i].sedangDipinjam = false;
    for (int i = 0; i < jumlahPinjam; i++) {
        if (daftarPinjam[i].sudahKembali) continue;
        int idx = cariIndexBuku(daftarPinjam[i].idBuku);
        if (idx != -1) daftarBuku[idx].sedangDipinjam = true;
    }
}

void muatSemuaData() {
    muatBuku();
    muatAnggota();
    muatPeminjaman();
    sinkronkanStatusBuku();
    printf("Data dimuat: %d buku, %d anggota, %d peminjaman.\n",
           jumlahBuku, jumlahAnggota, jumlahPinjam);
}


/* ===================== CRUD BUKU ===================== */

void tambahBuku() {
    if (jumlahBuku >= MAKS_BUKU) {
        printf("Penyimpanan buku sudah penuh.\n");
        return;
    }
    int id = bacaInteger("Masukkan ID Buku: ");
    if (cariIndexBuku(id) != -1) {
        printf("ID Buku sudah ada.\n");
        return;
    }
    Buku *b = &daftarBuku[jumlahBuku];
    b->idBuku = id;
    bacaBaris("Masukkan Judul: ", b->judul, sizeof(b->judul));
    bacaBaris("Masukkan Penulis: ", b->penulis, sizeof(b->penulis));
    bacaBaris("Masukkan Penerbit: ", b->penerbit, sizeof(b->penerbit));
    b->tahun = bacaInteger("Masukkan Tahun Terbit: ");
    b->sedangDipinjam = false;
    jumlahBuku++;
    simpanBuku();
    printf("Buku berhasil ditambahkan!\n");
}

void tampilkanSemuaBuku() {
    if (jumlahBuku == 0) {
        printf("Belum ada data buku.\n");
        return;
    }
    printf("\nDaftar Buku:\n");
    for (int i = 0; i < jumlahBuku; i++) {
        printf("\nID Buku  : %d\n", daftarBuku[i].idBuku);
        printf("Judul    : %s\n", daftarBuku[i].judul);
        printf("Penulis  : %s\n", daftarBuku[i].penulis);
        printf("Penerbit : %s\n", daftarBuku[i].penerbit);
        printf("Tahun    : %d\n", daftarBuku[i].tahun);
        printf("Status   : %s\n", daftarBuku[i].sedangDipinjam ? "Dipinjam" : "Tersedia");
    }
}

void ubahBuku() {
    int idx = cariIndexBuku(bacaInteger("Masukkan ID Buku yang diubah: "));
    if (idx == -1) {
        printf("ID Buku tidak ditemukan.\n");
        return;
    }
    Buku *b = &daftarBuku[idx];
    bacaBaris("Masukkan Judul baru: ", b->judul, sizeof(b->judul));
    bacaBaris("Masukkan Penulis baru: ", b->penulis, sizeof(b->penulis));
    bacaBaris("Masukkan Penerbit baru: ", b->penerbit, sizeof(b->penerbit));
    b->tahun = bacaInteger("Masukkan Tahun Terbit baru: ");
    simpanBuku();
    printf("Buku berhasil diubah!\n");
}

void hapusBuku() {
    int idx = cariIndexBuku(bacaInteger("Masukkan ID Buku yang dihapus: "));
    if (idx == -1) {
        printf("ID Buku tidak ditemukan.\n");
        return;
    }
    if (daftarBuku[idx].sedangDipinjam) {
        printf("Tidak dapat dihapus: buku sedang dipinjam.\n");
        return;
    }
    for (int j = idx; j < jumlahBuku - 1; j++)
        daftarBuku[j] = daftarBuku[j + 1];
    jumlahBuku--;
    simpanBuku();
    printf("Buku berhasil dihapus!\n");
}


/* ===================== CRUD ANGGOTA ===================== */

void tambahAnggota() {
    if (jumlahAnggota >= MAKS_ANGGOTA) {
        printf("Penyimpanan anggota sudah penuh.\n");
        return;
    }
    int id = bacaInteger("Masukkan ID Anggota: ");
    if (cariIndexAnggota(id) != -1) {
        printf("ID Anggota sudah ada.\n");
        return;
    }
    Anggota *a = &daftarAnggota[jumlahAnggota];
    a->idAnggota = id;
    bacaBaris("Masukkan Nama: ", a->nama, sizeof(a->nama));
    bacaBaris("Masukkan Alamat: ", a->alamat, sizeof(a->alamat));
    bacaBaris("Masukkan Telepon: ", a->telepon, sizeof(a->telepon));
    jumlahAnggota++;
    simpanAnggota();
    printf("Anggota berhasil ditambahkan!\n");
}

void tampilkanSemuaAnggota() {
    if (jumlahAnggota == 0) {
        printf("Belum ada data anggota.\n");
        return;
    }
    printf("\nDaftar Anggota:\n");
    for (int i = 0; i < jumlahAnggota; i++) {
        printf("\nID Anggota: %d\n", daftarAnggota[i].idAnggota);
        printf("Nama      : %s\n", daftarAnggota[i].nama);
        printf("Alamat    : %s\n", daftarAnggota[i].alamat);
        printf("Telepon   : %s\n", daftarAnggota[i].telepon);
    }
}

void ubahAnggota() {
    int idx = cariIndexAnggota(bacaInteger("Masukkan ID Anggota yang diubah: "));
    if (idx == -1) {
        printf("ID Anggota tidak ditemukan.\n");
        return;
    }
    Anggota *a = &daftarAnggota[idx];
    bacaBaris("Masukkan Nama baru: ", a->nama, sizeof(a->nama));
    bacaBaris("Masukkan Alamat baru: ", a->alamat, sizeof(a->alamat));
    bacaBaris("Masukkan Telepon baru: ", a->telepon, sizeof(a->telepon));
    simpanAnggota();
    printf("Anggota berhasil diubah!\n");
}

void hapusAnggota() {
    int id = bacaInteger("Masukkan ID Anggota yang dihapus: ");
    int idx = cariIndexAnggota(id);
    if (idx == -1) {
        printf("ID Anggota tidak ditemukan.\n");
        return;
    }
    for (int i = 0; i < jumlahPinjam; i++) {
        if (daftarPinjam[i].idAnggota == id && !daftarPinjam[i].sudahKembali) {
            printf("Tidak dapat dihapus: anggota masih memiliki buku yang dipinjam.\n");
            return;
        }
    }
    for (int j = idx; j < jumlahAnggota - 1; j++)
        daftarAnggota[j] = daftarAnggota[j + 1];
    jumlahAnggota--;
    simpanAnggota();
    printf("Anggota berhasil dihapus!\n");
}


/* ===================== PEMINJAMAN ===================== */

void pinjamBuku() {
    if (jumlahPinjam >= MAKS_PINJAM) {
        printf("Penyimpanan peminjaman sudah penuh.\n");
        return;
    }
    int idPinjam = bacaInteger("Masukkan ID Peminjaman: ");
    if (cariIndexPinjam(idPinjam) != -1) {
        printf("ID Peminjaman sudah ada.\n");
        return;
    }
    int iBuku = cariIndexBuku(bacaInteger("Masukkan ID Buku: "));
    if (iBuku == -1) {
        printf("ID Buku tidak ditemukan.\n");
        return;
    }
    if (daftarBuku[iBuku].sedangDipinjam) {
        printf("Buku sedang dipinjam.\n");
        return;
    }
    int iAnggota = cariIndexAnggota(bacaInteger("Masukkan ID Anggota: "));
    if (iAnggota == -1) {
        printf("ID Anggota tidak ditemukan.\n");
        return;
    }

    Peminjaman *p = &daftarPinjam[jumlahPinjam];
    p->idPinjam = idPinjam;
    p->idBuku = daftarBuku[iBuku].idBuku;
    p->idAnggota = daftarAnggota[iAnggota].idAnggota;
    bacaTanggal("Masukkan Tanggal Pinjam (dd-mm-yyyy): ", p->tglPinjam);
    strcpy(p->tglKembali, "-");
    p->sudahKembali = false;

    daftarBuku[iBuku].sedangDipinjam = true;
    jumlahPinjam++;
    simpanBuku();
    simpanPeminjaman();
    printf("Buku \"%s\" berhasil dipinjam oleh %s!\n",
           daftarBuku[iBuku].judul, daftarAnggota[iAnggota].nama);
}

void kembalikanBuku() {
    int idx = cariIndexPinjam(bacaInteger("Masukkan ID Peminjaman yang dikembalikan: "));
    if (idx == -1) {
        printf("ID Peminjaman tidak ditemukan.\n");
        return;
    }
    if (daftarPinjam[idx].sudahKembali) {
        printf("Peminjaman ini sudah dikembalikan pada %s.\n", daftarPinjam[idx].tglKembali);
        return;
    }
    char tgl[11];
    while (1) {
        bacaTanggal("Masukkan Tanggal Kembali (dd-mm-yyyy): ", tgl);
        if (hariDariString(tgl) >= hariDariString(daftarPinjam[idx].tglPinjam)) break;
        printf("Tanggal kembali tidak boleh sebelum tanggal pinjam (%s).\n",
               daftarPinjam[idx].tglPinjam);
    }
    strcpy(daftarPinjam[idx].tglKembali, tgl);
    daftarPinjam[idx].sudahKembali = true;

    int iBuku = cariIndexBuku(daftarPinjam[idx].idBuku);
    if (iBuku != -1) daftarBuku[iBuku].sedangDipinjam = false;
    simpanBuku();
    simpanPeminjaman();
    printf("Buku berhasil dikembalikan!\n");
}


/* ===================== PENCARIAN & TAMPILAN ===================== */

void cariBukuBerdasarkanJudul() {
    char kataKunci[100];
    int ditemukan = 0;
    bacaBaris("Masukkan Judul Buku yang dicari: ", kataKunci, sizeof(kataKunci));
    for (int i = 0; i < jumlahBuku; i++) {
        if (strstr(daftarBuku[i].judul, kataKunci) != NULL) {
            printf("\nID Buku  : %d\n", daftarBuku[i].idBuku);
            printf("Judul    : %s\n", daftarBuku[i].judul);
            printf("Penulis  : %s\n", daftarBuku[i].penulis);
            printf("Penerbit : %s\n", daftarBuku[i].penerbit);
            printf("Tahun    : %d\n", daftarBuku[i].tahun);
            printf("Status   : %s\n", daftarBuku[i].sedangDipinjam ? "Dipinjam" : "Tersedia");
            ditemukan++;
        }
    }
    if (ditemukan == 0)
        printf("Tidak ada buku dengan judul tersebut.\n");
}

void tampilkanBukuDipinjam() {
    int jumlah = 0;
    printf("\nBuku yang Sedang Dipinjam:\n");
    for (int i = 0; i < jumlahPinjam; i++) {
        if (daftarPinjam[i].sudahKembali) continue;
        int iBuku = cariIndexBuku(daftarPinjam[i].idBuku);
        int iAnggota = cariIndexAnggota(daftarPinjam[i].idAnggota);
        printf("\nID Peminjaman : %d\n", daftarPinjam[i].idPinjam);
        printf("Buku          : [%d] %s\n", daftarPinjam[i].idBuku,
               iBuku != -1 ? daftarBuku[iBuku].judul : "(tidak diketahui)");
        printf("Dipinjam oleh : [%d] %s\n", daftarPinjam[i].idAnggota,
               iAnggota != -1 ? daftarAnggota[iAnggota].nama : "(tidak diketahui)");
        printf("Tanggal Pinjam: %s\n", daftarPinjam[i].tglPinjam);
        jumlah++;
    }
    if (jumlah == 0)
        printf("Tidak ada buku yang sedang dipinjam.\n");
}


/* ===================== LAPORAN STATISTIK ===================== */

/* Menulis laporan ke stream mana pun (layar atau file) */
void tulisLaporan(FILE *out) {
    int bukuDipinjam = 0, pinjamAktif = 0, pinjamSelesai = 0;
    int aktifTerlambat = 0, selesaiTerlambat = 0;
    long totalHari = 0;
    int anggotaMeminjam = 0;
    char waktu[32];
    time_t sekarang = time(NULL);
    long hariSekarang = hariIni();

    strftime(waktu, sizeof(waktu), "%d-%m-%Y %H:%M", localtime(&sekarang));

    for (int i = 0; i < jumlahBuku; i++)
        if (daftarBuku[i].sedangDipinjam) bukuDipinjam++;

    for (int i = 0; i < jumlahPinjam; i++) {
        Peminjaman *p = &daftarPinjam[i];
        long awal = hariDariString(p->tglPinjam);
        if (p->sudahKembali) {
            long lama = hariDariString(p->tglKembali) - awal;
            pinjamSelesai++;
            totalHari += lama;
            if (lama > BATAS_HARI_PINJAM) selesaiTerlambat++;
        } else {
            pinjamAktif++;
            if (hariSekarang - awal > BATAS_HARI_PINJAM) aktifTerlambat++;
        }
    }

    for (int i = 0; i < jumlahAnggota; i++) {
        for (int j = 0; j < jumlahPinjam; j++) {
            if (daftarPinjam[j].idAnggota == daftarAnggota[i].idAnggota &&
                !daftarPinjam[j].sudahKembali) {
                anggotaMeminjam++;
                break;
            }
        }
    }

    /* Buku paling sering dipinjam */
    int idxBukuTop = -1, maksBuku = 0;
    for (int i = 0; i < jumlahBuku; i++) {
        int hitung = 0;
        for (int j = 0; j < jumlahPinjam; j++)
            if (daftarPinjam[j].idBuku == daftarBuku[i].idBuku) hitung++;
        if (hitung > maksBuku) { maksBuku = hitung; idxBukuTop = i; }
    }

    /* Anggota paling aktif */
    int idxAnggotaTop = -1, maksAnggota = 0;
    for (int i = 0; i < jumlahAnggota; i++) {
        int hitung = 0;
        for (int j = 0; j < jumlahPinjam; j++)
            if (daftarPinjam[j].idAnggota == daftarAnggota[i].idAnggota) hitung++;
        if (hitung > maksAnggota) { maksAnggota = hitung; idxAnggotaTop = i; }
    }

    fprintf(out, "\n===== LAPORAN STATISTIK PERPUSTAKAAN =====\n");
    fprintf(out, "Dibuat pada : %s\n", waktu);

    fprintf(out, "\n[Koleksi Buku]\n");
    fprintf(out, "Total buku           : %d\n", jumlahBuku);
    fprintf(out, "Buku tersedia        : %d\n", jumlahBuku - bukuDipinjam);
    fprintf(out, "Buku sedang dipinjam : %d", bukuDipinjam);
    if (jumlahBuku > 0)
        fprintf(out, " (%.1f%%)", 100.0 * bukuDipinjam / jumlahBuku);
    fprintf(out, "\n");

    fprintf(out, "\n[Keanggotaan]\n");
    fprintf(out, "Total anggota              : %d\n", jumlahAnggota);
    fprintf(out, "Anggota sedang meminjam    : %d\n", anggotaMeminjam);
    fprintf(out, "Anggota tanpa pinjaman     : %d\n", jumlahAnggota - anggotaMeminjam);

    fprintf(out, "\n[Peminjaman]\n");
    fprintf(out, "Total transaksi peminjaman : %d\n", jumlahPinjam);
    fprintf(out, "Masih dipinjam             : %d\n", pinjamAktif);
    fprintf(out, "Sudah dikembalikan         : %d\n", pinjamSelesai);
    if (pinjamSelesai > 0)
        fprintf(out, "Rata-rata lama pinjam      : %.1f hari\n",
                (double)totalHari / pinjamSelesai);
    else
        fprintf(out, "Rata-rata lama pinjam      : -\n");
    fprintf(out, "Batas waktu pinjam         : %d hari\n", BATAS_HARI_PINJAM);
    fprintf(out, "Terlambat (belum kembali)  : %d\n", aktifTerlambat);
    fprintf(out, "Terlambat (sudah kembali)  : %d\n", selesaiTerlambat);

    fprintf(out, "\n[Terpopuler]\n");
    if (idxBukuTop != -1)
        fprintf(out, "Buku paling sering dipinjam : %s (%d kali)\n",
                daftarBuku[idxBukuTop].judul, maksBuku);
    else
        fprintf(out, "Buku paling sering dipinjam : -\n");
    if (idxAnggotaTop != -1)
        fprintf(out, "Anggota paling aktif        : %s (%d kali)\n",
                daftarAnggota[idxAnggotaTop].nama, maksAnggota);
    else
        fprintf(out, "Anggota paling aktif        : -\n");
    fprintf(out, "==========================================\n");
}

/* Menampilkan laporan di layar dan menyimpannya ke file secara otomatis */
void buatLaporanStatistik() {
    tulisLaporan(stdout);
    FILE *f = fopen(FILE_LAPORAN, "w");
    if (f == NULL) {
        printf("Gagal menyimpan laporan ke %s.\n", FILE_LAPORAN);
        return;
    }
    tulisLaporan(f);
    fclose(f);
    printf("Laporan juga disimpan ke %s\n", FILE_LAPORAN);
}


/* ===================== MENU ===================== */

void cetakMenu() {
    printf("\n===== Sistem Manajemen Perpustakaan =====\n");
    printf(" 1. Tambah Buku\n");
    printf(" 2. Ubah Buku\n");
    printf(" 3. Hapus Buku\n");
    printf(" 4. Tambah Anggota\n");
    printf(" 5. Ubah Anggota\n");
    printf(" 6. Hapus Anggota\n");
    printf(" 7. Pinjam Buku\n");
    printf(" 8. Kembalikan Buku\n");
    printf(" 9. Cari Buku Berdasarkan Judul\n");
    printf("10. Tampilkan Buku yang Dipinjam\n");
    printf("11. Laporan Statistik\n");
    printf("12. Tampilkan Semua Buku\n");
    printf("13. Tampilkan Semua Anggota\n");
    printf(" 0. Keluar\n");
}

void menu() {
    int pilihan;
    do {
        cetakMenu();
        pilihan = bacaInteger("Masukkan pilihan: ");
        switch (pilihan) {
            case 1: tambahBuku(); break;
            case 2: ubahBuku(); break;
            case 3: hapusBuku(); break;
            case 4: tambahAnggota(); break;
            case 5: ubahAnggota(); break;
            case 6: hapusAnggota(); break;
            case 7: pinjamBuku(); break;
            case 8: kembalikanBuku(); break;
            case 9: cariBukuBerdasarkanJudul(); break;
            case 10: tampilkanBukuDipinjam(); break;
            case 11: buatLaporanStatistik(); break;
            case 12: tampilkanSemuaBuku(); break;
            case 13: tampilkanSemuaAnggota(); break;
            case 0:
                buatLaporanStatistik();   /* laporan otomatis saat keluar */
                printf("Keluar...\n");
                break;
            default: printf("Pilihan tidak valid. Coba lagi.\n");
        }
    } while (pilihan != 0);
}

int main() {
    muatSemuaData();
    menu();
    return 0;
}
