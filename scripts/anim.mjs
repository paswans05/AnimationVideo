import fs from 'fs';
import path from 'path';
import { execFileSync, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const REPO_ROOT = path.resolve(__dirname, '..');
export const KIT_DIR = path.join(REPO_ROOT, 'kit');
export const SKILLS_DIR = path.join(REPO_ROOT, 'skills');
export const HYPERFRAMES = 'hyperframes@0.8.34';
export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const SAFE_TOP = 220;
export const SAFE_BOTTOM = 1500;
export const SAFE_SIDE = 100;

export const SKILL_META = {
  ps2: { duration: 4.4, three: true, defaults: { title: 'MISSION PASSED', sub: 'home before bingo', prompt: 'Press ✕ to drift', plate: 'NANA', car: '#d8c49a', cardigan: '#e0568c', stars: 5 } },
  sims: { duration: 4.4, three: true, defaults: { lines: ['New skill: Cooking', 'level 0'], needs: ['Hunger', 'Fun', 'Comfort', 'Energy'], wallpaper: 'teal', shirt: '#6a5136' } },
  roblox: { duration: 4.4, three: true, defaults: { lines: ['the floor', 'is', 'LAVA'], oof: 'oof', board: ['NO', 'RUNNING'], hoodie: '#2f6bff', beanie: '#ffc928' } },
  anthropic: { duration: 4.4, three: false, defaults: { title: 'Keep going', worlds: ['savanna', 'steppe', 'sea', 'dune', 'ice', 'orbit', 'moon', 'mars'], grain: 1 } },
  vox: { duration: 4.4, three: true, defaults: { title: ['Why planes', 'avoid Tibet'], highlight: 'Tibet', label: 'avg 14,800 ft', region: 'TIBET', from: 'EUROPE', to: 'EAST ASIA', accent: '#ffd800', line: '#e0261c' } },
  'low-poly': { duration: 4.8, three: true, defaults: { lines: ['he waited every day', 'for almost 10 years'], sign: 'SHIBUYA', prev: 'EBISU', next: 'HARAJUKU', snow: true } },
  minecraft: { duration: 4.0, three: true, defaults: { lines: ['block by block', 'home.'] } },
  kurzgesagt: { duration: 4.0, three: false, defaults: { lines: ['Could every planet fit', 'between Earth and the Moon?', 'At its farthest, yes.'], tag: 'They all fit' } },
  'dan-koe': { duration: 4.0, three: false, defaults: { lines: ['one choice.', 'then the next.'], depth: 9, seed: 5, light: false } },
  'map-route': { duration: 4.0, three: true, defaults: { destination: 'Central Gym', minutes: 12, distance: 2.8, unit: 'km', places: ['North Quay', 'Botanic Gardens', 'Market Hall', 'Elm Park', 'The Canal'], accent: '#2f7cf6', seed: 7 } },
  breakdown: { duration: 4.2, three: true, defaults: { title: 'Phone', subtitle: 'Exploded view', labels: [['Cover glass', 'toughened · 0.6 mm'], ['OLED display', '6.3 in · 120 Hz'], ['Titanium frame', 'grade 5 · 7.8 mm'], ['Logic board', '3 nm chip · 8 GB'], ['Battery', '3,582 mAh'], ['Back glass', 'matte · magnet ring']], time: '9:41', date: 'Saturday 1 November', accent: '#F08A5D' } },
  graph: { duration: 4.0, three: false, defaults: { label: '', values: null, labels: [], final: null, prefix: '', suffix: '', decimals: 0, dark: false } },
  'minimalistic-graphics': { duration: 4.0, three: false, defaults: { lines: ['every step feels small.', 'until you look back.'], steps: 5, light: false } },
};

function linkOrCopy(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  try {
    fs.linkSync(src, dst);
  } catch {
    fs.copyFileSync(src, dst);
  }
}

function resolveGsapPath() {
  const candidates = [
    path.join(KIT_DIR, 'vendor', 'gsap.min.js'),
    path.join(REPO_ROOT, 'node_modules', 'gsap', 'dist', 'gsap.min.js'),
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

export function checkSetup(three) {
  const missing = [];
  if (!resolveGsapPath()) {
    missing.push('GSAP');
  }
  if (three && !fs.existsSync(path.join(KIT_DIR, 'node_modules', 'three', 'build', 'three.module.js'))) {
    missing.push('three.js');
  }
  if (missing.length > 0) {
    throw new Error(`${missing.join(' and ')} not found: run npm install or bash "${KIT_DIR}/setup.sh" once`);
  }
}

export function computeDuration(skillId, spec) {
  let dur;
  if (skillId === 'custom') {
    dur = Number(spec.duration ?? 4.5);
  } else if (skillId === 'dan-koe') {
    const depth = Number(spec.depth ?? 9);
    dur = 0.3 + (depth - 1) * 0.25 + 0.27 + 1.43;
  } else if (skillId === 'minimalistic-graphics') {
    const n = Number(spec.steps ?? 5);
    const step = Math.min(0.5, Math.max(0.3, 1.6 / (n - 1)));
    dur = 0.42 + step * (n - 2) + 0.58 + 1.6;
  } else {
    dur = SKILL_META[skillId]?.duration ?? 4.0;
  }
  return dur + Number(spec.hold ?? 0);
}

export function loadSpec(skillId, specPath) {
  const raw = JSON.parse(fs.readFileSync(specPath, 'utf-8').replace(/^\uFEFF/, ''));
  if (skillId === 'custom') {
    return raw;
  }
  const meta = SKILL_META[skillId];
  if (!meta) throw new Error(`Unknown skill: ${skillId}`);

  const merged = { ...structuredClone(meta.defaults), ...raw };
  if (skillId === 'vox' && !merged.world) {
    const worldPath = path.join(SKILLS_DIR, 'vox', 'world.json');
    if (fs.existsSync(worldPath)) {
      merged.world = JSON.parse(fs.readFileSync(worldPath, 'utf-8'));
    }
  }
  return merged;
}

export function prepare(templatePath, spec, dur, workDir, three = false) {
  if (fs.existsSync(workDir)) {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
  fs.mkdirSync(workDir, { recursive: true });

  const html = fs.readFileSync(templatePath, 'utf-8');
  const data = JSON.stringify(spec).replace(/<\//g, '<\\/');
  let outHtml = html.replace(/__SPEC__/g, data).replace(/__DURATION__/g, dur.toFixed(3));

  if (
    spec?.ttsSynced &&
    Array.isArray(spec.captions) &&
    spec.captions.length > 0 &&
    spec.showCaptions !== false &&
    !html.includes('ttsSynced')
  ) {
    // Disable any hardcoded unsynced drawCaption()/drawCaptions() calls in AI HTML
    outHtml = outHtml.replace(/(?<!function\s+)\bdrawCaptions?\s*\([^)]*\)\s*;/g, '');
    const capData = JSON.stringify(spec.captions).replace(/<\//g, '<\\/');
    const accentColor = JSON.stringify(String(spec.accent || '#fbbf24'));
    const outW = Number(spec?.width) || W;
    const outH = Number(spec?.height) || H;
    const capY = outH > outW ? Math.round(outH * 0.703) : Math.round(outH * 0.82);
    const capFont = Math.round(Math.min(outW, outH) * 0.033);
    const overlayScript = `
<canvas id="__tts_cap" width="${outW}" height="${outH}" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:50"></canvas>
<script>
(function(){
  const c = document.getElementById('__tts_cap');
  if (!c) return;
  const ctx = c.getContext('2d');
  const CAPS = ${capData};
  const ACCENT = ${accentColor};
  let lastKey = '';
  function drawCap(t) {
    const active = CAPS.find((x) => t >= x[0] && t <= x[1]);
    const key = active ? active[0] + ':' + active[2] : 'none';
    if (key === lastKey) return;
    lastKey = key;
    ctx.clearRect(0, 0, ${outW}, ${outH});
    if (!active) return;
    const text = String(active[2] || '').trim();
    if (!text) return;
    ctx.save();
    ctx.font = '700 ${capFont}px Poppins, sans-serif';
    const tw = Math.min(${Math.round(outW * 0.86)}, ctx.measureText(text).width + 64);
    const th = ${Math.round(capFont * 2.1)};
    const cx = ${Math.round(outW / 2)}, cy = ${capY};
    ctx.fillStyle = 'rgba(9, 9, 11, 0.92)';
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cx - tw / 2, cy, tw, th, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, cy + ${Math.round(capFont * 1.38)}, ${Math.round(outW * 0.8)});
    ctx.restore();
  }
  function hook() {
    const tl = window.__timelines && window.__timelines['main'];
    if (!tl || !window.gsap) return setTimeout(hook, 30);
    drawCap(tl.time());
    window.gsap.ticker.add(() => drawCap(tl.time()));
  }
  hook();
})();
</script>`;
    outHtml = outHtml.includes('</body>')
      ? outHtml.replace('</body>', `${overlayScript}\n</body>`)
      : `${outHtml}\n${overlayScript}`;
  }

  fs.writeFileSync(path.join(workDir, 'index.html'), outHtml, 'utf-8');

  const fontsDir = path.join(KIT_DIR, 'fonts');
  if (fs.existsSync(fontsDir)) {
    for (const file of fs.readdirSync(fontsDir)) {
      if (file.endsWith('.woff2')) {
        linkOrCopy(path.join(fontsDir, file), path.join(workDir, 'fonts', file));
      }
    }
  }

  const gsapSrc = resolveGsapPath();
  if (gsapSrc) {
    linkOrCopy(gsapSrc, path.join(workDir, 'vendor', 'gsap.min.js'));
  }

  if (three) {
    const t = path.join(KIT_DIR, 'node_modules', 'three');
    linkOrCopy(
      path.join(t, 'build', 'three.module.js'),
      path.join(workDir, 'vendor', 'three', 'three.module.js')
    );
    for (const rel of [
      'environments/RoomEnvironment.js',
      'geometries/RoundedBoxGeometry.js',
      'utils/BufferGeometryUtils.js',
    ]) {
      linkOrCopy(
        path.join(t, 'examples', 'jsm', rel),
        path.join(workDir, 'vendor', 'three', 'addons', rel)
      );
    }
  }
}

export function renderVideo(workDir, outMp4) {
  if (fs.existsSync(outMp4)) {
    fs.unlinkSync(outMp4);
  }
  console.log(`rendering ${path.basename(outMp4)} ...`);
  const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const res = spawnSync(
    npxCmd,
    ['--yes', HYPERFRAMES, 'render', workDir, '-o', outMp4, '--fps', String(FPS), '-q', 'high'],
    { encoding: 'utf-8', shell: process.platform === 'win32' }
  );
  if (res.stdout) process.stdout.write(res.stdout);
  if (res.stderr) process.stderr.write(res.stderr);
  if (!fs.existsSync(outMp4)) {
    throw new Error(`render failed (code ${res.status})`);
  }
}

export function createSheet(videoPath, outJpg, n = 6) {
  const probeStr = execFileSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', videoPath],
    { encoding: 'utf-8' }
  ).trim();
  let dur = 4.0, vw = W, vh = H;
  try {
    const p = JSON.parse(probeStr);
    dur = parseFloat(p?.format?.duration) || 4.0;
    vw = Number(p?.streams?.[0]?.width) || W;
    vh = Number(p?.streams?.[0]?.height) || H;
  } catch {
    // fallback defaults
  }

  const isLandscape = vw > vh;
  const isSquare = vw === vh;
  const tw = isLandscape ? 384 : isSquare ? 270 : 270;
  const th = isLandscape ? 216 : isSquare ? 270 : 480;
  const k = tw / vw;
  const draw = isLandscape || isSquare
    ? `scale=${tw}:${th}`
    : `scale=${tw}:${th},drawbox=x=${Math.round(SAFE_SIDE * k)}:y=${Math.round(SAFE_TOP * k)}:w=${Math.round(
        (vw - 2 * SAFE_SIDE) * k
      )}:h=${Math.round((SAFE_BOTTOM - SAFE_TOP) * k)}:color=red@0.8:t=2`;
  const rate = n / dur;

  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-i',
    videoPath,
    '-vf',
    `fps=${rate.toFixed(5)},${draw},tile=${n}x1`,
    '-frames:v',
    '1',
    outJpg,
  ]);
}

export function muxAudio(rawMp4, audioWav, outMp4) {
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-i',
    rawMp4,
    '-i',
    audioWav,
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-shortest',
    outMp4,
  ]);
}
