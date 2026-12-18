# Changelog

All notable changes to **AnimationVideo** are documented in this file.

## [0.3.0] — 2026-12-17

### Added
- **Prompt-to-Video Studio UI (`src/app/page.tsx`):**
  - Warm Cream & Amber Neo-Brutalist interface inspired by Gitingest, with themed scrollbars (`src/app/globals.css`) and full mobile responsiveness (`270×480` mobile / `324×576` desktop 9:16 stage).
  - Centered **Studio** and **OBS Overlay** (`/overlay` Coming Soon) navigation, live **GitHub ★** star badge, and single **Generate** action with busy-state button locking.
  - **Duration Selector** (`5s`, `10s`, `15s`, `20s`, `30s`, `45s`) wired end-to-end through scene generation, timeline, captions, audio, and export.
  - **Dynamic Gemini Model Lookup (`src/app/api/gemini-models/route.ts`):** Automatically fetches available `generateContent` models for the user's saved Gemini API key in a themed dropdown.
  - **`httpOnly` Cookie Key Storage (`src/app/api/key/route.ts`):** Securely stores the Gemini API key in an `httpOnly` cookie and displays the masked token in the settings modal.
- **Second-by-Second Generated Breakdown:**
  - Collapsible, scrollable per-second breakdown showing **Scene**, **Voice**, and **Caption** for every second (`0s – 1s`, `1s – 2s`, ...), with an inline **Human Voiceover** selector (`Guy (US)`, `Jenny (US)`, `Prabhat (IN)`, `Neerja (IN)`, `No Voice`) and **Captions: ON/OFF** toggle.
- **Human Neural Voiceover & Synced Captions:**
  - `scripts/voiceover.mjs` synthesizes neural speech via `edge-tts` mixed with a soft background synth (`ffmpeg` EQ, compression, and limiter), with automatic fallback to `scripts/audio.mjs` when offline/serverless.
  - On-screen Instagram-safe captions (`y = 1350`) rendered directly on `<canvas>` in sync with `SPEC.timeline` and `voiceText`.
- **Upgraded Procedural Scene Engine (`src/lib/customScene.ts`):**
  - 7 multi-layered HTML5 Canvas 2D + GSAP themes: `space`, `cyberpunk`, `ocean`, `nature`, `tech`, `finance`, and `abstract`.
- **Pure JavaScript Render Pipeline (`scripts/`):**
  - Replaced Python studio scripts with `scripts/anim.mjs`, `scripts/audio.mjs`, `scripts/prepare_preview.mjs`, and `scripts/build_scene.mjs`.
- **Hybrid Local & Vercel Deployment Support:**
  - `src/app/api/capabilities/route.ts` detects local vs. Vercel (`process.env.VERCEL`).
  - Stateless `srcDoc` live preview (`src/app/api/preview/route.ts`) with bundled `gsap` npm fallback and `data:audio/wav` URLs.
  - Client-side `MediaRecorder` + `canvas.captureStream(30)` + `AudioContext` video export on Vercel, while preserving local HyperFrames + FFmpeg MP4 rendering and `Recent Renders` (`GET`/`DELETE /api/jobs`) with `206 Partial Content` range streaming.
- **Branding, Demo & Docs:**
  - Neo-Brutalist Cream-Amber stacked layers logo (`public/logo.svg`, `src/app/icon.svg`).
  - 36.5s 1080×1920 Instagram Reels demo video with neural voiceover and synced captions (`docs/animationvideo-demo.mp4`, `docs/animationvideo-demo.sheet.jpg`, `scripts/make_demo.mjs`).
  - Added `CONTRIBUTING.md`, updated `README.md`, and updated `LICENSE` (Sanjay Paswan).
