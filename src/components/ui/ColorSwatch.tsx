import * as Popover from "@radix-ui/react-popover";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { type ReactNode } from "react";

interface ColorSwatchProps {
  value?: string;
  swatches: string[];
  onChange(color: string): void;
  onClear?(): void;
  trigger: ReactNode;
  align?: "start" | "center" | "end";
  showCustom?: boolean;
}

export function ColorSwatch({
  value,
  swatches,
  onChange,
  onClear,
  trigger,
  align = "center",
  showCustom = true,
}: ColorSwatchProps) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align={align}
          sideOffset={6}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          className="glass rounded-lg shadow-soft p-2 w-[182px] z-50"
        >
          <div className="grid grid-cols-6 gap-1.5">
            {swatches.map((c) => (
              <motion.button
                key={c}
                aria-label={"Color " + c}
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => onChange(c)}
                className={cn(
                  "h-6 w-6 rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
                  value === c &&
                    "ring-2 ring-accent ring-offset-1 ring-offset-surface",
                )}
                style={{ background: c }}
              />
            ))}
          </div>
          {showCustom && (
            <div className="mt-2 flex items-center gap-2">
              <input
                type="color"
                aria-label="Custom color picker"
                value={normalizeHex(value)}
                onChange={(e) => onChange(e.target.value)}
                className="h-7 w-7 cursor-pointer rounded border border-border bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
              />
              <span className="text-[11px] text-text-dim">Custom</span>
              {onClear && (
                <button
                  aria-label="Clear color"
                  className="ml-auto text-[11px] text-text-dim hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 rounded px-1"
                  onClick={onClear}
                >
                  Clear
                </button>
              )}
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function normalizeHex(value: string | undefined): string {
  if (!value) return "#a78bfa";
  const trimmed = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed;
  if (/^#[0-9a-f]{8}$/i.test(trimmed)) return trimmed.slice(0, 7);
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return "#a78bfa";
}
