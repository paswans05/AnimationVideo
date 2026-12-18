import path from 'path';
import fs from 'fs';
import { checkSetup, createSheet, muxAudio, prepare, renderVideo, REPO_ROOT } from './anim.mjs';
import { generateTrackWithVoiceover } from './voiceover.mjs';

const DEMO_DIR = path.join(REPO_ROOT, '.jobs', 'linkedin_demo');
const WORK_DIR = path.join(DEMO_DIR, 'work');
const TEMPLATE_PATH = path.join(DEMO_DIR, 'template.html');
const OUT_MP4 = path.join(REPO_ROOT, 'docs', 'animationvideo-linkedin-demo.mp4');
const OUT_SHEET = path.join(REPO_ROOT, 'docs', 'animationvideo-linkedin-demo.sheet.jpg');
const DURATION = 32.0;

fs.mkdirSync(DEMO_DIR, { recursive: true });
fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });

const VOICEOVER_SCRIPT =
  'Turn any text prompt into a studio animated video in seconds. ' +
  'Meet AnimationVideo, an open source AI motion graphics studio. ' +
  'Just enter your prompt, pick Gemini 3 or NVIDIA NIM free models, and choose your duration. ' +
  'It automatically generates a second by second scene breakdown, human voiceover, and synced captions. ' +
  'Preview live in your browser and export crisp MP4 videos with one click. ' +
  'Star AnimationVideo on GitHub and start building today.';

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
@font-face{font-family:'Poppins';font-weight:400;src:url(fonts/poppins-latin-400-normal.woff2) format('woff2')}
@font-face{font-family:'Poppins';font-weight:700;src:url(fonts/poppins-latin-700-normal.woff2) format('woff2')}
*{margin:0;padding:0;box-sizing:border-box}
html,body,#root{width:1080px;height:1080px;overflow:hidden;background:#FFFDF7;font-family:'Poppins',sans-serif}
#c{position:absolute;inset:0;width:1080px;height:1080px;display:block}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="__DURATION__" data-fps="30" data-width="1080" data-height="1080">
  <canvas id="c" width="1080" height="1080"></canvas>
</div>
<script src="vendor/gsap.min.js"></script>
<script>
(function(){
  const gsap = window.gsap;
  const DUR = Number(document.getElementById('root').dataset.duration) || 32.0;
  const ctx = document.getElementById('c').getContext('2d');
  const W = 1080, H = 1080, TAU = Math.PI * 2;

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);

  let seed = 4242;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const stars = Array.from({ length: 85 }, () => ({
    x: rnd() * W, y: rnd() * H, r: 1.5 + rnd() * 3.5, ph: rnd() * TAU, sp: 25 + rnd() * 70
  }));

  function drawBrutalBox(x, y, w, h, fill, radius = 22, shadow = 10) {
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.roundRect(x + shadow, y + shadow, w, h, radius); ctx.fill();
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fill(); ctx.stroke();
  }

  function drawBadge(text, cx, y, bg, fg, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 22px Poppins, sans-serif';
    const w = ctx.measureText(text).width + 44;
    drawBrutalBox(cx - w / 2, y, w, 48, bg, 12, 4);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, y + 32);
    ctx.restore();
  }

  function drawHook(t) {
    // 0 - 5.5s: Dark obsidian + amber kinetic hook
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#09090b');
    g.addColorStop(1, '#1c1208');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const orb = ctx.createRadialGradient(540, 520, 20, 540, 520, 440);
    orb.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
    orb.addColorStop(1, 'transparent');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, W, H);

    for (const s of stars) {
      const py = (s.y - t * s.sp + H * 10) % H;
      ctx.globalAlpha = 0.2 + 0.55 * Math.sin(t * 3 + s.ph);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(s.x, py, s.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    const p1 = easeOut(t / 0.65);
    const p2 = easeOut((t - 1.1) / 0.65);
    const p3 = easeOut((t - 2.2) / 0.65);

    drawBadge('OPEN SOURCE · AI MOTION STUDIO', 540, 150 + (1 - p1) * 24, '#fbbf24', '#18181b', p1);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.globalAlpha = p1;
    ctx.font = '700 72px Poppins, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Prompt to Video.', 540, 320 + (1 - p1) * 30);

    ctx.globalAlpha = p2;
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('In Seconds.', 540, 412 + (1 - p2) * 30);

    ctx.globalAlpha = p3;
    const bx = 390, by = 480 + (1 - p3) * 30;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
    ctx.beginPath(); ctx.roundRect(bx, by, 300, 210, 24); ctx.fill(); ctx.stroke();

    const sc = 1 + Math.sin(t * 4) * 0.07;
    ctx.save();
    ctx.translate(540, by + 105);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.moveTo(-28, -36); ctx.lineTo(42, 0); ctx.lineTo(-28, 36); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.font = '700 44px Poppins, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Animation', 442, 775);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('Video', 655, 775);
    ctx.restore();
  }

  function drawStudioModels(t) {
    // 5.5 - 12.5s: Cream & Amber UI + Gemini 3 + NVIDIA NIM models
    const lt = t - 5.5;
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(0, 0, W, H);

    const p = easeOut(lt / 0.55);
    drawBadge('DUAL AI ENGINE · GEMINI 3 + NVIDIA NIM', 540, 86, '#fde68a', '#18181b', p);

    ctx.save();
    ctx.globalAlpha = p;
    drawBrutalBox(80, 175, 920, 650, '#ffffff', 24, 12);

    ctx.fillStyle = '#18181b';
    ctx.font = '700 28px Poppins, sans-serif';
    ctx.fillText('Describe Your Video Prompt', 125, 236);

    drawBrutalBox(125, 264, 830, 165, '#FFFDF7', 16, 0);
    const fullPrompt = 'A futuristic rocket launching from Mars into deep space with glowing stars and cinematic lighting...';
    const typed = fullPrompt.slice(0, Math.floor(clamp((lt - 0.5) / 2.8) * fullPrompt.length));
    ctx.fillStyle = '#27272a';
    ctx.font = '400 24px Poppins, sans-serif';
    const words = typed.split(' ');
    let line = '', ly = 312;
    for (const w of words) {
      if (ctx.measureText(line + w).width > 770) {
        ctx.fillText(line, 152, ly);
        line = w + ' ';
        ly += 36;
      } else line += w + ' ';
    }
    ctx.fillText(line + (Math.floor(lt * 3) % 2 ? '|' : ''), 152, ly);

    // Model pills
    const models = [
      { label: 'Gemini 3 Flash', tag: 'Gemini Free', bg: '#a7f3d0', active: lt > 3.2 && lt < 5.0 },
      { label: 'Qwen 4 35B', tag: 'NVIDIA Free', bg: '#d9f99d', active: lt >= 5.0 },
      { label: 'Nemotron 3.5', tag: 'NVIDIA Free', bg: '#d9f99d', active: false },
    ];
    models.forEach((m, i) => {
      const mx = 125 + i * 282;
      drawBrutalBox(mx, 468, 266, 92, m.active ? '#fde047' : '#FFFDF7', 14, 5);
      ctx.fillStyle = '#18181b';
      ctx.font = '700 20px Poppins, sans-serif';
      ctx.fillText(m.label, mx + 18, 504);
      ctx.fillStyle = m.bg;
      ctx.beginPath(); ctx.roundRect(mx + 18, 518, 130, 28, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#18181b';
      ctx.font = '700 14px Poppins, sans-serif';
      ctx.fillText(m.tag, mx + 28, 537);
    });

    // Bottom controls: Duration + Generate Scene
    drawBrutalBox(125, 608, 250, 74, '#FFFDF7', 14, 5);
    ctx.fillStyle = '#d97706';
    ctx.font = '700 22px Poppins, sans-serif';
    ctx.fillText('Duration: 15s', 155, 653);

    drawBrutalBox(405, 608, 260, 74, '#FFFDF7', 14, 5);
    ctx.fillStyle = '#18181b';
    ctx.fillText('Voice: GuyNeural', 432, 653);

    const btnPress = lt > 4.2 ? 0.96 : 1;
    ctx.save();
    ctx.translate(825, 645);
    ctx.scale(btnPress, btnPress);
    drawBrutalBox(-130, -37, 260, 74, '#fbbf24', 14, 6);
    ctx.fillStyle = '#18181b';
    ctx.textAlign = 'center';
    ctx.font = '700 23px Poppins, sans-serif';
    ctx.fillText('Generate Scene', 0, 8);
    ctx.restore();

    ctx.font = '700 20px Poppins, sans-serif';
    ctx.fillStyle = '#52525b';
    ctx.fillText('BYOK stored safely in httpOnly cookies · Zero lock-in', 125, 760);
    ctx.restore();
  }

  function drawBreakdownAndRender(t) {
    // 12.5 - 20.0s: Split view: Left Second-by-Second Breakdown, Right Live Mars Rocket Canvas
    const lt = t - 12.5;
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(0, 0, W, H);
    drawBadge('SECOND-BY-SECOND BREAKDOWN + LIVE RENDER', 540, 72, '#a7f3d0', '#18181b', 1);

    // Left: Breakdown cards
    drawBrutalBox(64, 155, 480, 680, '#ffffff', 22, 10);
    ctx.fillStyle = '#18181b';
    ctx.font = '700 24px Poppins, sans-serif';
    ctx.fillText('Generated Breakdown', 96, 208);

    const beats = [
      { rng: '0s - 1s', sc: 'Martian surface & ignition glow', cap: 'Ignition sequence' },
      { rng: '1s - 2s', sc: 'Golden plasma thrust erupts', cap: 'Liftoff from Mars' },
      { rng: '2s - 3s', sc: 'Rocket pierces cosmic clouds', cap: 'Into deep space' },
    ];
    beats.forEach((b, idx) => {
      const bp = easeOut((lt - idx * 0.65) / 0.5);
      ctx.save();
      ctx.globalAlpha = bp;
      const by = 240 + idx * 188 + (1 - bp) * 20;
      drawBrutalBox(92, by, 424, 162, '#FFFDF7', 16, 4);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.roundRect(112, by + 18, 104, 32, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#18181b';
      ctx.font = '700 16px Poppins, sans-serif';
      ctx.fillText(b.rng, 130, by + 40);
      ctx.font = '700 18px Poppins, sans-serif';
      ctx.fillText(b.sc, 112, by + 88);
      ctx.fillStyle = '#059669';
      ctx.font = '700 17px Poppins, sans-serif';
      ctx.fillText('Caption: "' + b.cap + '"', 112, by + 128);
      ctx.restore();
    });

    // Right: Live Mars Rocket Canvas Preview
    drawBrutalBox(580, 155, 436, 680, '#09090b', 22, 10);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(580, 155, 436, 680, 22); ctx.clip();

    const sg = ctx.createLinearGradient(580, 155, 580, 835);
    sg.addColorStop(0, '#040615');
    sg.addColorStop(0.65, '#1e1035');
    sg.addColorStop(1, '#7c2d12');
    ctx.fillStyle = sg;
    ctx.fillRect(580, 155, 436, 680);

    for (let i = 0; i < 40; i++) {
      const sx = 590 + ((i * 73) % 416);
      const sy = 170 + ((i * 131 + lt * 35) % 520);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.4 + 0.5 * Math.sin(lt * 4 + i);
      ctx.beginPath(); ctx.arc(sx, sy, 2, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Curved Mars horizon
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.ellipse(798, 880, 320, 130, 0, 0, TAU);
    ctx.fill();

    // Rocket climbing
    const ry = 650 - easeOut(lt / 6.5) * 320;
    const rx = 798 + Math.sin(lt * 10) * 2.5;
    // Exhaust flame
    const flH = 75 + Math.sin(lt * 28) * 18;
    const fg = ctx.createLinearGradient(rx, ry + 55, rx, ry + 55 + flH);
    fg.addColorStop(0, '#fef08a');
    fg.addColorStop(0.5, '#f97316');
    fg.addColorStop(1, 'transparent');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(rx - 20, ry + 55); ctx.lineTo(rx + 20, ry + 55); ctx.lineTo(rx, ry + 55 + flH); ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.roundRect(rx - 22, ry - 45, 44, 100, 18); ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.moveTo(rx - 22, ry - 40); ctx.lineTo(rx, ry - 90); ctx.lineTo(rx + 22, ry - 40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(rx, ry - 5, 11, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawExportAndVoice(t) {
    // 20.0 - 26.5s: Human Voiceover + 1-Click Browser/FFmpeg MP4 Export
    const lt = t - 20.0;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, W, H);
    drawBadge('HUMAN VOICEOVER + 1-CLICK MP4 EXPORT', 540, 90, '#34d399', '#18181b', 1);

    const cards = [
      { title: 'Edge TTS Voiceover', sub: 'Natural human narration (Guy / Jenny / Prabhat / Neerja)', bg: '#fde68a' },
      { title: 'Synced Word Captions', sub: 'Auto-timed captions burned cleanly onto every frame', bg: '#a7f3d0' },
      { title: 'Browser + Server MP4', sub: 'Runs locally with FFmpeg or in-browser on Vercel', bg: '#bae6fd' },
    ];
    cards.forEach((c, i) => {
      const p = easeOut((lt - i * 0.55) / 0.5);
      ctx.save();
      ctx.globalAlpha = p;
      const cy = 195 + i * 168 + (1 - p) * 24;
      drawBrutalBox(110, cy, 860, 136, c.bg, 20, 8);
      ctx.fillStyle = '#18181b';
      ctx.font = '700 30px Poppins, sans-serif';
      ctx.fillText(c.title, 150, cy + 56);
      ctx.font = '400 22px Poppins, sans-serif';
      ctx.fillText(c.sub, 150, cy + 100);
      ctx.restore();
    });

    // Audio waveform
    for (let i = 0; i < 36; i++) {
      const h = 18 + Math.abs(Math.sin(lt * 8 + i * 0.45)) * 72;
      ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#34d399';
      ctx.beginPath();
      ctx.roundRect(140 + i * 22, 760 - h / 2, 12, h, 6);
      ctx.fill();
    }
  }

  function drawCTA(t) {
    // 26.5 - 32.0s: Open Source GitHub CTA
    const lt = t - 26.5;
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(0, 0, W, H);

    const p = easeOut(lt / 0.55);
    ctx.save();
    ctx.globalAlpha = p;
    drawBrutalBox(110, 210, 860, 560, '#fbbf24', 28, 14);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#18181b';
    ctx.font = '700 76px Poppins, sans-serif';
    ctx.fillText('AnimationVideo', 540, 365);

    ctx.font = '700 28px Poppins, sans-serif';
    ctx.fillStyle = '#27272a';
    ctx.fillText('Next.js 16 · GSAP · Gemini 3 · NVIDIA NIM', 540, 445);

    ctx.font = '700 30px Poppins, sans-serif';
    ctx.fillText('github.com/paswans05/AnimationVideo', 540, 520);

    drawBrutalBox(260, 585, 560, 96, '#ffffff', 18, 6);
    ctx.fillStyle = '#18181b';
    ctx.font = '700 34px Poppins, sans-serif';
    ctx.fillText('Star & Contribute on GitHub', 540, 645);
    ctx.restore();
  }

  const CAPTIONS = [
    [0.2, 2.8, 'Turn any prompt into an animated video'],
    [2.8, 5.4, 'Meet AnimationVideo Studio'],
    [5.6, 8.8, 'Pick Gemini 3 or NVIDIA NIM free models'],
    [8.8, 12.3, 'Choose duration and human voiceover'],
    [12.6, 16.2, 'Second-by-second scene breakdown'],
    [16.2, 19.9, 'Live HTML5 + GSAP motion rendering'],
    [20.2, 23.4, 'Synced captions & Edge TTS voiceover'],
    [23.4, 26.4, 'One-click MP4 export for social feeds'],
    [26.6, 31.8, 'Open source on GitHub · Try it today'],
  ];

  function drawCaptions(t) {
    const active = CAPTIONS.find((c) => t >= c[0] && t <= c[1]);
    if (!active) return;
    const text = active[2];
    const pop = easeOut((t - active[0]) / 0.15);

    ctx.save();
    ctx.font = '700 30px Poppins, sans-serif';
    const tw = Math.min(920, ctx.measureText(text).width + 58);
    const th = 68;
    const cx = 540, cy = 928 + (1 - pop) * 14;
    ctx.globalAlpha = pop;

    ctx.fillStyle = 'rgba(9, 9, 11, 0.92)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy, tw, th, 16); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, cy + 44, 880);
    ctx.restore();
  }

  function draw(t) {
    if (t < 5.5) drawHook(t);
    else if (t < 12.5) drawStudioModels(t);
    else if (t < 20.0) drawBreakdownAndRender(t);
    else if (t < 26.5) drawExportAndVoice(t);
    else drawCTA(t);
    drawCaptions(t);
  }

  const tl = gsap.timeline({ paused: true });
  const state = { t: 0 };
  draw(0);
  tl.to(state, { t: DUR, duration: DUR, ease: 'none', onUpdate: () => draw(state.t) }, 0);
  tl.set({}, {}, DUR);

  window.__timelines = window.__timelines || {};
  window.__timelines['main'] = tl;
})();
</script>
</body>
</html>`;

fs.writeFileSync(TEMPLATE_PATH, html, 'utf-8');

checkSetup(false);
prepare(TEMPLATE_PATH, { title: 'AnimationVideo LinkedIn Demo' }, DURATION, WORK_DIR, false);

const audioPath = path.join(WORK_DIR, 'audio.wav');
generateTrackWithVoiceover(audioPath, {
  duration: DURATION,
  preset: 'electronic',
  skillId: 'custom',
  theme: 'cyberpunk',
  voice: 'en-US-GuyNeural',
  voiceText: VOICEOVER_SCRIPT,
});

const rawMp4 = path.join(WORK_DIR, 'raw_silent.mp4');
renderVideo(WORK_DIR, rawMp4);
console.log('muxing 32s LinkedIn demo with human voiceover...');
muxAudio(rawMp4, audioPath, OUT_MP4);
createSheet(OUT_MP4, OUT_SHEET, 6);

console.log('LINKEDIN_DEMO_DONE:', OUT_MP4);
console.log('LINKEDIN_SHEET_DONE:', OUT_SHEET);
