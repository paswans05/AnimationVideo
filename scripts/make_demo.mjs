import path from 'path';
import fs from 'fs';
import { checkSetup, createSheet, muxAudio, prepare, renderVideo, REPO_ROOT } from './anim.mjs';
import { generateAudioWav } from './audio.mjs';

const DEMO_DIR = path.join(REPO_ROOT, '.jobs', 'demo_reel');
const WORK_DIR = path.join(DEMO_DIR, 'work');
const TEMPLATE_PATH = path.join(DEMO_DIR, 'template.html');
const OUT_MP4 = path.join(REPO_ROOT, 'docs', 'animationvideo-demo.mp4');
const OUT_SHEET = path.join(REPO_ROOT, 'docs', 'animationvideo-demo.sheet.jpg');
const DURATION = 36.5;

fs.mkdirSync(DEMO_DIR, { recursive: true });
fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
@font-face{font-family:'Poppins';font-weight:400;src:url(fonts/poppins-latin-400-normal.woff2) format('woff2')}
@font-face{font-family:'Poppins';font-weight:700;src:url(fonts/poppins-latin-700-normal.woff2) format('woff2')}
*{margin:0;padding:0;box-sizing:border-box}
html,body,#root{width:1080px;height:1920px;overflow:hidden;background:#09090b;font-family:'Poppins',sans-serif}
#c{position:absolute;inset:0;width:1080px;height:1920px;display:block}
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
  const DUR = Number(document.getElementById('root').dataset.duration) || 36.0;
  const ctx = document.getElementById('c').getContext('2d');
  const W = 1080, H = 1920, TAU = Math.PI * 2;

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const easeInOut = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

  let seed = 1337;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const stars = Array.from({ length: 110 }, () => ({
    x: rnd() * W, y: rnd() * H, r: 1.5 + rnd() * 4, ph: rnd() * TAU, sp: 30 + rnd() * 90
  }));

  function drawBadge(text, x, y, bg, fg, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 26px Poppins, sans-serif';
    const w = ctx.measureText(text).width + 48;
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y, w, 54, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y + 36);
    ctx.restore();
  }

  function drawHook(t) {
    // 0 - 6s: Dark obsidian + amber kinetic hook
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#09090b');
    g.addColorStop(1, '#1c1208');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const orb = ctx.createRadialGradient(540, 960, 20, 540, 960, 560);
    orb.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
    orb.addColorStop(0.5, 'rgba(245, 158, 11, 0.08)');
    orb.addColorStop(1, 'transparent');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, W, H);

    for (const s of stars) {
      const py = (s.y - t * s.sp + H * 10) % H;
      ctx.globalAlpha = 0.25 + 0.55 * Math.sin(t * 3 + s.ph);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(s.x, py, s.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    const p1 = easeOut(t / 0.7);
    const p2 = easeOut((t - 1.2) / 0.7);
    const p3 = easeOut((t - 2.4) / 0.7);

    drawBadge('OPEN SOURCE · AI VIDEO STUDIO', 540, 340 + (1 - p1) * 30, '#fbbf24', '#18181b', p1);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.globalAlpha = p1;
    ctx.font = '700 88px Poppins, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Type a Prompt.', 540, 540 + (1 - p1) * 40);

    ctx.globalAlpha = p2;
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('Get a Reel.', 540, 650 + (1 - p2) * 40);

    // Animated 9:16 frame preview icon
    ctx.globalAlpha = p3;
    const fy = 750 + (1 - p3) * 40;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(380, fy, 320, 420, 32); ctx.stroke();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
    ctx.fill();

    // Play prism inside
    const sc = 1 + Math.sin(t * 4) * 0.06;
    ctx.save();
    ctx.translate(540, fy + 210);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.moveTo(-40, -54); ctx.lineTo(58, 0); ctx.lineTo(-40, 54); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.font = '700 42px Poppins, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Animation', 442, 1245);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('Video', 655, 1245);
    ctx.restore();
  }

  function drawPromptUI(t) {
    // 6 - 14s: Gitingest Cream + Amber Studio UI typing prompt
    const lt = t - 6;
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(0, 0, W, H);

    const cardIn = easeOut(lt / 0.6);
    const cy = 360 + (1 - cardIn) * 60;

    drawBadge('WARM CREAM & AMBER STUDIO UI', 540, 250, '#fde68a', '#18181b', cardIn);

    // Neo-brutalist card shadow + card
    ctx.save();
    ctx.globalAlpha = cardIn;
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.roundRect(102, cy + 12, 888, 720, 24); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(90, cy, 888, 720, 24); ctx.fill(); ctx.stroke();

    // Header inside card
    ctx.fillStyle = '#18181b';
    ctx.font = '700 36px Poppins, sans-serif';
    ctx.fillText('Describe Your Video Prompt', 140, cy + 80);

    // Prompt input box
    ctx.fillStyle = '#fffdf7';
    ctx.beginPath(); ctx.roundRect(140, cy + 120, 788, 320, 16); ctx.fill(); ctx.stroke();

    const fullPrompt = 'A futuristic rocket launching from Mars into deep space with glowing plasma';
    const typedCount = Math.floor(clamp((lt - 0.7) / 4.2) * fullPrompt.length);
    const shown = fullPrompt.slice(0, typedCount) + (Math.floor(lt * 3) % 2 === 0 ? '|' : '');

    ctx.font = '400 34px Poppins, sans-serif';
    ctx.fillStyle = '#18181b';
    const words = shown.split(' ');
    let line = '', ly = cy + 185;
    for (const w of words) {
      const test = (line + ' ' + w).trim();
      if (ctx.measureText(test).width > 720) {
        ctx.fillText(line, 175, ly);
        line = w;
        ly += 48;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 175, ly);

    // Generate button press at lt = 5.6s
    const pressed = lt > 5.6 && lt < 6.4;
    const bx = 560 + (pressed ? 4 : 0), by = cy + 520 + (pressed ? 4 : 0);
    if (!pressed) {
      ctx.fillStyle = '#18181b';
      ctx.beginPath(); ctx.roundRect(bx + 6, by + 6, 360, 88, 16); ctx.fill();
    }
    ctx.fillStyle = pressed ? '#f59e0b' : '#fbbf24';
    ctx.beginPath(); ctx.roundRect(bx, by, 360, 88, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#18181b';
    ctx.font = '700 32px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lt > 5.8 ? 'Generating...' : 'Generate Scene', bx + 180, by + 56);
    ctx.restore();
  }

  function drawMarsLaunch(t) {
    // 14 - 21s: Space / Mars Launch
    const lt = t - 14;
    const p = clamp(lt / 7.0);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#050816'); g.addColorStop(1, '#130b2e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // Nebulae
    const neb = ctx.createRadialGradient(280, 520, 20, 280, 520, 500);
    neb.addColorStop(0, 'rgba(168, 85, 247, 0.34)'); neb.addColorStop(1, 'transparent');
    ctx.fillStyle = neb; ctx.fillRect(0, 0, W, H);

    for (const s of stars) {
      const py = (s.y + lt * s.sp * 1.4) % H;
      ctx.globalAlpha = 0.35 + 0.65 * Math.sin(lt * 4 + s.ph);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(s.x, py, s.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Mars horizon
    const planetY = 1740 + p * 260;
    const marsG = ctx.createLinearGradient(0, planetY - 620, 0, H);
    marsG.addColorStop(0, '#ea580c'); marsG.addColorStop(0.4, '#9a3412'); marsG.addColorStop(1, '#431407');
    ctx.fillStyle = marsG;
    ctx.beginPath(); ctx.arc(540, planetY, 610, Math.PI, TAU); ctx.fill();

    // Dust clouds
    for (let c = 0; c < 12; c++) {
      const dir = c % 2 === 0 ? 1 : -1;
      const cx = 540 + dir * (40 + c * 28) * Math.min(1, p * 2.2);
      const cy = 1360 + p * 160;
      ctx.fillStyle = 'rgba(253, 186, 116, ' + Math.max(0.05, 0.34 - p * 0.25) + ')';
      ctx.beginPath(); ctx.arc(cx, cy, 48 + (c % 4) * 20 + p * 50, 0, TAU); ctx.fill();
    }

    // Rocket + plasma trail
    const rx = 540 + Math.sin(lt * 10) * 3;
    const ry = 1320 - Math.pow(p, 1.35) * 920;
    const trail = 240 + p * 520;
    const fg = ctx.createLinearGradient(rx, ry + 75, rx, ry + 75 + trail);
    fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.2, '#fef08a'); fg.addColorStop(0.5, '#f97316'); fg.addColorStop(1, 'transparent');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(rx - 26, ry + 75); ctx.lineTo(rx + 26, ry + 75); ctx.lineTo(rx, ry + 75 + trail); ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(rx, ry - 115); ctx.quadraticCurveTo(rx + 42, ry - 25, rx + 32, ry + 78);
    ctx.lineTo(rx - 32, ry + 78); ctx.quadraticCurveTo(rx - 42, ry - 25, rx, ry - 115); ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(rx, ry - 18, 13, 0, TAU); ctx.fill();

    drawBadge('THEME: MARS & DEEP SPACE', 540, 260, '#38bdf8', '#09090b', easeOut(lt / 0.5));
  }

  function drawCyberOcean(t) {
    // 21 - 27s: Cyberpunk (21-24) -> Ocean Waves (24-27)
    if (t < 24) {
      const lt = t - 21;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#090514'); g.addColorStop(1, '#1e1035');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      const sunG = ctx.createLinearGradient(540, 620, 540, 1180);
      sunG.addColorStop(0, '#fde047'); sunG.addColorStop(0.5, '#ff2e93'); sunG.addColorStop(1, '#7e22ce');
      ctx.fillStyle = sunG; ctx.beginPath(); ctx.arc(540, 920, 250, 0, TAU); ctx.fill();

      for (let i = 0; i < 11; i++) {
        const bh = 220 + ((i * 137) % 320);
        ctx.fillStyle = '#0d061c'; ctx.fillRect(i * 98, 1280 - bh, 90, bh);
        ctx.strokeStyle = i % 2 === 0 ? '#ff2e93' : '#00f5d4'; ctx.lineWidth = 2.5;
        ctx.strokeRect(i * 98, 1280 - bh, 90, bh);
      }
      ctx.strokeStyle = '#ff2e9377'; ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const y = 1280 + Math.pow(i / 11, 1.7) * 640;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      const cx = ((lt * 520) % (W + 300)) - 150;
      ctx.fillStyle = '#00f5d4'; ctx.fillRect(cx - 180, 1490, 180, 14);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 10, 1484, 40, 24);
      drawBadge('THEME: CYBERPUNK NEON', 540, 260, '#ff2e93', '#ffffff', 1);
    } else {
      const lt = t - 24;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#031926'); g.addColorStop(1, '#0b4f6c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      const sg = ctx.createRadialGradient(540, 880, 20, 540, 880, 220);
      sg.addColorStop(0, '#fef08a'); sg.addColorStop(1, 'transparent');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(540, 880, 220, 0, TAU); ctx.fill();

      for (let w = 0; w < 5; w++) {
        ctx.beginPath();
        const baseY = 1040 + w * 145;
        ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 20) {
          ctx.lineTo(x, baseY + Math.sin(x * 0.007 + lt * (1.8 + w * 0.35) + w) * (34 + w * 10));
        }
        ctx.lineTo(W, H); ctx.closePath();
        ctx.fillStyle = w % 2 === 0 ? 'rgba(0, 229, 255, 0.25)' : 'rgba(123, 241, 168, 0.2)';
        ctx.fill();
      }
      drawBadge('THEME: OCEAN WAVES', 540, 260, '#00e5ff', '#031926', 1);
    }
  }

  function drawAudioStack(t) {
    // 27 - 32s: Audio Visualizer + Stack Highlights
    const lt = t - 27;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, W, H);

    drawBadge('SYNCED PURE JS AUDIO SYNTH', 540, 280, '#34d399', '#09090b', easeOut(lt / 0.4));

    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '700 64px Poppins, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('1080×1920 · 30 FPS', 540, 440);
    ctx.font = '400 36px Poppins, sans-serif';
    ctx.fillStyle = '#a1a1aa';
    ctx.fillText('Ready for Instagram Reels & Shorts', 540, 505);
    ctx.restore();

    // Dancing equalizer bars
    const bars = 24;
    const bw = 26, gap = 14;
    const startX = 540 - (bars * (bw + gap)) / 2;
    for (let i = 0; i < bars; i++) {
      const h = 70 + Math.abs(Math.sin(lt * 6.5 + i * 0.45)) * 260;
      const bx = startX + i * (bw + gap);
      const by = 780 - h / 2;
      const bg = ctx.createLinearGradient(bx, by, bx, by + h);
      bg.addColorStop(0, '#fbbf24');
      bg.addColorStop(1, '#34d399');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, h, 13); ctx.fill();
    }

    const tags = ['Gemini AI + Offline Engine', 'Live Browser Preview', 'Local MP4 + Vercel Export'];
    tags.forEach((tg, idx) => {
      const p = easeOut((lt - 0.3 - idx * 0.25) / 0.5);
      drawBadge(tg, 540, 1020 + idx * 84 + (1 - p) * 20, '#ffffff', '#18181b', p);
    });
  }

  function drawCTA(t) {
    // 32 - 36s: Final Call To Action
    const lt = t - 32;
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(0, 0, W, H);

    const p = easeOut(lt / 0.6);
    ctx.save();
    ctx.globalAlpha = p;
    ctx.textAlign = 'center';

    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.roundRect(122, 512, 856, 560, 28); ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(110, 500, 856, 560, 28); ctx.fill(); ctx.stroke();

    ctx.font = '700 84px Poppins, sans-serif';
    ctx.fillStyle = '#18181b';
    ctx.fillText('AnimationVideo', 540, 670);

    ctx.font = '700 34px Poppins, sans-serif';
    ctx.fillStyle = '#27272a';
    ctx.fillText('github.com/paswans05/AnimationVideo', 540, 765);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.roundRect(270, 860, 540, 96, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#18181b';
    ctx.font = '700 38px Poppins, sans-serif';
    ctx.fillText('★ Star & Contribute', 540, 922);
    ctx.restore();
  }

  const CAPTIONS = [
    [0.2, 2.0, 'Type one prompt.'],
    [2.0, 4.2, 'Get a studio vertical reel in seconds.'],
    [4.2, 5.85, 'Meet AnimationVideo.'],
    [6.3, 8.4, 'Just describe your idea in the prompt box,'],
    [8.4, 10.4, 'and click Generate Scene.'],
    [14.2, 16.3, 'Watch it come alive,'],
    [16.3, 18.7, 'like a rocket launching from Mars into space.'],
    [21.2, 23.6, 'Or switch to cyberpunk neon skylines'],
    [23.6, 25.8, 'and glowing ocean waves in 1080p.'],
    [27.0, 29.4, 'Preview live in your browser with synced audio,'],
    [29.4, 31.4, 'built for Instagram Reels.'],
    [31.5, 33.9, 'AnimationVideo is open source on GitHub.'],
    [33.9, 36.2, 'Star the repo and try it today.'],
  ];

  function drawCaptions(t) {
    const active = CAPTIONS.find((c) => t >= c[0] && t <= c[1]);
    if (!active) return;
    const text = active[2];
    const pop = easeOut((t - active[0]) / 0.16);

    ctx.save();
    ctx.font = '700 36px Poppins, sans-serif';
    const tw = Math.min(860, ctx.measureText(text).width + 64);
    const th = 76;
    const cx = 540, cy = 1350 + (1 - pop) * 16;
    ctx.globalAlpha = pop;

    ctx.fillStyle = 'rgba(9, 9, 11, 0.9)';
    ctx.strokeStyle = '#fbbf24';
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
    if (t < 6) drawHook(t);
    else if (t < 14) drawPromptUI(t);
    else if (t < 21) drawMarsLaunch(t);
    else if (t < 27) drawCyberOcean(t);
    else if (t < 31.5) drawAudioStack(t);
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
prepare(TEMPLATE_PATH, { title: 'AnimationVideo Demo' }, DURATION, WORK_DIR, false);

const audioPath = path.join(WORK_DIR, 'audio.wav');
generateAudioWav(audioPath, { duration: DURATION, preset: 'electronic', skillId: 'custom', theme: 'cyberpunk' });

const rawMp4 = path.join(WORK_DIR, 'raw_silent.mp4');
renderVideo(WORK_DIR, rawMp4);
console.log('muxing 36s audio track ...');
muxAudio(rawMp4, audioPath, OUT_MP4);
createSheet(OUT_MP4, OUT_SHEET, 6);

console.log('DEMO_DONE:', OUT_MP4);
console.log('SHEET_DONE:', OUT_SHEET);
