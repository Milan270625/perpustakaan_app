import { createContext, useCallback, useContext, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import type { Anggota, Buku, DB, Peminjaman, Result } from "./types";
import { useStore } from "./store";
import { idBerikutnya, kembalikanBuku, pinjamBuku, tambahAnggota, tambahBuku, ubahAnggota, ubahBuku } from "./library";
import { dmyKeIso, hariDariString, hariIni, isoKeDmy, tanggalPendek, todayDMY } from "./dates";
import { BATAS_HARI_PINJAM } from "./types";
import { Button, Chip, Field, Input, Modal, Select } from "@/components/ui/primitives";

interface Konfirmasi { title: string; text: ReactNode; label: string; danger?: boolean; aksi: () => void }

interface UIApi {
  bukuForm: (b?: Buku) => void;
  anggotaForm: (a?: Anggota) => void;
  pinjamForm: (pre?: { idBuku?: number; idAnggota?: number }) => void;
  kembaliForm: (p: Peminjaman) => void;
  konfirmasi: (k: Konfirmasi) => void;
}
const Ctx = createContext<UIApi | null>(null);
export const useUI = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useUI di luar UIProvider");
  return c;
};

type Aktif =
  | { t: "buku"; b?: Buku }
  | { t: "anggota"; a?: Anggota }
  | { t: "pinjam"; pre?: { idBuku?: number; idAnggota?: number } }
  | { t: "kembali"; p: Peminjaman }
  | { t: "konfirmasi"; k: Konfirmasi }
  | null;

export function UIProvider({ children }: { children: ReactNode }) {
  const [aktif, setAktif] = useState<Aktif>(null);
  const tutup = useCallback(() => setAktif(null), []);
  const api = useMemo<UIApi>(() => ({
    bukuForm: (b) => setAktif({ t: "buku", b }),
    anggotaForm: (a) => setAktif({ t: "anggota", a }),
    pinjamForm: (pre) => setAktif({ t: "pinjam", pre }),
    kembaliForm: (p) => setAktif({ t: "kembali", p }),
    konfirmasi: (k) => setAktif({ t: "konfirmasi", k }),
  }), []);

  return (
    <Ctx.Provider value={api}>
      {children}
      <BukuModal open={aktif?.t === "buku"} buku={aktif?.t === "buku" ? aktif.b : undefined} onClose={tutup} />
      <AnggotaModal open={aktif?.t === "anggota"} anggota={aktif?.t === "anggota" ? aktif.a : undefined} onClose={tutup} />
      <PinjamModal open={aktif?.t === "pinjam"} pre={aktif?.t === "pinjam" ? aktif.pre : undefined} onClose={tutup} />
      <KembaliModal open={aktif?.t === "kembali"} p={aktif?.t === "kembali" ? aktif.p : undefined} onClose={tutup} />
      <KonfirmModal open={aktif?.t === "konfirmasi"} k={aktif?.t === "konfirmasi" ? aktif.k : undefined} onClose={tutup} />
    </Ctx.Provider>
  );
}

/* ---------- util form ---------- */
function Banner({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" /> <span>{text}</span>
    </div>
  );
}

function useCoba(onClose: () => void) {
  const { db, jalankan } = useStore();
  const [err, setErr] = useState<string | null>(null);
  const coba = (fn: (d: DB) => Result) => {
    const r = fn(db);
    if (!r.ok) { setErr(r.message); return; }
    jalankan(fn);
    setErr(null);
    onClose();
  };
  return { err, setErr, coba };
}

const toInt = (s: string) => (/^\s*\d+\s*$/.test(s) ? parseInt(s, 10) : NaN);

/* ---------- Buku ---------- */
function BukuModal({ open, buku, onClose }: { open: boolean; buku?: Buku; onClose: () => void }) {
  return <Modal open={open} onClose={onClose} title={buku ? "Ubah Buku" : "Tambah Buku"} description={buku ? `ID Buku ${buku.idBuku}` : "Lengkapi data buku baru."}>
    {open && <BukuBody key={buku?.idBuku ?? "baru"} buku={buku} onClose={onClose} />}
  </Modal>;
}
function BukuBody({ buku, onClose }: { buku?: Buku; onClose: () => void }) {
  const { db } = useStore();
  const { err, coba, setErr } = useCoba(onClose);
  const [f, setF] = useState({
    id: String(buku?.idBuku ?? idBerikutnya(db.buku.map((b) => b.idBuku))),
    judul: buku?.judul ?? "", penulis: buku?.penulis ?? "", penerbit: buku?.penerbit ?? "",
    tahun: String(buku?.tahun ?? new Date().getFullYear()),
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setErr(null); setF({ ...f, [k]: e.target.value }); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = { idBuku: toInt(f.id), judul: f.judul, penulis: f.penulis, penerbit: f.penerbit, tahun: toInt(f.tahun) };
    coba((d) => (buku ? ubahBuku(d, input) : tambahBuku(d, input)));
  };
  return (
    <form onSubmit={submit} noValidate>
      <Banner text={err} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ID Buku">{(id) => <Input id={id} inputMode="numeric" value={f.id} onChange={set("id")} disabled={!!buku} />}</Field>
        <Field label="Tahun Terbit">{(id) => <Input id={id} inputMode="numeric" value={f.tahun} onChange={set("tahun")} />}</Field>
        <Field label="Judul" className="sm:col-span-2">{(id) => <Input id={id} value={f.judul} onChange={set("judul")} maxLength={99} placeholder="mis. Laskar Pelangi" required />}</Field>
        <Field label="Penulis">{(id) => <Input id={id} value={f.penulis} onChange={set("penulis")} maxLength={99} required />}</Field>
        <Field label="Penerbit">{(id) => <Input id={id} value={f.penerbit} onChange={set("penerbit")} maxLength={99} required />}</Field>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>Batal</Button>
        <Button type="submit">{buku ? "Simpan Perubahan" : "Tambah Buku"}</Button>
      </div>
    </form>
  );
}

/* ---------- Anggota ---------- */
function AnggotaModal({ open, anggota, onClose }: { open: boolean; anggota?: Anggota; onClose: () => void }) {
  return <Modal open={open} onClose={onClose} title={anggota ? "Ubah Anggota" : "Tambah Anggota"} description={anggota ? `ID Anggota ${anggota.idAnggota}` : "Daftarkan anggota perpustakaan baru."}>
    {open && <AnggotaBody key={anggota?.idAnggota ?? "baru"} anggota={anggota} onClose={onClose} />}
  </Modal>;
}
function AnggotaBody({ anggota, onClose }: { anggota?: Anggota; onClose: () => void }) {
  const { db } = useStore();
  const { err, coba, setErr } = useCoba(onClose);
  const [f, setF] = useState({
    id: String(anggota?.idAnggota ?? idBerikutnya(db.anggota.map((a) => a.idAnggota))),
    nama: anggota?.nama ?? "", alamat: anggota?.alamat ?? "", telepon: anggota?.telepon ?? "",
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setErr(null); setF({ ...f, [k]: e.target.value }); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = { idAnggota: toInt(f.id), nama: f.nama, alamat: f.alamat, telepon: f.telepon };
    coba((d) => (anggota ? ubahAnggota(d, input) : tambahAnggota(d, input)));
  };
  return (
    <form onSubmit={submit} noValidate>
      <Banner text={err} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ID Anggota">{(id) => <Input id={id} inputMode="numeric" value={f.id} onChange={set("id")} disabled={!!anggota} />}</Field>
        <Field label="Telepon" hint="Maksimal 14 karakter">{(id, d) => <Input id={id} aria-describedby={d} type="tel" value={f.telepon} onChange={set("telepon")} maxLength={14} placeholder="08xxxxxxxxxx" required />}</Field>
        <Field label="Nama Lengkap" className="sm:col-span-2">{(id) => <Input id={id} value={f.nama} onChange={set("nama")} maxLength={99} required />}</Field>
        <Field label="Alamat" className="sm:col-span-2">{(id) => <Input id={id} value={f.alamat} onChange={set("alamat")} maxLength={199} required />}</Field>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>Batal</Button>
        <Button type="submit">{anggota ? "Simpan Perubahan" : "Tambah Anggota"}</Button>
      </div>
    </form>
  );
}

/* ---------- Pinjam ---------- */
function PinjamModal({ open, pre, onClose }: { open: boolean; pre?: { idBuku?: number; idAnggota?: number }; onClose: () => void }) {
  return <Modal open={open} onClose={onClose} title="Pinjam Buku" description={`Batas peminjaman ${BATAS_HARI_PINJAM} hari; lebih dari itu dianggap terlambat.`}>
    {open && <PinjamBody pre={pre} onClose={onClose} />}
  </Modal>;
}
function PinjamBody({ pre, onClose }: { pre?: { idBuku?: number; idAnggota?: number }; onClose: () => void }) {
  const { db, now } = useStore();
  const { err, coba, setErr } = useCoba(onClose);
  const tersedia = db.buku.filter((b) => !b.sedangDipinjam);
  const [f, setF] = useState({
    id: String(idBerikutnya(db.pinjam.map((p) => p.idPinjam))),
    buku: String(pre?.idBuku ?? tersedia[0]?.idBuku ?? ""),
    anggota: String(pre?.idAnggota ?? db.anggota[0]?.idAnggota ?? ""),
    tgl: dmyKeIso(todayDMY(now)),
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setErr(null); setF({ ...f, [k]: e.target.value }); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const tgl = isoKeDmy(f.tgl);
    coba((d) => pinjamBuku(d, { idPinjam: toInt(f.id), idBuku: toInt(f.buku), idAnggota: toInt(f.anggota), tglPinjam: tgl }));
  };
  if (!tersedia.length || !db.anggota.length) {
    return (
      <div>
        <p className="text-sm text-muted-foreground">
          {!db.anggota.length ? "Belum ada anggota. Tambahkan anggota terlebih dahulu." : "Tidak ada buku yang tersedia untuk dipinjam saat ini."}
        </p>
        <div className="mt-6 flex justify-end"><Button variant="outline" onClick={onClose}>Tutup</Button></div>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      <Banner text={err} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ID Peminjaman">{(id) => <Input id={id} inputMode="numeric" value={f.id} onChange={set("id")} />}</Field>
        <Field label="Tanggal Pinjam">{(id) => <Input id={id} type="date" value={f.tgl} onChange={set("tgl")} required />}</Field>
        <Field label="Buku (yang tersedia)" className="sm:col-span-2">{(id) => (
          <Select id={id} value={f.buku} onChange={set("buku")}>
            {tersedia.map((b) => <option key={b.idBuku} value={b.idBuku}>[{b.idBuku}] {b.judul}</option>)}
          </Select>)}
        </Field>
        <Field label="Anggota" className="sm:col-span-2">{(id) => (
          <Select id={id} value={f.anggota} onChange={set("anggota")}>
            {db.anggota.map((a) => <option key={a.idAnggota} value={a.idAnggota}>[{a.idAnggota}] {a.nama}</option>)}
          </Select>)}
        </Field>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>Batal</Button>
        <Button type="submit">Pinjamkan</Button>
      </div>
    </form>
  );
}

/* ---------- Kembali ---------- */
function KembaliModal({ open, p, onClose }: { open: boolean; p?: Peminjaman; onClose: () => void }) {
  return <Modal open={open} onClose={onClose} title="Kembalikan Buku" description={p ? `Peminjaman #${p.idPinjam}` : undefined}>
    {open && p && <KembaliBody key={p.idPinjam} p={p} onClose={onClose} />}
  </Modal>;
}
function KembaliBody({ p, onClose }: { p: Peminjaman; onClose: () => void }) {
  const { db, now } = useStore();
  const { err, coba, setErr } = useCoba(onClose);
  const buku = db.buku.find((b) => b.idBuku === p.idBuku);
  const anggota = db.anggota.find((a) => a.idAnggota === p.idAnggota);
  const awal = Math.max(hariIni(now), hariDariString(p.tglPinjam));
  const def = dmyKeIso(todayDMY(new Date(awal * 86_400_000 + now.getTimezoneOffset() * 60_000 + 12 * 3_600_000)));
  const [tgl, setTgl] = useState(def);
  const dmy = isoKeDmy(tgl);
  const lama = dmy ? hariDariString(dmy) - hariDariString(p.tglPinjam) : null;
  const submit = (e: FormEvent) => { e.preventDefault(); coba((d) => kembalikanBuku(d, p.idPinjam, dmy)); };
  return (
    <form onSubmit={submit} noValidate>
      <Banner text={err} />
      <div className="mb-4 rounded-xl bg-muted/70 p-3.5 text-sm">
        <p className="font-semibold">{buku?.judul ?? "(buku tidak diketahui)"}</p>
        <p className="text-muted-foreground">Dipinjam {anggota?.nama ?? "(anggota tidak diketahui)"} sejak {tanggalPendek(p.tglPinjam)}</p>
      </div>
      <Field label="Tanggal Kembali">{(id) => <Input id={id} type="date" value={tgl} onChange={(e) => { setErr(null); setTgl(e.target.value); }} min={dmyKeIso(p.tglPinjam)} required />}</Field>
      {lama !== null && lama >= 0 && (
        <p className="mt-3 flex items-center gap-2 text-sm">
          Lama pinjam <b className="tabular-nums">{lama} hari</b>
          {lama > BATAS_HARI_PINJAM ? <Chip tone="bad">Terlambat {lama - BATAS_HARI_PINJAM} hari</Chip> : <Chip tone="ok">Tepat waktu</Chip>}
        </p>
      )}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>Batal</Button>
        <Button type="submit">Konfirmasi Pengembalian</Button>
      </div>
    </form>
  );
}

/* ---------- Konfirmasi ---------- */
function KonfirmModal({ open, k, onClose }: { open: boolean; k?: Konfirmasi; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={k?.title ?? ""}
      footer={k && <>
        <Button variant="outline" onClick={onClose}>Batal</Button>
        <Button variant={k.danger ? "danger" : "primary"} onClick={() => { k.aksi(); onClose(); }}>{k.label}</Button>
      </>}>
      <div className="text-sm leading-relaxed text-muted-foreground">{k?.text}</div>
    </Modal>
  );
}


