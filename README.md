# Notepad++ Creator

A dark-aesthetic desktop notepad built for content creators and script writers.

## Features

- Rich text editor with multiple fonts, colors, highlights, alignment, lists
- Bilingual grammar checking (English + Arabic) via LanguageTool
- Translation panel via MyMemory (free) or Google Translate (with your API key)
- Inline sketch blocks and full-document pen overlay (perfect-freehand on canvas)
- Image insertion: drag/drop, paste from clipboard, float left/right beside text
- Library sidebar + tabs for organizing scripts
- Smooth Framer Motion animations throughout
- Auto-save to a local library folder
- RTL auto-detect for Arabic blocks

## Tech Stack

- Electron (with `electron-vite`) + React 18 + TypeScript
- Tailwind CSS + Framer Motion + Radix UI
- Tiptap (ProseMirror) for the editor
- perfect-freehand for the drawing
- Zustand for state, electron-store for settings

## Development

```bash
npm install
npm run dev
```

## Build a Windows installer

```bash
npm run dist:win
```

The installer will be produced in the `release/` folder.

## Where are my scripts stored?

Locally on your computer at:

```
%APPDATA%/Notepad++ Creator/library/
```

Each script is its own folder with `doc.json`, `meta.json`, an `assets/` folder for images, and a `drawings/` folder for overlay strokes.
