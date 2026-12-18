<h1 align="center">
  <img src="public/logo.svg" alt="AnimationVideo Logo" width="44" height="44" align="absmiddle" />&nbsp; AnimationVideo
</h1>

A mobile-responsive **AI Motion Graphics Studio** that turns natural-language prompts into animated videos (`9:16`, `16:9`, or `1:1`, `720p` / `1080p`) with human neural voiceovers, synced captions, and background soundtracks.

<p align="center">
  <img src="docs/animationvideo-demo.gif" alt="AnimationVideo Demo — Prompt to 1080x1920 Vertical Video" width="280" />
</p>

## Generation Modes

1. **Freeform AI Mode (Default):** Describe any video concept in plain language — no predefined style template required. AI (Google Gemini / NVIDIA NIM) or the built-in Storyboard Engine generates a validated multi-scene `FreeformVideoSpec` with custom SVG/shape/chart/particle animations, camera motion, transitions, voiceover, and synced captions.
2. **Style-Based Mode:** Choose from all 13 built-in styles (`PS2 Scene`, `Sims 2004`, `Roblox World`, `Anthropic Horizon`, `Vox`, `Low Poly`, `Minecraft`, `Kurzgesagt`, `Dan Koe`, `Map Route`, `Breakdown`, `Graph`, `Minimalistic Graphics`) and customize parameters in `SpecEditor`.

## What It Does

1. **Type a Prompt & Configure Output:** Enter any scene idea, switch between **Freeform AI** and **Style-Based**, pick Aspect Ratio (`9:16`, `16:9`, `1:1`), Resolution (`1080p`, `720p`), Duration (`15s–45s`), Voiceover & Music toggles, and an available Gemini or NVIDIA NIM model.
2. **Storyboard & Breakdown Editor:** Generates a per-second **Breakdown** and an interactive **Storyboard & Scene Editor** (`SpecEditor`) where you can edit scene descriptions, colors, durations, camera motion, transitions, visual elements, reorder scenes, or regenerate scenes.
3. **Preview Live & Export:** Watch the live preview with TTS-synced captions and audio in your browser, then click **Generate Video** to render an MP4 + contact sheet locally (or export directly in-browser on Vercel).

## Features

- **Prompt-to-Scene Generation:** Describe any scene and generate a custom HTML5 Canvas + GSAP animation (`1080×1920`, 30 fps) using **Gemini AI** (auto-fetching available models for your key via `/api/gemini-models`) or the built-in **Procedural Scene Engine** (works offline with zero API keys).
- **Duration & Model Controls:** Choose video duration (`5s`–`45s`) and pick from available Gemini models before generating.
- **Second-by-Second Breakdown:** Collapsible, scrollable per-second timeline showing **Scene**, **Voice**, and **Caption** beats, with inline **Human Voiceover** (`Guy (US)`, `Jenny (US)`, `Prabhat (IN)`, `Neerja (IN)`, `No Voice`) and **Captions: ON/OFF** controls.
- **Human Neural Voiceover & Synced Audio:** `scripts/voiceover.mjs` combines `edge-tts` neural narration with a pure JavaScript WAV synthesizer (`scripts/audio.mjs`) via `ffmpeg`, plus synced on-screen Instagram-safe captions.
- **Instant 9:16 Live Preview:** Stateless `srcDoc` preview with synced audio playback and manual Play / Mute controls (no auto-play on load).
- **Dual-Mode Export (Local & Vercel):**
  - **Local:** Full **HyperFrames + FFmpeg** MP4 rendering (`spec.mp4`), Instagram safe-area contact sheet (`spec.sheet.jpg`), and `Recent Renders` history with Clear support.
  - **Vercel:** Automatic browser-side `MediaRecorder` + `canvas.captureStream(30)` + `AudioContext` video export.
- **Neo-Brutalist Studio UI:** Mobile-responsive warm-cream & amber interface with themed scrollbars, `httpOnly` cookie key storage, and an `/overlay` Coming Soon workspace.

## Prerequisites

- **Node.js 18+** (with `npm` / `npx`)
- **Local MP4 rendering & neural voiceover (optional for cloud):** `ffmpeg` & `ffprobe` on `PATH`, and `python -m pip install edge-tts`

## Quick Start

```bash
git clone https://github.com/paswans05/AnimationVideo.git
cd AnimationVideo
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Optional: Gemini API Key

- Click **Set Key** in the Studio header to store your key securely in an `httpOnly` cookie (available models are fetched automatically), or
- Set `GEMINI_API_KEY` in `.env` / `.env.local` (or in Vercel Project Environment Variables).

Without a key, the Studio automatically uses its built-in Procedural Scene Engine.

## Project Structure

```text
src/
  app/
    page.tsx                          Studio UI (mobile responsive)
    overlay/page.tsx                  OBS Overlay Studio (Coming Soon)
    icon.svg                          App favicon
    globals.css                       Tailwind + Neo-Brutalist scrollbars
    api/
      capabilities/route.ts           Local vs Vercel capability detection
      gemini-models/route.ts          Fetches available Gemini models for key
      generate/route.ts               Prompt -> custom scene, narration & timeline
      key/route.ts                    httpOnly cookie storage for Gemini key
      preview/route.ts                Stateless srcDoc preview + base64 audio
      preview-file/[...path]/route.ts Serves preview assets
      render/route.ts                 Background MP4 render job (local)
      jobs/                           Job status & Clear history
      media/[jobId]/[filename]/       MP4 (206 range streaming) & contact sheet
  lib/
    customScene.ts                    7 procedural themes, captions & timeline
    jobs.ts                           Job persistence (.jobs/)
    paths.ts                          Local & Vercel (/tmp) paths
scripts/
  anim.mjs                            Asset prep, HyperFrames render, FFmpeg mux & sheet
  audio.mjs                           Pure JS 44.1 kHz stereo WAV synthesizer
  voiceover.mjs                       edge-tts neural voiceover + FFmpeg mixer
  prepare_preview.mjs                 Live preview builder
  build_scene.mjs                     MP4 + audio + contact sheet builder
  make_demo.mjs                       36.5s Instagram Reels demo generator
docs/
  animationvideo-demo.mp4             36.5s demo reel with voiceover & captions
  animationvideo-demo.sheet.jpg       Instagram safe-area contact sheet
public/logo.svg                       AnimationVideo logo
```

## Built-in Themes & Skills

- **7 Procedural Scene Themes** (`src/lib/customScene.ts`): `space`, `cyberpunk`, `ocean`, `nature`, `tech`, `finance`, and `abstract`.
- **13 Classic Skills** (`skills/`): `ps2`, `sims`, `roblox`, `anthropic`, `vox`, `low-poly`, `minecraft`, `kurzgesagt`, `dan-koe`, `map-route`, `breakdown`, `graph`, and `minimalistic-graphics`.

## Changelog & Contributing

- See [CHANGELOG.md](CHANGELOG.md) for the full release history.
- Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add new themes, skills, or audio presets.

## License

MIT — Copyright (c) 2026 [Sanjay Paswan](LICENSE)
