/** Unduh berkas dari browser. */
export function unduh(nama: string, data: string | Blob | Uint8Array, mime = "text/plain;charset=utf-8") {
  const blob = data instanceof Blob ? data : new Blob([data as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ZIP sederhana (tanpa kompresi) agar semua berkas dapat diunduh sekaligus. */
const TABEL = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(d: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < d.length; i++) c = TABEL[(c ^ d[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function buatZip(berkas: { nama: string; isi: string }[], waktu = new Date()): Uint8Array {
  const enc = new TextEncoder();
  const dosTime = (waktu.getHours() << 11) | (waktu.getMinutes() << 5) | Math.floor(waktu.getSeconds() / 2);
  const dosDate = ((waktu.getFullYear() - 1980) << 9) | ((waktu.getMonth() + 1) << 5) | waktu.getDate();
  const bagian: Uint8Array[] = [];
  const pusat: Uint8Array[] = [];
  let offset = 0;

  const u16 = (v: number) => [v & 255, (v >>> 8) & 255];
  const u32 = (v: number) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];

  for (const b of berkas) {
    const nama = enc.encode(b.nama);
    const data = enc.encode(b.isi);
    const crc = crc32(data);
    const lokal = new Uint8Array([
      ...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(dosTime), ...u16(dosDate),
      ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nama.length), ...u16(0), ...nama,
    ]);
    bagian.push(lokal, data);
    pusat.push(new Uint8Array([
      ...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(dosTime), ...u16(dosDate),
      ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nama.length), ...u16(0), ...u16(0),
      ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...nama,
    ]));
    offset += lokal.length + data.length;
  }
  const ukuranPusat = pusat.reduce((n, p) => n + p.length, 0);
  const akhir = new Uint8Array([
    ...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(berkas.length), ...u16(berkas.length),
    ...u32(ukuranPusat), ...u32(offset), ...u16(0),
  ]);
  const semua = [...bagian, ...pusat, akhir];
  const total = semua.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const p of semua) { out.set(p, pos); pos += p.length; }
  return out;
}
