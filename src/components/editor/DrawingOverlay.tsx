import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getStroke } from "perfect-freehand";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eraser,
  Pen,
  RotateCcw,
  RotateCw,
  Trash2,
  X,
  Download,
  Eye,
  EyeOff,
  Circle,
} from "lucide-react";
import { ColorSwatch } from "@/components/ui/ColorSwatch";
import { Tooltip } from "@/components/ui/Tooltip";
import { COLOR_SWATCHES } from "@/lib/fonts";
import { cn } from "@/lib/cn";
import { ipc } from "@/lib/ipc";
import { log } from "@/lib/logger";
import { toast } from "@/store/toasts";
import { useSettingsStore } from "@/store/settings";
import type { OverlayDoc, OverlayStroke } from "@shared/types";

interface DrawingOverlayProps {
  active: boolean;
  initial: OverlayDoc | null;
  onChange(overlay: OverlayDoc | null): void;
  onExit(): void;
}

const PEN_PRESETS = [2, 3, 5, 8, 12, 18, 24];
const ERASER_PRESETS = [10, 18, 28, 44, 64];
const HISTORY_LIMIT = 80;

function strokeToPath(
  stroke: OverlayStroke,
  smoothing: number,
  pressureSensitive: boolean,
): string {
  const pts = getStroke(stroke.points, {
    size: stroke.size,
    thinning: pressureSensitive ? 0.55 : 0,
    smoothing,
    streamline: 0.45,
    simulatePressure: !pressureSensitive,
  });
  if (!pts.length) return "";
  return (
    pts.reduce((acc, [x, y], i, arr) => {
      if (i === 0) return `M ${x.toFixed(2)} ${y.toFixed(2)}`;
      const [x1, y1] = arr[(i + 1) % arr.length];
      return `${acc} Q ${x.toFixed(2)} ${y.toFixed(2)} ${((x + x1) / 2).toFixed(2)} ${((y + y1) / 2).toFixed(2)}`;
    }, "") + " Z"
  );
}

function distance(a: [number, number], b: [number, number]): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return Math.hypot(dx, dy);
}

export function DrawingOverlay({
  active,
  initial,
  onChange,
  onExit,
}: DrawingOverlayProps) {
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.update);

  const persistedColor = settings?.penColor ?? "#a78bfa";
  const persistedSize = settings?.penSize ?? 3;
  const persistedEraserSize = settings?.eraserSize ?? 18;
  const smoothing = settings?.penSmoothing ?? 0.6;
  const pressureSensitive = settings?.penPressureSensitive ?? true;
  const overlaysVisible = settings?.penShowOverlays ?? true;

  const [strokes, setStrokes] = useState<OverlayStroke[]>(
    initial?.strokes ?? [],
  );
  const [past, setPast] = useState<OverlayStroke[][]>([]);
  const [future, setFuture] = useState<OverlayStroke[][]>([]);
  const [drawing, setDrawing] = useState<OverlayStroke | null>(null);
  const [tool, setTool] = useState<"pen" | "eraser">("pen");
  const [color, setColor] = useState<string>(persistedColor);
  const [size, setSize] = useState<number>(persistedSize);
  const [eraserSize, setEraserSize] = useState<number>(persistedEraserSize);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);
  const [dim, setDim] = useState({ w: 1, h: 1 });

  const strokesRef = useRef(strokes);
  useEffect(() => {
    strokesRef.current = strokes;
  }, [strokes]);

  const seededRef = useRef<OverlayDoc | null | undefined>(undefined);
  useEffect(() => {
    if (seededRef.current === initial) return;
    if (seededRef.current === undefined) {
      seededRef.current = initial;
      return;
    }
    seededRef.current = initial;
    const incoming = initial?.strokes ?? [];
    if (incoming.length !== strokesRef.current.length) {
      setStrokes(incoming);
      setPast([]);
      setFuture([]);
    }
  }, [initial]);

  useEffect(() => {
    function update(): void {
      const el = containerRef.current ?? layerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setDim({ w: Math.max(rect.width, 1), h: Math.max(rect.height, 1) });
    }
    update();
    const target = containerRef.current ?? layerRef.current;
    if (!target) return;
    const ro = new ResizeObserver(update);
    ro.observe(target);
    return () => ro.disconnect();
  }, [active]);

  const baseDim = useMemo(() => {
    if (initial && initial.width > 0 && initial.height > 0) {
      return { w: initial.width, h: initial.height };
    }
    return { w: dim.w, h: dim.h };
  }, [initial, dim]);

  const emit = useCallback(
    (next: OverlayStroke[]) => {
      setStrokes(next);
      if (next.length === 0) {
        onChange(null);
      } else {
        onChange({
          width: baseDim.w,
          height: baseDim.h,
          strokes: next,
        });
      }
    },
    [baseDim, onChange],
  );

  const pushHistory = useCallback((snapshot: OverlayStroke[]) => {
    setPast((p) => [...p.slice(-HISTORY_LIMIT + 1), snapshot]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    setPast((p) => {
      if (!p.length) return p;
      const prev = p[p.length - 1];
      setFuture((f) => [strokes, ...f].slice(0, HISTORY_LIMIT));
      emit(prev);
      return p.slice(0, -1);
    });
  }, [strokes, emit]);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      const [next, ...rest] = f;
      setPast((p) => [...p.slice(-HISTORY_LIMIT + 1), strokes]);
      emit(next);
      return rest;
    });
  }, [strokes, emit]);

  function clientToCanvas(
    e: React.PointerEvent<HTMLDivElement>,
  ): [number, number, number] {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return [0, 0, 0.5];
    const x = ((e.clientX - rect.left) / rect.width) * baseDim.w;
    const y = ((e.clientY - rect.top) / rect.height) * baseDim.h;
    const pressure = e.pressure && e.pressure > 0 ? e.pressure : 0.5;
    return [x, y, pressure];
  }

  function clientToScreen(
    e: React.PointerEvent<HTMLDivElement>,
  ): { x: number; y: number } | null {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === "pen") {
      pushHistory(strokes);
      setDrawing({ points: [clientToCanvas(e)], color, size });
    } else {
      pushHistory(strokes);
      eraseAt(clientToCanvas(e));
    }
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    setCursor(clientToScreen(e));
    if (tool === "pen" && drawing) {
      setDrawing((d) =>
        d ? { ...d, points: [...d.points, clientToCanvas(e)] } : d,
      );
    } else if (tool === "eraser" && (e.buttons & 1) === 1) {
      eraseAt(clientToCanvas(e));
    }
  }

  function onPointerUp() {
    if (drawing && drawing.points.length > 1) emit([...strokes, drawing]);
    setDrawing(null);
  }

  function onPointerLeave() {
    setCursor(null);
    onPointerUp();
  }

  function eraseAt(point: [number, number, number]) {
    const xy: [number, number] = [point[0], point[1]];
    const radius = (eraserSize * baseDim.w) / Math.max(dim.w, 1);
    const next = strokes.filter(
      (s) => !s.points.some((p) => distance([p[0], p[1]], xy) < radius),
    );
    if (next.length !== strokes.length) emit(next);
  }

  const paths = useMemo(
    () =>
      strokes.map((s) => ({
        d: strokeToPath(s, smoothing, pressureSensitive),
        color: s.color,
      })),
    [strokes, smoothing, pressureSensitive],
  );
  const previewPath = drawing
    ? strokeToPath(drawing, smoothing, pressureSensitive)
    : null;

  const clearAll = useCallback(() => {
    pushHistory(strokesRef.current);
    emit([]);
  }, [pushHistory, emit]);

  async function exportPng() {
    if (!strokes.length) {
      toast.warn("Nothing to export", "Draw something first.");
      return;
    }
    try {
      const w = baseDim.w;
      const h = baseDim.h;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#0b0b10"/>${paths
        .map((p) => `<path d="${p.d}" fill="${p.color}"/>`)
        .join("")}</svg>`;
      const svgBlob = new Blob([svg], { type: "image/svg+xml" });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.crossOrigin = "anonymous";
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        toast.error("Could not create canvas");
        return;
      }
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("img load failed"));
        img.src = url;
      });
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const dataUrl = canvas.toDataURL("image/png");
      const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
      const r = await ipc.files.saveImage({
        defaultName: `sketch-${Date.now()}.png`,
        bytesBase64: base64,
      });
      if (r) toast.success("Saved sketch", r.savedTo);
    } catch (err) {
      log.error("drawing", "export PNG failed", err);
      toast.error("Could not save sketch");
    }
  }

  useEffect(() => {
    if (!active) return;
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable)
      )
        return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "p") {
        e.preventDefault();
        setTool("pen");
      } else if (k === "e") {
        e.preventDefault();
        setTool("eraser");
      } else if (k === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (k === "y") {
        e.preventDefault();
        redo();
      } else if (k === "[") {
        e.preventDefault();
        if (tool === "pen") {
          const i = PEN_PRESETS.indexOf(size);
          setSize(PEN_PRESETS[Math.max(0, (i === -1 ? 2 : i) - 1)]);
        } else {
          const i = ERASER_PRESETS.indexOf(eraserSize);
          setEraserSize(ERASER_PRESETS[Math.max(0, (i === -1 ? 2 : i) - 1)]);
        }
      } else if (k === "]") {
        e.preventDefault();
        if (tool === "pen") {
          const i = PEN_PRESETS.indexOf(size);
          setSize(
            PEN_PRESETS[
              Math.min(PEN_PRESETS.length - 1, (i === -1 ? 2 : i) + 1)
            ],
          );
        } else {
          const i = ERASER_PRESETS.indexOf(eraserSize);
          setEraserSize(
            ERASER_PRESETS[
              Math.min(ERASER_PRESETS.length - 1, (i === -1 ? 2 : i) + 1)
            ],
          );
        }
      } else if (k === "c" && e.shiftKey === false) {
        e.preventDefault();
        clearAll();
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [active, tool, size, eraserSize, undo, redo, clearAll]);
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    if (!active || !settingsRef.current) return;
    const patch: Partial<typeof settingsRef.current> = {};
    if (color !== settingsRef.current.penColor) patch.penColor = color;
    if (size !== settingsRef.current.penSize) patch.penSize = size;
    if (eraserSize !== settingsRef.current.eraserSize)
      patch.eraserSize = eraserSize;
    if (Object.keys(patch).length === 0) return;
    const id = window.setTimeout(() => void updateSettings(patch), 600);
    return () => window.clearTimeout(id);
  }, [active, color, size, eraserSize, updateSettings]);

  const layerHidden = !overlaysVisible && !active;
  const viewBox = `0 0 ${baseDim.w} ${baseDim.h}`;

  return (
    <>
      {!layerHidden && (paths.length > 0 || active) && (
        <div
          ref={layerRef}
          className="absolute inset-0 z-20 pointer-events-none"
          aria-hidden="true"
        >
          <svg
            width="100%"
            height="100%"
            viewBox={viewBox}
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            {paths.map((p, i) => (
              <path key={i} d={p.d} fill={p.color} />
            ))}
          </svg>
        </div>
      )}

      <AnimatePresence>
        {active && (
          <>
            <motion.div
              ref={containerRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="absolute inset-0 z-30"
              style={{
                touchAction: "none",
                cursor: tool === "eraser" ? "none" : "crosshair",
              }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerLeave}
              onPointerLeave={onPointerLeave}
            >
              <svg
                width="100%"
                height="100%"
                viewBox={viewBox}
                preserveAspectRatio="none"
                className="pointer-events-none"
              >
                {previewPath && drawing && (
                  <path d={previewPath} fill={drawing.color} opacity={0.9} />
                )}
              </svg>

              {tool === "eraser" && cursor && (
                <div
                  className="pointer-events-none absolute rounded-full border border-accent/80 bg-accent/10"
                  style={{
                    width: eraserSize,
                    height: eraserSize,
                    left: cursor.x - eraserSize / 2,
                    top: cursor.y - eraserSize / 2,
                  }}
                />
              )}

              {tool === "pen" && cursor && (
                <div
                  className="pointer-events-none absolute rounded-full border border-white/40"
                  style={{
                    width: Math.max(size, 6),
                    height: Math.max(size, 6),
                    left: cursor.x - Math.max(size, 6) / 2,
                    top: cursor.y - Math.max(size, 6) / 2,
                    background: color,
                    boxShadow: `0 0 0 1px ${color}40`,
                  }}
                />
              )}

              <div className="pointer-events-none absolute inset-0 ring-1 ring-accent/30" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              style={{ x: "-50%" }}
              className="absolute top-3 left-1/2 z-40 glass rounded-xl shadow-soft px-2.5 py-2 flex items-center gap-2 max-w-[calc(100%-1.5rem)]"
            >
              <Tooltip label="Pen" shortcut="P">
                <button
                  onClick={() => setTool("pen")}
                  className={cn(
                    "h-8 px-2.5 rounded-md flex items-center gap-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
                    tool === "pen"
                      ? "bg-accent/20 text-accent"
                      : "text-text-dim hover:bg-surface-3",
                  )}
                >
                  <Pen size={14} />
                  Pen
                </button>
              </Tooltip>
              <Tooltip label="Eraser" shortcut="E">
                <button
                  onClick={() => setTool("eraser")}
                  className={cn(
                    "h-8 px-2.5 rounded-md flex items-center gap-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
                    tool === "eraser"
                      ? "bg-accent/20 text-accent"
                      : "text-text-dim hover:bg-surface-3",
                  )}
                >
                  <Eraser size={14} />
                  Eraser
                </button>
              </Tooltip>
              <div className="h-6 w-px bg-border" />

              {tool === "pen" ? (
                <>
                  <ColorSwatch
                    value={color}
                    swatches={COLOR_SWATCHES}
                    onChange={setColor}
                    trigger={
                      <button
                        className="h-7 w-7 rounded-full border border-border-strong shadow-inner focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                        style={{ background: color }}
                        title={`Pen color (${color})`}
                      />
                    }
                  />
                  <div className="flex items-center gap-1">
                    {PEN_PRESETS.map((s) => (
                      <Tooltip key={s} label={`${s}px`}>
                        <button
                          onClick={() => setSize(s)}
                          className={cn(
                            "h-7 w-7 rounded flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
                            size === s
                              ? "bg-surface-3 text-accent"
                              : "text-text-dim hover:bg-surface-3",
                          )}
                        >
                          <span
                            className="rounded-full bg-current"
                            style={{
                              width: Math.max(3, s / 1.4),
                              height: Math.max(3, s / 1.4),
                            }}
                          />
                        </button>
                      </Tooltip>
                    ))}
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={48}
                    value={size}
                    onChange={(e) => setSize(Number(e.target.value))}
                    className="w-20 accent-accent"
                    title={`Custom size: ${size}px`}
                  />
                </>
              ) : (
                <>
                  <Tooltip label={`Eraser size: ${eraserSize}px`}>
                    <span className="text-text-dim flex items-center">
                      <Circle size={12} />
                    </span>
                  </Tooltip>
                  <div className="flex items-center gap-1">
                    {ERASER_PRESETS.map((s) => (
                      <Tooltip key={s} label={`${s}px`}>
                        <button
                          onClick={() => setEraserSize(s)}
                          className={cn(
                            "h-7 w-7 rounded flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
                            eraserSize === s
                              ? "bg-surface-3 text-accent"
                              : "text-text-dim hover:bg-surface-3",
                          )}
                        >
                          <span
                            className="rounded-full border border-current"
                            style={{
                              width: Math.max(6, s / 3),
                              height: Math.max(6, s / 3),
                            }}
                          />
                        </button>
                      </Tooltip>
                    ))}
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={120}
                    value={eraserSize}
                    onChange={(e) => setEraserSize(Number(e.target.value))}
                    className="w-20 accent-accent"
                    title={`Custom eraser: ${eraserSize}px`}
                  />
                </>
              )}

              <div className="h-6 w-px bg-border" />
              <Tooltip label="Undo" shortcut="Z">
                <button
                  onClick={undo}
                  disabled={past.length === 0}
                  className="h-8 w-8 rounded text-text-dim hover:text-text hover:bg-surface-3 flex items-center justify-center disabled:opacity-30 disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                >
                  <RotateCcw size={14} />
                </button>
              </Tooltip>
              <Tooltip label="Redo" shortcut="Y">
                <button
                  onClick={redo}
                  disabled={future.length === 0}
                  className="h-8 w-8 rounded text-text-dim hover:text-text hover:bg-surface-3 flex items-center justify-center disabled:opacity-30 disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                >
                  <RotateCw size={14} />
                </button>
              </Tooltip>
              <Tooltip label="Toggle overlay visibility">
                <button
                  onClick={() =>
                    void updateSettings({ penShowOverlays: !overlaysVisible })
                  }
                  className={cn(
                    "h-8 w-8 rounded flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
                    overlaysVisible
                      ? "text-text-dim hover:text-text hover:bg-surface-3"
                      : "text-warn hover:bg-warn/10",
                  )}
                >
                  {overlaysVisible ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
              </Tooltip>
              <Tooltip label="Clear all" shortcut="C">
                <button
                  onClick={clearAll}
                  className="h-8 w-8 rounded text-text-dim hover:text-danger hover:bg-danger/10 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                >
                  <Trash2 size={14} />
                </button>
              </Tooltip>
              <Tooltip label="Export as PNG">
                <button
                  onClick={exportPng}
                  className="h-8 w-8 rounded text-text-dim hover:text-accent hover:bg-accent/10 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                >
                  <Download size={14} />
                </button>
              </Tooltip>
              <div className="h-6 w-px bg-border" />
              <Tooltip label="Exit pen mode" shortcut="Esc">
                <button
                  onClick={onExit}
                  className="h-8 px-3 rounded-md flex items-center gap-1.5 text-xs bg-surface-3 hover:bg-surface text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                >
                  <X size={14} />
                  Exit
                </button>
              </Tooltip>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
