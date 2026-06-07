import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Editor } from "@tiptap/react";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowRightLeft,
  ClipboardCopy,
  FilePlus2,
  Languages,
  Loader2,
  Replace,
  X,
} from "lucide-react";
import { Select } from "@/components/ui/Select";
import { useSettingsStore } from "@/store/settings";
import { useLibraryStore } from "@/store/library";
import { useTabsStore } from "@/store/tabs";
import { TRANSLATE_LANGUAGES, detectLanguage } from "@/lib/languages";
import { translateText } from "./translateService";
import { ipc } from "@/lib/ipc";
import { toast } from "@/store/toasts";
import { variants } from "@/lib/animations";

interface TranslatePanelProps {
  editor: Editor | null;
  open: boolean;
  onClose(): void;
}

export function TranslatePanel({ editor, open, onClose }: TranslatePanelProps) {
  const settings = useSettingsStore((s) => s.settings);
  const createScript = useLibraryStore((s) => s.createScript);
  const openTab = useTabsStore((s) => s.open);

  const [from, setFrom] = useState<string>("auto");
  const [to, setTo] = useState<string>("en");
  const [source, setSource] = useState<string>("");
  const [target, setTarget] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [provider, setProvider] = useState<"google" | "mymemory" | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open || !editor) return;
    const sel = editor.state.selection;
    if (sel.from !== sel.to) {
      const text = editor.state.doc.textBetween(sel.from, sel.to, "\n", "\n");
      setSource(text);
      setTarget("");
    } else {
      setSource((prev) => {
        if (!prev.trim()) {
          const text = editor.getText().slice(0, 800);
          return text.trim() ? text : prev;
        }
        return prev;
      });
    }
  }, [open, editor]);

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      setLoading(false);
    }
  }, [open]);

  useEffect(() => {
    if (!source.trim()) return;
    if (from !== "auto") return;
    const detected = detectLanguage(source);
    if (detected === "ar" && to === "ar") setTo("en");
    else if (detected === "en" && to === "en") setTo("ar");
  }, [source, from, to]);

  async function doTranslate() {
    if (!source.trim()) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    try {
      const result = await translateText({
        text: source,
        from,
        to,
        googleApiKey: settings?.googleTranslateApiKey,
        signal: controller.signal,
      });
      setTarget(result.text);
      setProvider(result.provider);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function swap() {
    const f = from === "auto" ? "en" : from;
    setFrom(to);
    setTo(f);
    setSource(target);
    setTarget(source);
  }

  function insertBelow() {
    if (!editor || !target) return;
    editor
      .chain()
      .focus()
      .insertContent({
        type: "paragraph",
        content: [{ type: "text", text: target }],
      })
      .run();
  }

  function replaceSelection() {
    if (!editor || !target) return;
    const sel = editor.state.selection;
    if (sel.from === sel.to) {
      insertBelow();
      return;
    }
    editor.chain().focus().insertContent(target).run();
  }

  async function openAsNew() {
    if (!target) return;
    try {
      const title = `Translation (${to.toUpperCase()})`;
      const meta = await createScript({ title });
      const doc = {
        type: "doc",
        content: target.split("\n").map((line) => ({
          type: "paragraph",
          content: line.trim() ? [{ type: "text", text: line }] : [],
        })),
      };
      await ipc.files.writeScript({
        id: meta.id,
        content: doc,
        meta: { title },
      });
      await openTab(meta.id);
      toast.success("Translation saved as new script", title);
    } catch (err) {
      toast.error(
        "Could not create translation script",
        (err as Error).message,
      );
    }
  }

  const opts = useMemo(
    () => TRANSLATE_LANGUAGES.map((l) => ({ value: l.code, label: l.label })),
    [],
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          variants={variants.slideRight}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ type: "spring", stiffness: 280, damping: 30 }}
          className="absolute top-0 right-0 bottom-0 w-[380px] z-20 flex flex-col glass border-l border-border"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Languages size={14} className="text-accent" />
              <h3 className="text-sm font-semibold">Translate</h3>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-surface-3 text-text-dim focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
              aria-label="Close"
            >
              <X size={14} />
            </button>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-surface-2/40">
            <Select
              value={from}
              onValueChange={setFrom}
              options={opts}
              width={140}
            />
            <button
              onClick={swap}
              className="h-7 w-7 rounded text-text-dim hover:text-accent hover:bg-surface-3 flex items-center justify-center focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
              title="Swap languages"
            >
              <ArrowRightLeft size={13} />
            </button>
            <Select
              value={to}
              onValueChange={setTo}
              options={opts.filter((o) => o.value !== "auto")}
              width={140}
            />
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
            <div>
              <label className="text-[11px] text-text-mute uppercase tracking-wider">
                Source
              </label>
              <textarea
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Type or paste text, or select text in the editor..."
                className="mt-1 w-full min-h-[120px] p-2.5 rounded-lg bg-surface-2 border border-border outline-none focus:border-accent/50 text-sm resize-y placeholder:text-text-mute"
              />
            </div>
            <button
              onClick={doTranslate}
              disabled={loading || !source.trim()}
              className="w-full h-9 rounded-lg bg-accent text-bg font-medium flex items-center justify-center gap-2 hover:bg-accent-2 hover:text-text disabled:opacity-40 transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            >
              {loading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <ArrowLeftRight size={14} />
              )}
              Translate
            </button>
            {error && (
              <div className="p-2.5 text-xs rounded-md bg-danger/10 text-danger">
                {error}
              </div>
            )}
            <div>
              <label className="text-[11px] text-text-mute uppercase tracking-wider flex items-center justify-between">
                <span>Translation</span>
                {provider && (
                  <span className="text-[10px] normal-case tracking-normal">
                    via {provider}
                  </span>
                )}
              </label>
              <textarea
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                dir={detectLanguage(target || " ") === "ar" ? "rtl" : "ltr"}
                placeholder="Translation will appear here..."
                className="mt-1 w-full min-h-[160px] p-2.5 rounded-lg bg-surface-2 border border-border outline-none focus:border-accent/50 text-sm resize-y placeholder:text-text-mute"
              />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  onClick={insertBelow}
                  disabled={!target}
                  className="h-8 rounded-md bg-surface-2 border border-border-strong text-xs flex items-center justify-center gap-1.5 hover:bg-surface-3 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
                >
                  <ArrowDownToLine size={12} /> Insert
                </button>
                <button
                  onClick={replaceSelection}
                  disabled={!target}
                  className="h-8 rounded-md bg-surface-2 border border-border-strong text-xs flex items-center justify-center gap-1.5 hover:bg-surface-3 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
                >
                  <Replace size={12} /> Replace
                </button>
                <button
                  onClick={async () => {
                    if (!target) return;
                    try {
                      await navigator.clipboard.writeText(target);
                      toast.success("Copied translation to clipboard");
                    } catch {
                      toast.error("Could not copy to clipboard");
                    }
                  }}
                  disabled={!target}
                  className="h-8 rounded-md bg-surface-2 border border-border-strong text-xs flex items-center justify-center gap-1.5 hover:bg-surface-3 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
                >
                  <ClipboardCopy size={12} /> Copy
                </button>
                <button
                  onClick={openAsNew}
                  disabled={!target}
                  className="h-8 rounded-md bg-surface-2 border border-border-strong text-xs flex items-center justify-center gap-1.5 hover:bg-surface-3 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
                >
                  <FilePlus2 size={12} /> New script
                </button>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
