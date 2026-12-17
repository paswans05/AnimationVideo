# Contributing to AnimationVideo

Thanks for your interest in contributing to **AnimationVideo**! Whether you want to add new procedural animation themes, build new Three.js/GSAP skills, improve audio synthesis, or enhance the Studio UI, your PRs are welcome.

## Ways to Contribute

1. **Add a New Procedural Scene Theme** (`src/lib/customScene.ts`)
   - Add keyword detection in `detectTheme(prompt)` with a custom color palette (`bg1`, `bg2`, `accent`, `accent2`).
   - Add a `drawThemeScene` branch using HTML5 Canvas 2D + GSAP (`t` in seconds, `p` normalized `0..1`, `1080×1920` vertical canvas).
   - Keep text inside Instagram's safe area (`top >= 220px`, `bottom <= 1500px`).

2. **Add a New Animation Skill** (`skills/<your-skill>/`)
   - Create `skills/<your-skill>/template.html` following the HyperFrames timeline contract:
     - `<div id="root" data-composition-id="main" data-start="0" data-duration="__DURATION__" data-fps="30" data-width="1080" data-height="1920">`
     - Read `const SPEC = __SPEC__;`
     - Register `window.__timelines['main'] = tl;`
   - Register your skill's defaults & metadata in `scripts/anim.mjs` (`SKILL_META`) and `src/lib/skills.ts`.

3. **Add a New Audio Soundtrack Preset** (`scripts/audio.mjs`)
   - Add a new musical scale and synth voice/envelope in `generateAudioWav`.

## Local Development

```bash
npm install
npm run dev
```

Before opening a Pull Request, please verify:

```bash
npm run build
```
