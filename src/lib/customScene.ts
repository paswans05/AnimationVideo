export interface TimelineBeat {
  range: string;
  scene: string;
  audio: string;
  caption: string;
}

export interface CustomSceneResult {
  spec: Record<string, unknown>;
  html: string;
  theme: string;
  timeline: TimelineBeat[];
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function detectTheme(prompt: string): {
  theme: 'space' | 'cyberpunk' | 'nature' | 'ocean' | 'tech' | 'finance' | 'abstract';
  bg1: string;
  bg2: string;
  accent: string;
  accent2: string;
} {
  const p = prompt.toLowerCase();
  if (/\b(space|rocket|mars|moon|planet|star|galaxy|astronaut|orbit|cosmos|nebula)\b/.test(p)) {
    return { theme: 'space', bg1: '#050816', bg2: '#130b2e', accent: '#38bdf8', accent2: '#f472b6' };
  }
  if (/\b(cyberpunk|neon|city|rain|night|car|street|tokyo|retro|synth|arcade|laser)\b/.test(p)) {
    return { theme: 'cyberpunk', bg1: '#090514', bg2: '#1e1035', accent: '#ff2e93', accent2: '#00f5d4' };
  }
  if (/\b(ocean|sea|water|wave|fish|whale|ship|island|beach|underwater)\b/.test(p)) {
    return { theme: 'ocean', bg1: '#031926', bg2: '#0b4f6c', accent: '#00e5ff', accent2: '#7bf1a8' };
  }
  if (/\b(forest|tree|mountain|sun|sunrise|sunset|nature|flower|bird|sky|cloud|fire)\b/.test(p)) {
    return { theme: 'nature', bg1: '#0f172a', bg2: '#1e293b', accent: '#fb923c', accent2: '#fde047' };
  }
  if (/\b(ai|robot|code|tech|circuit|network|neural|data|computer|future|quantum)\b/.test(p)) {
    return { theme: 'tech', bg1: '#030712', bg2: '#0f172a', accent: '#22d3ee', accent2: '#a855f7' };
  }
  if (/\b(money|finance|growth|chart|profit|startup|business|revenue|stock|invest)\b/.test(p)) {
    return { theme: 'finance', bg1: '#06120e', bg2: '#0d281f', accent: '#10b981', accent2: '#facc15' };
  }
  return { theme: 'abstract', bg1: '#09090b', bg2: '#18181b', accent: '#8b5cf6', accent2: '#ec4899' };
}

function splitBeats(prompt: string): [string, string, string] {
  const clean = prompt
    .replace(/\b(a|an|the|breathtaking|cinematic|scene|of|ultra-realistic|8k|resolution|photorealistic|textures|imax|movie|quality|wide-angle|composition|details|epic)\b/gi, ' ')
    .replace(/[,.;:]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = (clean || prompt.trim()).split(' ').filter(Boolean);
  if (words.length <= 4) {
    return [words.join(' '), '', ''];
  }
  return [words.slice(0, 3).join(' '), words.slice(3, 7).join(' '), ''];
}

export function buildNarrationForPrompt(prompt: string, theme: string): string {
  const clean = prompt
    .replace(/\bScene\s*\d+\s*:\s*/gi, ' ')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/, '');
  if (!clean) return 'Watch this custom animated scene come to life.';
  if (clean.split(' ').length >= 8) {
    return `${clean}.`;
  }
  const intros: Record<string, string> = {
    space: `Journey beyond the horizon: ${clean}.`,
    cyberpunk: `Step into the neon night: ${clean}.`,
    ocean: `Feel the rhythm of the waves: ${clean}.`,
    nature: `Witness the beauty of nature: ${clean}.`,
    tech: `Inside the future of technology: ${clean}.`,
    finance: `Watch the momentum build: ${clean}.`,
    abstract: `Experience the motion: ${clean}.`,
  };
  return intros[theme] || `${clean}.`;
}

export function buildCaptionsForPrompt(prompt: string, duration = 5.0): Array<[number, number, string]> {
  const clean = prompt
    .replace(/\bScene\s*\d+\s*:\s*/gi, ' ')
    .trim()
    .replace(/\s+/g, ' ');
  if (!clean) return [];
  const words = clean.split(' ').filter(Boolean);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += 4) {
    chunks.push(words.slice(i, i + 4).join(' '));
  }
  const step = Math.max(0.4, (duration - 0.2) / Math.max(1, chunks.length));
  return chunks.map((txt, idx) => [
    Number((0.1 + idx * step).toFixed(2)),
    Number(Math.min(duration, 0.1 + (idx + 1) * step).toFixed(2)),
    txt,
  ]);
}

const THEME_SCENE_STAGES: Record<string, string[]> = {
  space: [
    'Deep cosmic nebulae & twinkling starfield fade in above Mars',
    'Curved red Mars horizon glows as launchpad dust swirls',
    'Futuristic rocket ignites golden plasma engines at lift-off',
    'Rocket climbs rapidly leaving a fiery plasma trail behind',
    'Rocket breaks atmosphere past a distant glowing spiral galaxy',
  ],
  cyberpunk: [
    'Synthwave sun disc rises behind neon-lit skyscraper skyline',
    'Lit skyscraper windows & neon rain streaks shimmer',
    'Perspective neon highway grid illuminates in pink & cyan',
    'Speeding hover-cars race across the grid with light trails',
    'Full cyberpunk metropolis pulses with glowing title',
  ],
  ocean: [
    'Golden horizon sun glows over calm turquoise waters',
    'First ocean swell rolls in with crisp sea-foam crest',
    'Layered translucent waves build rhythm across the frame',
    'Bioluminescent light particles drift upward from the sea',
    'Serene ocean panorama settles beneath the final caption',
  ],
  nature: [
    'Warm sunrise halo expands behind distant mountain ridges',
    'Golden sun climbs higher casting light across four peaks',
    'Atmospheric mist & glowing particles drift through the air',
    'Mountain silhouettes sharpen against the radiant sky',
    'Peaceful sunrise vista holds with the closing caption',
  ],
  tech: [
    'Glowing quantum core & holographic rings initialize',
    'Neural network nodes light up with cyan & purple accents',
    'Connected data edges pulse across the quantum grid',
    'Four counter-rotating rings accelerate around the core',
    'Interconnected AI network stabilizes with final payoff',
  ],
  finance: [
    'Dark emerald backdrop illuminates with first rising bar',
    'Sequential gradient bars climb steadily upward',
    'Glowing golden trendline connects each growth milestone',
    'Final hero bar surges past target with pulsing dot',
    'Upward growth chart locks in with closing payoff',
  ],
  abstract: [
    'Glowing core & ambient light orb fade into view',
    'Holographic rings begin counter-rotating smoothly',
    'Connected geometric nodes drift in harmonic motion',
    'Vibrant light trails & particles sweep across canvas',
    'Balanced kinetic composition lands with final caption',
  ],
};

export function buildTimeline(
  theme: string,
  captions: Array<[number, number, string]>,
  voiceText: string,
  duration = 5.0,
  promptText = ''
): TimelineBeat[] {
  const sceneMatches = [...promptText.matchAll(/Scene\s*\d+\s*:\s*([^\n]+)/gi)].map((m) => m[1].trim());
  const stages = sceneMatches.length >= 2 ? sceneMatches : THEME_SCENE_STAGES[theme] || THEME_SCENE_STAGES.abstract;
  const totalSecs = Math.max(1, Math.round(duration));
  const result: TimelineBeat[] = [];

  for (let s = 0; s < totalSecs; s++) {
    const start = s;
    const end = Math.min(duration, s + 1);
    const mid = (start + end) / 2;
    const matchedCap =
      captions.find(([cs, ce]) => mid >= cs && mid <= ce)?.[2] ||
      captions[Math.min(captions.length - 1, Math.floor((s / totalSecs) * captions.length))]?.[2] ||
      '—';
    const stageIdx = Math.min(stages.length - 1, Math.floor((s / totalSecs) * stages.length));

    result.push({
      range: `${start}s – ${end}s`,
      scene: stages[stageIdx],
      audio: `"${matchedCap}"`,
      caption: matchedCap,
    });
  }
  return result;
}

export function generateProceduralScene(prompt: string, durationSec = 5.0): CustomSceneResult {
  const seed = hashString(prompt || 'AnimationVideo');
  const { theme, bg1, bg2, accent, accent2 } = detectTheme(prompt);
  const [beat1, beat2, beat3] = splitBeats(prompt);
  const duration = Math.min(60, Math.max(3, Number(durationSec) || 5.0));
  const voiceText = buildNarrationForPrompt(prompt, theme);
  const captions = buildCaptionsForPrompt(voiceText, duration);
  const timeline = buildTimeline(theme, captions, voiceText, duration, prompt);

  const spec: Record<string, unknown> = {
    title: beat1 || prompt.slice(0, 32),
    subtitle: [beat2, beat3].filter(Boolean).join(' · '),
    duration,
    accent,
    accent2,
    theme,
    seed,
    voiceText,
    captions,
    timeline,
    showCaptions: true,
    template: 'template.html',
  };

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
@font-face{font-family:'Poppins';font-weight:700;src:url(fonts/poppins-latin-700-normal.woff2) format('woff2')}
@font-face{font-family:'Poppins';font-weight:400;src:url(fonts/poppins-latin-400-normal.woff2) format('woff2')}
*{margin:0;padding:0;box-sizing:border-box}
html,body,#root{width:1080px;height:1920px;overflow:hidden;background:${bg1};font-family:'Poppins',sans-serif}
#c{position:absolute;inset:0;width:1080px;height:1920px;display:block}
.hud{position:absolute;left:96px;right:96px;top:240px;pointer-events:none}
.pill{display:inline-block;padding:10px 22px;border-radius:999px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);color:${accent};font-size:24px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:24px;backdrop-filter:blur(8px)}
.title{font-size:74px;line-height:1.12;font-weight:700;color:#ffffff;text-shadow:0 10px 40px rgba(0,0,0,0.6)}
.sub{margin-top:24px;font-size:38px;line-height:1.35;font-weight:400;color:rgba(255,255,255,0.78)}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="__DURATION__" data-fps="30" data-width="1080" data-height="1920">
  <canvas id="c" width="1080" height="1920"></canvas>
</div>
<script src="vendor/gsap.min.js"></script>
<script>
(function(){
  const gsap = window.gsap;
  const SPEC = __SPEC__;
  const DUR = Number(document.getElementById('root').dataset.duration) || 5.0;
  const ctx = document.getElementById('c').getContext('2d');
  const W = 1080, H = 1920, TAU = Math.PI * 2;

  let s = SPEC.seed || 42;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  const particles = Array.from({ length: 90 }, () => ({
    x: rnd() * W,
    y: rnd() * H,
    r: 1.5 + rnd() * 4.5,
    sp: 40 + rnd() * 160,
    ph: rnd() * TAU,
    a: 0.25 + rnd() * 0.75
  }));

  const nodes = Array.from({ length: 16 }, (_, i) => ({
    x: 160 + rnd() * 760,
    y: 720 + rnd() * 820,
    vx: (rnd() - 0.5) * 60,
    vy: (rnd() - 0.5) * 60,
    r: 8 + rnd() * 14,
    id: i
  }));

  function drawBackground(t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '${bg1}');
    g.addColorStop(1, '${bg2}');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Ambient glow orb
    const gx = W * 0.5 + Math.sin(t * 1.1) * 140;
    const gy = H * 0.62 + Math.cos(t * 0.8) * 90;
    const orb = ctx.createRadialGradient(gx, gy, 20, gx, gy, 560);
    orb.addColorStop(0, '${accent}44');
    orb.addColorStop(0.5, '${accent2}22');
    orb.addColorStop(1, 'transparent');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, W, H);
  }

  function classifyBeatScene(sceneText, fallbackTheme) {
    const s = String(sceneText || '').toLowerCase();
    if (/(character|walk|walking|boy|girl|person|hero|curious|excited)/.test(s) && !/(rocket|cyberpunk|robot)/.test(s)) return 'character';
    if (/(magic|magical|discover|surprise|happiness|enchanted|wonder|portal)/.test(s)) return 'magic';
    if (/(village|sunrise|bird|birds|tree|trees|wind|meadow|morning)/.test(s)) return 'village';
    if (/(space|rocket|mars|moon|planet|star|galaxy|orbit|cosmic|nebula|atmosphere|launch)/.test(s)) return 'space';
    if (/(cyberpunk|neon|city|rain|car|street|tokyo|synth|skyline|highway|metropolis)/.test(s)) return 'cyberpunk';
    if (/(ocean|sea|water|wave|waves|fish|whale|ship|island|beach)/.test(s)) return 'ocean';
    if (/(ai|robot|code|tech|circuit|network|neural|data|quantum|cyber)/.test(s)) return 'tech';
    if (/(money|finance|growth|chart|profit|startup|revenue|stock)/.test(s)) return 'finance';
    return fallbackTheme;
  }

  function drawThemeScene(t, p, activeBeat) {
    const baseTheme = SPEC.theme || '${theme}';
    const theme = classifyBeatScene(activeBeat && activeBeat.scene, baseTheme);

    // Particles
    for (const pt of particles) {
      let px = pt.x, py = pt.y;
      if (theme === 'space' || theme === 'cyberpunk') {
        py = (pt.y + t * pt.sp) % H;
      } else {
        py = (pt.y - t * pt.sp * 0.6 + H * 10) % H;
        px = pt.x + Math.sin(t * 2 + pt.ph) * 18;
      }
      ctx.globalAlpha = pt.a * (0.5 + 0.5 * Math.sin(t * 3 + pt.ph));
      ctx.fillStyle = theme === 'cyberpunk' ? (pt.r > 4 ? '${accent}' : '${accent2}') : '#ffffff';
      ctx.beginPath();
      if (theme === 'cyberpunk') {
        ctx.fillRect(px, py, 2.5, pt.r * 9);
      } else {
        ctx.arc(px, py, pt.r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    if (theme === 'space') {
      // Colorful cosmic nebulae & distant galaxy
      const neb1 = ctx.createRadialGradient(260, 480, 20, 260, 480, 520);
      neb1.addColorStop(0, 'rgba(168, 85, 247, 0.28)');
      neb1.addColorStop(0.5, 'rgba(56, 189, 248, 0.12)');
      neb1.addColorStop(1, 'transparent');
      ctx.fillStyle = neb1; ctx.fillRect(0, 0, W, H);

      const neb2 = ctx.createRadialGradient(840, 720, 20, 840, 720, 460);
      neb2.addColorStop(0, 'rgba(236, 72, 153, 0.24)');
      neb2.addColorStop(1, 'transparent');
      ctx.fillStyle = neb2; ctx.fillRect(0, 0, W, H);

      // Distant galaxy spiral glow
      ctx.save();
      ctx.translate(820, 360);
      ctx.rotate(-0.45 + t * 0.04);
      const gal = ctx.createRadialGradient(0, 0, 4, 0, 0, 140);
      gal.addColorStop(0, 'rgba(255,255,255,0.85)');
      gal.addColorStop(0.3, 'rgba(192,132,252,0.45)');
      gal.addColorStop(1, 'transparent');
      ctx.scale(1.8, 0.55);
      ctx.fillStyle = gal;
      ctx.beginPath(); ctx.arc(0, 0, 140, 0, TAU); ctx.fill();
      ctx.restore();

      // Curved Mars horizon with atmospheric glow
      const planetY = 1760 + p * 260;
      const atmo = ctx.createRadialGradient(540, planetY, 540, 540, planetY, 720);
      atmo.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
      atmo.addColorStop(0.4, 'rgba(234, 88, 12, 0.2)');
      atmo.addColorStop(1, 'transparent');
      ctx.fillStyle = atmo;
      ctx.beginPath(); ctx.arc(540, planetY, 720, Math.PI, TAU); ctx.fill();

      const marsGrad = ctx.createLinearGradient(0, planetY - 620, 0, H);
      marsGrad.addColorStop(0, '#ea580c');
      marsGrad.addColorStop(0.35, '#9a3412');
      marsGrad.addColorStop(1, '#431407');
      ctx.fillStyle = marsGrad;
      ctx.beginPath(); ctx.arc(540, planetY, 610, Math.PI, TAU); ctx.fill();

      // Volumetric dust & smoke clouds on launchpad
      for (let c = 0; c < 14; c++) {
        const dir = c % 2 === 0 ? 1 : -1;
        const spread = (40 + c * 28) * Math.min(1, p * 2.2);
        const cx = 540 + dir * spread + Math.sin(t * 2 + c) * 12;
        const cy = 1360 + p * 180 + Math.cos(c * 1.7) * 24;
        const cr = 46 + (c % 4) * 22 + p * 55;
        ctx.fillStyle = 'rgba(253, 186, 116, ' + Math.max(0.05, 0.34 - p * 0.26) + ')';
        ctx.beginPath(); ctx.arc(cx, cy, cr, 0, TAU); ctx.fill();
      }

      // Rocket position & fiery trail
      const rx = 540 + Math.sin(t * 9) * (3 * (1 - p));
      const ry = 1330 - Math.pow(p, 1.38) * 960;

      // Long fiery plasma trail
      const trailLen = 220 + p * 520;
      const fg = ctx.createLinearGradient(rx, ry + 75, rx, ry + 75 + trailLen);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.18, '#fef08a');
      fg.addColorStop(0.45, '#f97316');
      fg.addColorStop(1, 'transparent');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(rx - 26, ry + 75);
      ctx.lineTo(rx + 26, ry + 75);
      ctx.lineTo(rx + Math.sin(t * 24) * 10, ry + 75 + trailLen);
      ctx.closePath();
      ctx.fill();

      // Futuristic Rocket Body + Fins
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.moveTo(rx - 30, ry + 35); ctx.lineTo(rx - 54, ry + 84); ctx.lineTo(rx - 24, ry + 76); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(rx + 30, ry + 35); ctx.lineTo(rx + 54, ry + 84); ctx.lineTo(rx + 24, ry + 76); ctx.closePath(); ctx.fill();

      const bodyGrad = ctx.createLinearGradient(rx - 34, ry, rx + 34, ry);
      bodyGrad.addColorStop(0, '#94a3b8');
      bodyGrad.addColorStop(0.45, '#f8fafc');
      bodyGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(rx, ry - 115);
      ctx.quadraticCurveTo(rx + 42, ry - 25, rx + 32, ry + 78);
      ctx.lineTo(rx - 32, ry + 78);
      ctx.quadraticCurveTo(rx - 42, ry - 25, rx, ry - 115);
      ctx.fill();

      // Glowing plasma core window
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(rx, ry - 18, 13, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(rx - 4, ry - 22, 4, 0, TAU); ctx.fill();
    } else if (theme === 'cyberpunk') {
      // Synthwave sun disc behind skyline
      const sunGrad = ctx.createLinearGradient(540, 620, 540, 1180);
      sunGrad.addColorStop(0, '#fde047');
      sunGrad.addColorStop(0.5, '${accent}');
      sunGrad.addColorStop(1, '#7e22ce');
      ctx.fillStyle = sunGrad;
      ctx.beginPath(); ctx.arc(540, 920, 260, 0, TAU); ctx.fill();
      for (let s = 0; s < 6; s++) {
        ctx.fillStyle = '${bg1}';
        ctx.fillRect(260, 930 + s * 38, 560, 8 + s * 3);
      }

      // Neon skyline with lit windows
      for (let i = 0; i < 11; i++) {
        const bw = 96;
        const bh = 240 + ((i * 137 + SPEC.seed) % 340);
        const bx = i * 98;
        const by = 1280 - bh;
        ctx.fillStyle = '#0d061c';
        ctx.fillRect(bx, by, bw - 6, bh);
        ctx.strokeStyle = i % 2 === 0 ? '${accent}' : '${accent2}';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(bx, by, bw - 6, bh);
        for (let wy = by + 22; wy < 1260; wy += 28) {
          for (let wx = bx + 14; wx < bx + bw - 22; wx += 22) {
            if (((wx + wy + i) % 5) !== 0) {
              ctx.fillStyle = (wx + i) % 3 === 0 ? '${accent2}99' : '${accent}88';
              ctx.fillRect(wx, wy, 10, 14);
            }
          }
        }
      }

      // Perspective neon highway grid
      ctx.strokeStyle = '${accent}66'; ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const y = 1280 + Math.pow(i / 13, 1.7) * 640;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath(); ctx.moveTo(540 + i * 35, 1280); ctx.lineTo(540 + i * 210, 1920); ctx.stroke();
      }

      // Multiple speeding hover-cars with light trails
      for (let v = 0; v < 3; v++) {
        const dir = v % 2 === 0 ? 1 : -1;
        const speed = 420 + v * 160;
        const cx = dir === 1 ? ((t * speed + v * 350) % (W + 340)) - 170 : W + 170 - ((t * speed + v * 280) % (W + 340));
        const cy = 1440 + v * 125;
        const col = v % 2 === 0 ? '${accent2}' : '${accent}';
        const tr = ctx.createLinearGradient(cx, cy, cx - dir * 220, cy);
        tr.addColorStop(0, col);
        tr.addColorStop(1, 'transparent');
        ctx.fillStyle = tr;
        ctx.fillRect(dir === 1 ? cx - 220 : cx, cy, 220, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 18, cy - 4, 36, 20);
      }
    } else if (theme === 'ocean') {
      // Glowing horizon sun & shimmer reflection
      const sunGrad = ctx.createRadialGradient(540, 880, 20, 540, 880, 240);
      sunGrad.addColorStop(0, '#fef08a');
      sunGrad.addColorStop(0.5, '${accent2}88');
      sunGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = sunGrad;
      ctx.beginPath(); ctx.arc(540, 880, 240, 0, TAU); ctx.fill();

      // 5 layered animated ocean waves + foam crests
      for (let w = 0; w < 5; w++) {
        ctx.beginPath();
        const baseY = 1040 + w * 145;
        ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 20) {
          const y = baseY + Math.sin(x * 0.007 + t * (1.5 + w * 0.35) + w * 1.1) * (34 + w * 10);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fillStyle = w % 2 === 0 ? '${accent}38' : '${accent2}2b';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 - w * 0.05) + ')';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    } else if (theme === 'finance') {
      // Glowing area chart + rising bars + trendline
      const bars = 8;
      const startX = 130, gap = 108;
      const pts = [];
      for (let i = 0; i < bars; i++) {
        const prog = Math.max(0, Math.min(1, (p * 1.45) - i * 0.07));
        const bh = (110 + i * 78) * prog;
        const bx = startX + i * gap;
        const by = 1540 - bh;
        const bg = ctx.createLinearGradient(bx, by, bx, 1540);
        bg.addColorStop(0, i === bars - 1 ? '${accent2}' : '${accent}');
        bg.addColorStop(1, 'rgba(16, 185, 129, 0.08)');
        ctx.fillStyle = bg;
        ctx.fillRect(bx, by, 68, bh);
        pts.push([bx + 34, by - 26]);
      }
      if (pts.length > 1) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1])));
        ctx.stroke();
        const last = pts[pts.length - 1];
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(last[0], last[1], 11 + Math.sin(t * 8) * 3, 0, TAU); ctx.fill();
      }
    } else if (theme === 'tech' || theme === 'abstract') {
      // Rotating holographic rings + glowing core
      ctx.save();
      ctx.translate(540, 1180);
      const core = ctx.createRadialGradient(0, 0, 10, 0, 0, 160);
      core.addColorStop(0, '#ffffff');
      core.addColorStop(0.3, '${accent}88');
      core.addColorStop(1, 'transparent');
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.arc(0, 0, 160, 0, TAU); ctx.fill();

      for (let r = 0; r < 4; r++) {
        ctx.save();
        ctx.rotate(t * (0.35 + r * 0.22) * (r % 2 === 0 ? 1 : -1));
        ctx.strokeStyle = r % 2 === 0 ? '${accent}99' : '${accent2}99';
        ctx.lineWidth = 4;
        ctx.setLineDash([44 + r * 18, 24]);
        ctx.beginPath(); ctx.arc(0, 0, 150 + r * 85, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      ctx.setLineDash([]);

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const ax = a.x + Math.sin(t * 1.6 + a.id) * 32;
        const ay = a.y + Math.cos(t * 1.3 + a.id) * 32;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const bx = b.x + Math.sin(t * 1.6 + b.id) * 32;
          const by = b.y + Math.cos(t * 1.3 + b.id) * 32;
          const d = Math.hypot(ax - bx, ay - by);
          if (d < 360) {
            ctx.strokeStyle = '${accent}';
            ctx.globalAlpha = (1 - d / 360) * 0.6;
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = i % 2 === 0 ? '${accent}' : '${accent2}';
        ctx.beginPath(); ctx.arc(ax, ay, a.r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ax - a.r * 0.25, ay - a.r * 0.25, a.r * 0.3, 0, TAU); ctx.fill();
      }
    } else if (theme === 'village') {
      // Sunrise over peaceful village with swaying trees & flying birds
      const sunY = 1040 - p * 260;
      const sunHalo = ctx.createRadialGradient(540, sunY, 40, 540, sunY, 420);
      sunHalo.addColorStop(0, '#fef08a');
      sunHalo.addColorStop(0.45, 'rgba(251, 146, 60, 0.55)');
      sunHalo.addColorStop(1, 'transparent');
      ctx.fillStyle = sunHalo;
      ctx.beginPath(); ctx.arc(540, sunY, 420, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(540, sunY, 115, 0, TAU); ctx.fill();

      // Rolling hills
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.moveTo(0, 1440); ctx.quadraticCurveTo(320, 1280, 680, 1410); ctx.quadraticCurveTo(900, 1480, 1080, 1360); ctx.lineTo(1080, 1920); ctx.lineTo(0, 1920); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.moveTo(0, 1560); ctx.quadraticCurveTo(460, 1430, 1080, 1580); ctx.lineTo(1080, 1920); ctx.lineTo(0, 1920); ctx.closePath(); ctx.fill();

      // Village cottages
      [[220, 1370], [450, 1390], [740, 1380]].forEach(([hx, hy], idx) => {
        ctx.fillStyle = '#334155';
        ctx.fillRect(hx, hy, 110, 85);
        ctx.fillStyle = '#9a3412';
        ctx.beginPath(); ctx.moveTo(hx - 14, hy); ctx.lineTo(hx + 55, hy - 55); ctx.lineTo(hx + 124, hy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(hx + 38, hy + 26, 32, 32);
        // Swaying tree next to house
        const sway = Math.sin(t * 2.5 + idx) * 10;
        ctx.fillStyle = '#451a03';
        ctx.fillRect(hx - 48, hy + 15, 16, 70);
        ctx.fillStyle = '#15803d';
        ctx.beginPath(); ctx.arc(hx - 40 + sway, hy - 5, 42, 0, TAU); ctx.fill();
      });

      // Flying birds
      for (let b = 0; b < 6; b++) {
        const bx = ((b * 190 + t * 140) % (W + 120)) - 60;
        const by = 620 + b * 42 + Math.sin(t * 4 + b) * 16;
        const wing = Math.sin(t * 10 + b) * 12;
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(bx - 18, by - wing);
        ctx.quadraticCurveTo(bx - 6, by - 12, bx, by);
        ctx.quadraticCurveTo(bx + 6, by - 12, bx + 18, by - wing);
        ctx.stroke();
      }
    } else if (theme === 'character') {
      // Expressive animated character walking along sunlit village path
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 1460, W, 460);
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.moveTo(0, 1680); ctx.quadraticCurveTo(540, 1520, 1080, 1680); ctx.lineTo(1080, 1920); ctx.lineTo(0, 1920); ctx.closePath(); ctx.fill();

      // Parallax swaying trees
      for (let i = 0; i < 4; i++) {
        const tx = ((i * 340 - t * 90 + 1360) % 1360) - 140;
        const sway = Math.sin(t * 2 + i) * 8;
        ctx.fillStyle = '#451a03';
        ctx.fillRect(tx - 12, 1260, 24, 210);
        ctx.fillStyle = '#166534';
        ctx.beginPath(); ctx.arc(tx + sway, 1220, 75, 0, TAU); ctx.fill();
      }

      // Animated character walking
      const cx = 320 + ((t * 95) % 440);
      const bob = Math.abs(Math.sin(t * 7)) * 16;
      const cy = 1360 - bob;
      const stride = Math.sin(t * 7) * 26;

      // Legs
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 12, cy + 75); ctx.lineTo(cx - 12 + stride, cy + 145); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 12, cy + 75); ctx.lineTo(cx + 12 - stride, cy + 145); ctx.stroke();
      // Torso
      ctx.fillStyle = '${accent}';
      ctx.beginPath(); ctx.roundRect(cx - 34, cy - 10, 68, 92, 24); ctx.fill();
      // Head + expressive eyes
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(cx, cy - 52, 42, 0, TAU); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(cx + 12, cy - 58, 6, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 28, cy - 58, 5, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx + 18, cy - 42, 12, 0.1, Math.PI - 0.3); ctx.stroke();
    } else if (theme === 'magic') {
      // Magical discovery with glowing orb & swirling sparkles
      const orbR = 95 + Math.sin(t * 5) * 14;
      const mg = ctx.createRadialGradient(540, 1020, 15, 540, 1020, 380);
      mg.addColorStop(0, '#fef08a');
      mg.addColorStop(0.35, '${accent}aa');
      mg.addColorStop(0.7, '${accent2}44');
      mg.addColorStop(1, 'transparent');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(540, 1020, 380, 0, TAU); ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(540, 1020, orbR * 0.45, 0, TAU); ctx.fill();

      for (let i = 0; i < 24; i++) {
        const ang = t * 1.8 + (i / 24) * TAU;
        const rad = 160 + Math.sin(t * 3 + i) * 70;
        const sx = 540 + Math.cos(ang) * rad;
        const sy = 1020 + Math.sin(ang) * rad;
        ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#f472b6';
        ctx.beginPath(); ctx.arc(sx, sy, 6 + (i % 4) * 2, 0, TAU); ctx.fill();
      }
    } else {
      // Nature: glowing sunrise + rays + layered atmospheric mountains
      const sunY = 1220 - p * 340;
      const sunHalo = ctx.createRadialGradient(540, sunY, 40, 540, sunY, 340);
      sunHalo.addColorStop(0, '#fef08a');
      sunHalo.addColorStop(0.4, '${accent}88');
      sunHalo.addColorStop(1, 'transparent');
      ctx.fillStyle = sunHalo;
      ctx.beginPath(); ctx.arc(540, sunY, 340, 0, TAU); ctx.fill();

      ctx.fillStyle = '${accent2}';
      ctx.beginPath(); ctx.arc(540, sunY, 130, 0, TAU); ctx.fill();

      const peaks = [
        [0, 1520, 260, 1080, 580, 1520, '#334155'],
        [300, 1580, 640, 980, 980, 1580, '#1e293b'],
        [540, 1660, 880, 1140, 1080, 1660, '#0f172a'],
        [0, 1920, 420, 1360, 1080, 1920, '#020617'],
      ];
      peaks.forEach((pk) => {
        ctx.fillStyle = pk[6];
        ctx.beginPath(); ctx.moveTo(pk[0], pk[1]); ctx.lineTo(pk[2], pk[3]); ctx.lineTo(pk[4], pk[5]); ctx.closePath(); ctx.fill();
      });
    }
  }

  function drawHud(t, activeBeat, beatIdx) {
    const easeOut = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
    const pillP = easeOut((t - 0.1) / 0.45);
    const titleP = easeOut((t - 0.25) / 0.6);
    const subP = easeOut((t - 0.5) / 0.6);

    ctx.save();
    // Pill badge showing active breakdown beat
    const beatRange = activeBeat && activeBeat.range ? activeBeat.range : '${theme.toUpperCase()}';
    const pillText = activeBeat ? beatRange + ' · BEAT ' + (beatIdx + 1) : '${theme.toUpperCase()}';
    ctx.font = '700 24px Poppins, sans-serif';
    const pw = ctx.measureText(pillText).width + 44;
    const px = 96, py = 240 + (1 - pillP) * 28;
    ctx.globalAlpha = pillP;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.strokeStyle = '${accent}';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, 48, 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '${accent}';
    ctx.fillText(pillText, px + 22, py + 32);

    // Title
    const titleText = String(SPEC.title || '');
    ctx.globalAlpha = titleP;
    ctx.font = '700 72px Poppins, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 28;
    ctx.fillText(titleText, 96, 368 + (1 - titleP) * 36, W - 192);

    // Active breakdown scene subtitle
    const subText = (activeBeat && activeBeat.scene) ? String(activeBeat.scene) : String(SPEC.subtitle || '');
    if (subText) {
      ctx.globalAlpha = subP * 0.88;
      ctx.font = '400 32px Poppins, sans-serif';
      ctx.fillText(subText, 96, 434 + (1 - subP) * 28, W - 192);
    }
    ctx.restore();
  }

  function drawCaptions(t) {
    if (SPEC.showCaptions === false) return;
    const tlList = Array.isArray(SPEC.timeline) ? SPEC.timeline : [];
    const caps = Array.isArray(SPEC.captions) ? SPEC.captions : [];
    let text = '';
    let startT = 0;

    if (SPEC.ttsSynced && caps.length > 0) {
      const active = caps.find((c) => t >= c[0] && t <= c[1]);
      if (active) {
        text = String(active[2] || '');
        startT = active[0];
      }
    } else if (tlList.length > 0) {
      const idx = Math.min(tlList.length - 1, Math.max(0, Math.floor(t)));
      text = String((tlList[idx] && tlList[idx].caption) || '');
      startT = idx;
    } else {
      const active = caps.find((c) => t >= c[0] && t <= c[1]);
      if (active) {
        text = String(active[2] || '');
        startT = active[0];
      }
    }
    if (!text || text === '—') return;
    const pop = 1 - Math.pow(1 - Math.max(0, Math.min(1, (t - startT) / 0.16)), 3);

    ctx.save();
    ctx.font = '700 36px Poppins, sans-serif';
    const tw = Math.min(860, ctx.measureText(text).width + 64);
    const th = 76;
    const cx = 540, cy = 1350 + (1 - pop) * 16;
    ctx.globalAlpha = pop;

    ctx.fillStyle = 'rgba(9, 9, 11, 0.9)';
    ctx.strokeStyle = '${accent}';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cx - tw / 2, cy, tw, th, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, cy + 50, 820);
    ctx.restore();
  }

  function draw(t) {
    const p = Math.max(0, Math.min(1, t / DUR));
    const tlList = Array.isArray(SPEC.timeline) ? SPEC.timeline : [];
    const beatIdx = tlList.length > 0 ? Math.min(tlList.length - 1, Math.max(0, Math.floor(t))) : 0;
    const activeBeat = tlList.length > 0 ? tlList[beatIdx] : null;
    drawBackground(t);
    drawThemeScene(t, p, activeBeat);
    drawHud(t, activeBeat, beatIdx);
    drawCaptions(t);
  }

  const tl = gsap.timeline({ paused: true });
  const state = { t: 0 };
  draw(0);

  tl.to(state, { t: DUR, duration: DUR, ease: 'none', onUpdate: () => draw(state.t) }, 0);
  tl.set({}, {}, DUR);

  window.__timelines = window.__timelines || {};
  window.__timelines['main'] = tl;

  if (!navigator.webdriver) {
    tl.pause(Math.min(0.9, DUR * 0.2));
    window.addEventListener('message', (e) => {
      if (e.data === 'play') tl.restart();
      else if (e.data === 'pause') tl.pause();
    });
  }
})();
</script>
</body>
</html>`;

  return { spec, html, theme, timeline };
}
