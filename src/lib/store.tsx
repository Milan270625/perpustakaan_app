import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { DB, Result } from "./types";
import { dataContoh, dbKosong } from "./demo";
import { sinkronkanStatusBuku } from "./library";

const KEY = "pustaka.db.v1";

export interface Toast {
  id: number;
  type: "ok" | "err" | "info";
  text: string;
}

interface Ctx {
  db: DB;
  now: Date;
  /** Menjalankan fungsi murni dari library.ts; hasilnya otomatis disimpan dan ditampilkan sebagai toast. */
  jalankan: (fn: (db: DB) => Result, opsi?: { diam?: boolean }) => Result;
  gantiDb: (db: DB, pesan?: string) => void;
  resetContoh: () => void;
  kosongkan: () => void;
  toasts: Toast[];
  tutupToast: (id: number) => void;
  beri: (type: Toast["type"], text: string) => void;
}

const StoreCtx = createContext<Ctx | null>(null);

function muat(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as DB;
      if (Array.isArray(d.buku) && Array.isArray(d.anggota) && Array.isArray(d.pinjam)) return sinkronkanStatusBuku(d);
    }
  } catch {
    /* data rusak: mulai dari contoh */
  }
  return dataContoh();
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(muat);
  const [now, setNow] = useState(() => new Date());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dbRef = useRef(db);
  dbRef.current = db;
  const seq = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch {
      /* penyimpanan penuh/diblokir: aplikasi tetap berjalan di memori */
    }
  }, [db]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const tutupToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const beri = useCallback((type: Toast["type"], text: string) => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-3), { id, type, text }]);
    setTimeout(() => tutupToast(id), 4200);
  }, [tutupToast]);

  const jalankan: Ctx["jalankan"] = useCallback((fn, opsi) => {
    const r = fn(dbRef.current);
    if (r.ok) {
      setDb(r.db);
      dbRef.current = r.db;
      if (!opsi?.diam) beri("ok", r.message);
    } else {
      beri("err", r.message);
    }
    return r;
  }, [beri]);

  const gantiDb = useCallback((d: DB, pesan?: string) => {
    setDb(d);
    dbRef.current = d;
    if (pesan) beri("ok", pesan);
  }, [beri]);

  const resetContoh = useCallback(() => gantiDb(dataContoh(), "Data contoh dimuat."), [gantiDb]);
  const kosongkan = useCallback(() => gantiDb(dbKosong(), "Semua data dihapus."), [gantiDb]);

  const value = useMemo(
    () => ({ db, now, jalankan, gantiDb, resetContoh, kosongkan, toasts, tutupToast, beri }),
    [db, now, jalankan, gantiDb, resetContoh, kosongkan, toasts, tutupToast, beri]
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore harus di dalam StoreProvider");
  return c;
}
