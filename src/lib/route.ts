import { useEffect, useState } from "react";

export const ROUTES = ["beranda", "buku", "anggota", "peminjaman", "laporan", "data"] as const;
export type Route = (typeof ROUTES)[number];

function baca(): Route {
  const h = window.location.hash.replace(/^#\/?/, "").split("?")[0];
  return (ROUTES as readonly string[]).includes(h) ? (h as Route) : "beranda";
}

export function useRoute(): Route {
  const [r, setR] = useState<Route>(baca);
  useEffect(() => {
    const on = () => { setR(baca()); window.scrollTo({ top: 0 }); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return r;
}

export const href = (r: Route) => `#/${r === "beranda" ? "" : r}`;
