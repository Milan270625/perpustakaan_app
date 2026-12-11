"use client";

/**
 * Animated Stat Cards — komponen dari 21st.dev (@themeocean/animated-stat-cards, id 49738).
 * Diambil via 21st MCP dan disesuaikan: token warna mengikuti tema Taranom Emerald Gold.
 *
 * Dependencies: framer-motion, lucide-react
 * Deretan kartu KPI. Tiap kartu menghitung naik ke nilainya, menampilkan lencana perubahan
 * dan menggambar garis tren kecil. Saat nilai berubah, angka menghitung dari nilai sebelumnya.
 */

import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StatItem {
  id: string;
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Perubahan sejak periode lalu, dalam persen. Positif = naik. */
  change?: number;
  /** false bila angka turun adalah kabar baik. Default true. */
  positiveIsGood?: boolean;
  /** Nilai terbaru untuk garis tren kecil (minimal dua angka). */
  trend?: number[];
  icon?: React.ReactNode;
  caption?: string;
}

export interface ComponentProps {
  stats?: StatItem[];
  duration?: number;
  className?: string;
}

function format(n: number, decimals: number) {
  return n.toLocaleString("id-ID", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function CountUp({ stat, duration, reduced }: { stat: StatItem; duration: number; reduced: boolean }) {
  const decimals = stat.decimals ?? 0;
  const motionValue = useMotionValue(reduced ? stat.value : 0);
  const text = useTransform(motionValue, (v) => (stat.prefix ?? "") + format(v, decimals) + (stat.suffix ?? ""));

  React.useEffect(() => {
    if (reduced) {
      motionValue.set(stat.value);
      return;
    }
    const controls = animate(motionValue, stat.value, { duration, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [stat.value, duration, reduced, motionValue]);

  return (
    <>
      <span className="sr-only">{(stat.prefix ?? "") + format(stat.value, decimals) + (stat.suffix ?? "")}</span>
      <motion.span aria-hidden="true">{text}</motion.span>
    </>
  );
}

function Sparkline({ data, tone, reduced }: { data: number[]; tone: "good" | "bad"; reduced: boolean }) {
  const w = 240;
  const h = 40;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const points = data.map((v, i) => [(i / (data.length - 1)) * w, h - 4 - ((v - min) / span) * (h - 8)] as const);
  const line = points.map(([x, y], i) => (i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1)).join(" ");
  const area = line + " L" + w + " " + h + " L0 " + h + " Z";

  return (
    <svg viewBox={"0 0 " + w + " " + h} aria-hidden="true" className={cn("block h-auto w-full overflow-visible", tone === "good" ? "text-primary" : "text-destructive")}>
      <motion.path d={area} fill="currentColor" fillOpacity={0.1} initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.4 }} />
      <motion.path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: reduced ? 0 : 1.1, ease: "easeOut" }}
      />
    </svg>
  );
}

export function Component({ stats = [], duration = 1.2, className }: ComponentProps) {
  const reduced = !!useReducedMotion();

  return (
    <ul className={cn("grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,13.5rem),1fr))] gap-4", className)}>
      {stats.map((stat, index) => {
        const hasChange = typeof stat.change === "number";
        const up = (stat.change ?? 0) >= 0;
        const good = up === (stat.positiveIsGood ?? true);
        const tone = good ? "good" : "bad";

        return (
          <motion.li
            key={stat.id}
            initial={reduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: reduced ? 0 : index * 0.08, ease: "easeOut" }}
            whileHover={reduced ? undefined : { y: -3 }}
            className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-soft transition-colors hover:border-primary/40"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
              {stat.icon && <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">{stat.icon}</span>}
            </div>

            <p className="mt-3 font-display text-4xl font-semibold tracking-tight tabular-nums">
              <CountUp stat={stat} duration={duration} reduced={reduced} />
            </p>

            <div className="mt-2 flex items-center gap-2 text-xs">
              {hasChange && (
                <span className={cn("inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-medium", good ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive")}>
                  {up ? <ArrowUpRight className="size-3.5" aria-hidden="true" /> : <ArrowDownRight className="size-3.5" aria-hidden="true" />}
                  <span className="sr-only">{up ? "Naik " : "Turun "}</span>
                  {Math.abs(stat.change as number).toFixed(0)}%
                </span>
              )}
              {stat.caption && <span className="truncate text-muted-foreground">{stat.caption}</span>}
            </div>

            {stat.trend && stat.trend.length > 1 && (
              <div className="mt-4">
                <Sparkline data={stat.trend} tone={tone} reduced={reduced} />
              </div>
            )}
          </motion.li>
        );
      })}
    </ul>
  );
}

export default Component;
