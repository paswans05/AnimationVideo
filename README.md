<h1 align="center">
  <img src="public/logo.svg" alt="AnimationVideo Logo" width="44" height="44" align="absmiddle" />&nbsp; AnimationVideo
</h1>



A prompt-to-video animation studio that turns natural-language prompts into **1080×1920 vertical MP4 videos** with synchronized soundtracks — rendered locally on your machine.

## Features

- **Prompt-to-Scene Generation:** Describe any scene and generate a custom HTML5 Canvas + GSAP animation (`1080×1920`, 30 fps) using **Gemini AI** (`gemini-2.5-flash`) or the built-in **Procedural Scene Engine** (works offline with zero API keys).
- **Synchronized Audio Soundtrack:** Pure JavaScript WAV synthesizer (`scripts/audio.mjs`) with `Auto`, `Ambient`, `Electronic`, `Cinematic`, `Retro`, and `Mute` modes — played in live preview and muxed into the final MP4 via `ffmpeg`.
- **Instant 9:16 Live Preview:** Preview animations and audio immediately in the browser before rendering, plus inspect or edit the generated HTML5 + GSAP code.
- **MP4 & Contact Sheet Export:** Renders high-quality MP4 videos via **HyperFrames** and generates an Instagram Reels safe-area contact sheet (`spec.sheet.jpg`).
- **Neo-Brutalist Studio UI:** Clean warm-cream and amber developer-focused interface.

## Prerequisites

- **Node.js 18+** (with `npm` / `npx`)
- **ffmpeg** & **ffprobe** on your `PATH`

## Quick Start

```bash
git clone https://github.com/paswans05/AnimationVideo.git
cd AnimationVideo
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Optional: Gemini API Key

For AI-authored custom scenes tailored to any prompt, either:
- Click **Set Gemini Key** in the Studio header, or
- Set `GEMINI_API_KEY` in `.env.local` before starting `npm run dev`.

Without a key, the Studio automatically uses its built-in Procedural Scene Engine.

## Project Structure

```text
src/
  app/
    page.tsx                          Studio UI
    icon.svg                          App favicon
    api/
      generate/route.ts               Prompt -> custom scene (Gemini + procedural fallback)
      preview/route.ts                Prepares live 9:16 preview + audio.wav
      preview-file/[...path]/route.ts Serves preview assets
      render/route.ts                 Background MP4 render job
      jobs/                           Job status & render history
      media/[jobId]/[filename]/       MP4 (206 range streaming) & contact sheet
  lib/
    customScene.ts                    Procedural HTML5 Canvas + GSAP scene generator
    jobs.ts                           Job persistence (.jobs/)
    paths.ts                          Workspace paths
scripts/
  anim.mjs                            Asset preparation, HyperFrames render, FFmpeg muxing & sheet
  audio.mjs                           Pure JS 44.1 kHz stereo WAV soundtrack synthesizer
  prepare_preview.mjs                 Live preview builder
  build_scene.mjs                     MP4 + audio + contact sheet builder
kit/                                  Bundled fonts, GSAP, and Three.js assets
public/logo.svg                       AnimationVideo logo
```

## Built-in Themes & Skills

- **7 Procedural Scene Themes** (`src/lib/customScene.ts`): `space` (Mars launch, nebulae, spiral galaxy), `cyberpunk` (synthwave sun, neon skyline, hover-cars), `ocean` (layered waves, horizon glow), `nature` (sunrise, atmospheric mountains), `tech` (quantum core, neural network), `finance` (animated area/bar chart, trendline), and `abstract`.
- **13 Classic Skills** (`skills/`): `ps2`, `sims`, `roblox`, `anthropic`, `vox`, `low-poly`, `minecraft`, `kurzgesagt`, `dan-koe`, `map-route`, `breakdown`, `graph`, and `minimalistic-graphics` — all verified with `scripts/prepare_preview.mjs` and `scripts/build_scene.mjs`.

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add new procedural themes, GSAP/Three.js skills, or audio presets.

## License

MIT
