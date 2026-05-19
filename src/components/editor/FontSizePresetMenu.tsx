import * as Popover from "@radix-ui/react-popover";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { FONT_SIZES } from "@/lib/fonts";

interface FontSizePresetMenuProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  value: number;
  pick: (n: number) => void;
}

export function FontSizePresetMenu({
  open,
  setOpen,
  value,
  pick,
}: FontSizePresetMenuProps) {
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          title="Pick a preset size"
          className="h-full w-6 flex items-center justify-center text-text-dim hover:text-text border-l border-border-strong hover:bg-surface-3 transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        >
          <ChevronDown size={12} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <AnimatePresence>
          {open && (
            <Popover.Content
              asChild
              align="end"
              sideOffset={6}
              collisionPadding={12}
              forceMount
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: -2 }}
                transition={{ type: "spring", stiffness: 360, damping: 28 }}
                className="glass rounded-xl shadow-soft z-[60] w-[100px] py-1 max-h-[280px] overflow-y-auto"
              >
                {FONT_SIZES.map((size) => (
                  <button
                    key={size}
                    onClick={() => pick(size)}
                    className={cn(
                      "w-full text-center px-2 py-1 text-sm tabular-nums",
                      "hover:bg-surface-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
                      size === value && "text-accent bg-surface-3/60",
                    )}
                  >
                    {size}px
                  </button>
                ))}
              </motion.div>
            </Popover.Content>
          )}
        </AnimatePresence>
      </Popover.Portal>
    </Popover.Root>
  );
}
