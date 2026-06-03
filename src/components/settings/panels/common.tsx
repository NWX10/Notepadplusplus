import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { ExternalLink } from "lucide-react";
import { ipc } from "@/lib/ipc";
import { cn } from "@/lib/cn";
import type { AppSettings } from "@shared/types";

export interface PanelProps {
  draft: AppSettings;
  set<K extends keyof AppSettings>(key: K, value: AppSettings[K]): void;
}

export function SectionHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}): JSX.Element {
  return (
    <div>
      <h3 className="text-sm font-semibold text-text">{title}</h3>
      {description && (
        <p className="mt-1 text-[12px] text-text-mute leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}

export function Divider(): JSX.Element {
  return <div className="h-px bg-border" />;
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <label className="text-[12px] font-medium text-text-dim">{label}</label>
      </div>
      <div className="flex items-center gap-3">{children}</div>
      {hint && (
        <p className="mt-1.5 text-[11px] text-text-mute leading-snug">{hint}</p>
      )}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  description,
}: {
  checked: boolean;
  onChange(v: boolean): void;
  description?: string;
}): JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={description}
      onClick={() => onChange(!checked)}
      className="group flex items-start gap-3 text-left w-full outline-none rounded focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
    >
      <div
        className={cn(
          "relative h-5 w-9 rounded-full transition-colors flex-shrink-0 mt-0.5",
          checked ? "bg-accent" : "bg-surface-3 group-hover:bg-surface-3/80",
        )}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className="absolute top-0.5 h-4 w-4 rounded-full bg-bg shadow"
          style={{ left: checked ? 18 : 2 }}
        />
      </div>
      {description && (
        <span className="text-[12px] text-text-mute leading-snug cursor-pointer group-hover:text-text-dim transition-colors">
          {description}
        </span>
      )}
    </button>
  );
}

export function RangeInput({
  min,
  max,
  step,
  value,
  onChange,
  format,
}: {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange(v: number): void;
  format?(v: number): string;
}): JSX.Element {
  return (
    <div className="flex items-center gap-3 flex-1 min-w-0">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number.parseFloat(e.target.value))}
        className="flex-1 accent-accent"
      />
      <span className="text-xs text-text-dim tabular-nums w-24 text-right">
        {format ? format(value) : value}
      </span>
    </div>
  );
}

export function Helper({
  children,
  href,
}: {
  children: ReactNode;
  href: string;
}): JSX.Element {
  return (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault();
        ipc.app.openExternal(href).catch(() => {});
      }}
      className="inline-flex items-center gap-1.5 text-[11px] text-accent hover:underline"
    >
      <ExternalLink size={11} /> {children}
    </a>
  );
}
