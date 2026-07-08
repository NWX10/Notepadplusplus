import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Editor } from "@tiptap/react";
import {
  Check,
  Languages,
  Loader2,
  RefreshCcw,
  X,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { checkGrammar, type GrammarMatch } from "./grammarService";
import {
  grammarPluginKey,
  offsetsToRanges,
  plainTextWithMap,
  type GrammarRange,
} from "./decorations";
import { detectLanguage, GRAMMAR_LANGUAGES } from "@/lib/languages";
import { useSettingsStore } from "@/store/settings";
import { Select } from "@/components/ui/Select";
import { variants } from "@/lib/animations";
import { cn } from "@/lib/cn";

interface GrammarPanelProps {
  editor: Editor | null;
  open: boolean;
  onClose(): void;
}

interface IssueState {
  match: GrammarMatch;
  range: GrammarRange;
}

export function GrammarPanel({ editor, open, onClose }: GrammarPanelProps) {
  const settings = useSettingsStore((s) => s.settings);
  const [language, setLanguage] = useState<string>("auto");
  const [issues, setIssues] = useState<IssueState[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const runCheck = useCallback(async () => {
    if (!editor || !settings) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    try {
      const { text, map } = plainTextWithMap(editor.state.doc);
      if (text.trim().length === 0) {
        setIssues([]);
        editor.view.dispatch(
          editor.state.tr.setMeta(grammarPluginKey, { type: "clear" }),
        );
        setLastChecked(Date.now());
        return;
      }
      const lang =
        language === "auto"
          ? detectLanguage(text) === "ar"
            ? "ar"
            : "en-US"
          : language;
      const result = await checkGrammar({
        text,
        language: lang,
        endpoint: settings.languageToolEndpoint,
        apiKey: settings.languageToolApiKey || undefined,
        username: settings.languageToolUsername || undefined,
        signal: controller.signal,
      });
      const ranges = offsetsToRanges(result.matches, map);
      const merged = result.matches
        .map((m, i) => ({ match: m, range: ranges[i] }))
        .filter((x) => x.range);
      setIssues(merged);
      editor.view.dispatch(
        editor.state.tr.setMeta(grammarPluginKey, {
          type: "set",
          ranges: merged.map((m) => m.range),
        }),
      );
      setLastChecked(Date.now());
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [editor, settings, language]);

  useEffect(() => {
    if (!open) return;
    void runCheck();
  }, [open, runCheck]);

  useEffect(() => {
    if (open || !editor) return;
    editor.view.dispatch(
      editor.state.tr.setMeta(grammarPluginKey, { type: "clear" }),
    );
  }, [open, editor]);

  function applyReplacement(issue: IssueState, replacement: string) {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .setTextSelection({ from: issue.range.from, to: issue.range.to })
      .insertContent(replacement)
      .run();
    setIssues((curr) => curr.filter((x) => x !== issue));
  }

  function dismiss(issue: IssueState) {
    setIssues((curr) => curr.filter((x) => x !== issue));
  }

  const errorCount = useMemo(
    () =>
      issues.filter(
        (i) => i.range.category === "TYPOS" || i.range.category === "GRAMMAR",
      ).length,
    [issues],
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
          className="absolute top-0 right-0 bottom-0 w-[340px] z-20 flex flex-col glass border-l border-border"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-accent" />
              <h3 className="text-sm font-semibold">Grammar</h3>
              {issues.length > 0 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-surface-3 text-text-dim">
                  {issues.length}
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-surface-3 text-text-dim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
              aria-label="Close grammar panel"
            >
              <X size={14} />
            </button>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-surface-2/40">
            <Languages size={12} className="text-text-dim" />
            <Select
              value={language}
              onValueChange={setLanguage}
              options={GRAMMAR_LANGUAGES.map((l) => ({
                value: l.code,
                label: l.label,
              }))}
              width={170}
            />
            <button
              onClick={runCheck}
              disabled={loading}
              className="ml-auto h-7 px-2.5 rounded-md bg-surface-3 text-xs flex items-center gap-1.5 hover:bg-surface text-text-dim hover:text-text disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
            >
              {loading ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <RefreshCcw size={12} />
              )}
              Recheck
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1.5">
            {loading && issues.length === 0 && (
              <div className="text-center text-text-mute text-xs py-12">
                Checking your text...
              </div>
            )}
            {error && (
              <div className="m-2 p-3 text-xs rounded-md bg-danger/10 text-danger flex items-start gap-2">
                <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" />
                <div>{error}</div>
              </div>
            )}
            {!loading && !error && issues.length === 0 && (
              <div className="text-center text-text-mute text-xs py-12 px-6">
                <Check size={20} className="text-ok mx-auto mb-2" />
                No issues. Your text looks great.
              </div>
            )}
            {issues.map((issue, i) => {
              const isError =
                issue.range.category === "TYPOS" ||
                issue.range.category === "GRAMMAR";
              return (
                <motion.div
                  key={`${issue.range.from}-${i}`}
                  layout
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 30 }}
                  className="rounded-lg bg-surface-2 border border-border p-2.5"
                  onClick={() =>
                    editor
                      ?.chain()
                      .focus()
                      .setTextSelection({
                        from: issue.range.from,
                        to: issue.range.to,
                      })
                      .scrollIntoView()
                      .run()
                  }
                >
                  <div className="flex items-start gap-2">
                    <span
                      className={cn(
                        "mt-0.5 h-1.5 w-1.5 rounded-full flex-shrink-0",
                        isError ? "bg-danger" : "bg-warn",
                      )}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-text leading-snug">
                        {issue.match.message}
                      </div>
                      <div className="mt-1 text-[10px] text-text-mute uppercase tracking-wider">
                        {issue.range.category ??
                          issue.match.rule?.issueType ??
                          "style"}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {issue.match.replacements.slice(0, 6).map((r, ri) => (
                          <button
                            key={ri}
                            onClick={(e) => {
                              e.stopPropagation();
                              applyReplacement(issue, r.value);
                            }}
                            className="px-2 py-0.5 text-xs rounded bg-accent/15 text-accent hover:bg-accent hover:text-bg transition-colors"
                          >
                            {r.value || "(remove)"}
                          </button>
                        ))}
                        {issue.match.replacements.length === 0 && (
                          <span className="text-[11px] text-text-mute italic">
                            No suggestions
                          </span>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            dismiss(issue);
                          }}
                          className="ml-auto px-2 py-0.5 text-[11px] rounded text-text-mute hover:text-text"
                        >
                          Ignore
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
          {lastChecked && (
            <div className="px-4 py-2 border-t border-border text-[10px] text-text-mute flex justify-between">
              <span>
                {errorCount} errors, {issues.length - errorCount} style
              </span>
              <span>Powered by LanguageTool</span>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
