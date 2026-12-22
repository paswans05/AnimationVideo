import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { checkSetup, createSheet, muxAudio, prepare, renderVideo } from './anim.mjs';
import { generateTrackWithVoiceover } from './voiceover.mjs';

const args = process.argv.slice(2);
if (args.length < 1) {
  console.error('usage: node render_clips.mjs <spec.json>');
  process.exit(1);
}

const specPath = path.resolve(args[0]);
const jobDir = path.dirname(specPath);
const spec = JSON.parse(fs.readFileSync(specPath, 'utf-8').replace(/^\uFEFF/, ''));

const AGNES_DOMAINS = {
  com: 'https://apihub.agnes-ai.com/v1',
  cn: 'https://api.agnes-ai.cn/v1',
  cn_bak: 'https://apihub.agnes-ai.cn/v1',
};

const agnesKey = (
  process.env.AGNES_API_KEY_RUNTIME ||
  process.env.AGNES_API_KEY ||
  process.env.AGNES_KEY ||
  ''
).trim();
const domainKey = String(spec.agnesDomain || 'com');
const baseUrl = AGNES_DOMAINS[domainKey] || AGNES_DOMAINS.com;
const rootUrl = baseUrl.replace(/\/v1$/, '');

const shots = Array.isArray(spec.shots) && spec.shots.length > 0 ? spec.shots : [];
if (shots.length === 0) {
  console.error('No shots found in clip spec');
  process.exit(1);
}

const outMp4 = path.join(jobDir, 'spec.mp4');
const outSheet = path.join(jobDir, 'spec.sheet.jpg');
const workRoot = path.join(jobDir, '.work');
fs.mkdirSync(workRoot, { recursive: true });

function sizeForAspect(aspectRatio) {
  if (aspectRatio === '16:9') return { w: 1280, h: 720, sizeStr: '1280x720' };
  if (aspectRatio === '1:1') return { w: 720, h: 720, sizeStr: '720x720' };
  return { w: 720, h: 1280, sizeStr: '720x1280' };
}

const dims = sizeForAspect(spec.aspectRatio || '16:9');

async function submitAndPollAgnesShot(shot, idx) {
  const shotMp4 = path.join(workRoot, `shot_${idx + 1}.mp4`);
  const payload = {
    model: spec.model || 'agnes-video-2.5-flash',
    mode: idx === 0 && spec.referenceImage ? 'reference' : 'text',
    prompt: shot.visualPrompt,
    seconds: String(Math.min(12, Math.max(4, Math.round(shot.duration || 5)))),
    aspect_ratio: spec.aspectRatio || '16:9',
    size: '720P',
  };
  if (idx === 0 && spec.referenceImage) {
    payload.images = [spec.referenceImage];
  }

  console.log(`[Agnes] Submitting shot ${idx + 1}/${shots.length} (${payload.model}, ${payload.seconds}s, ${payload.size})...`);
  let submitData = null;
  const maxSubmitAttempts = 6;
  for (let attempt = 1; attempt <= maxSubmitAttempts; attempt++) {
    const submitRes = await fetch(`${baseUrl}/videos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${agnesKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (submitRes.ok) {
      submitData = await submitRes.json();
      break;
    }

    const errTxt = await submitRes.text();
    const isBusy = submitRes.status === 429 || submitRes.status === 503 || errTxt.includes('video_queue_full');
    if (isBusy && attempt < maxSubmitAttempts) {
      console.log(`[Agnes] Queue busy (${submitRes.status}), retrying shot ${idx + 1} in 15s (attempt ${attempt}/${maxSubmitAttempts})...`);
      await new Promise((r) => setTimeout(r, 15000));
      continue;
    }
    throw new Error(`Agnes submit failed (${submitRes.status}): ${errTxt.slice(0, 180)}`);
  }
  const videoId = submitData.id || submitData.video_id || submitData.task_id;
  if (!videoId) {
    throw new Error(`Agnes did not return a video ID: ${JSON.stringify(submitData).slice(0, 160)}`);
  }
  console.log(`[Agnes] Shot ${idx + 1} queued: ${videoId}`);

  const maxWaitMs = 15 * 60 * 1000;
  const start = Date.now();
  let pollCount = 0;

  while (Date.now() - start < maxWaitMs) {
    pollCount++;
    const waitMs = pollCount <= 3 ? 5000 : 12000;
    await new Promise((r) => setTimeout(r, waitMs));

    let pollRes = await fetch(`${baseUrl}/videos/${encodeURIComponent(videoId)}`, {
      headers: { Authorization: `Bearer ${agnesKey}` },
    });
    if (pollRes.status === 404 || pollRes.status === 400) {
      pollRes = await fetch(`${rootUrl}/agnesapi?video_id=${encodeURIComponent(videoId)}`, {
        headers: { Authorization: `Bearer ${agnesKey}` },
      });
    }
    if (!pollRes.ok) continue;

    const statusData = await pollRes.json();
    const st = String(statusData.status || statusData.state || '').toLowerCase();
    const progress = statusData.progress ?? '';
    console.log(`[Agnes] Shot ${idx + 1} status=${st} ${progress ? `(${progress}%)` : ''}`);

    if (st === 'completed' || st === 'succeeded' || st === 'done') {
      const videoUrl =
        statusData.url ||
        statusData.video_url ||
        statusData?.metadata?.url ||
        statusData?.output?.url;
      if (!videoUrl) {
        throw new Error(`Agnes completed without video URL: ${JSON.stringify(statusData).slice(0, 180)}`);
      }
      const dl = await fetch(videoUrl);
      if (!dl.ok) throw new Error(`Failed downloading Agnes clip (${dl.status})`);
      const buf = Buffer.from(await dl.arrayBuffer());
      fs.writeFileSync(shotMp4, buf);
      return shotMp4;
    }

    if (st === 'failed' || st === 'error') {
      const msg = statusData?.error?.message || statusData?.message || 'Unknown Agnes failure';
      throw new Error(`Agnes shot ${idx + 1} failed: ${msg}`);
    }
  }
  throw new Error(`Agnes shot ${idx + 1} timed out after 15m`);
}

function renderLocalFallbackShot(shot, idx) {
  const shotDir = path.join(workRoot, `shot_${idx + 1}_work`);
  const shotTemplate = path.join(workRoot, `shot_${idx + 1}.html`);
  const shotMp4 = path.join(workRoot, `shot_${idx + 1}.mp4`);
  const dur = Math.max(3, Number(shot.duration) || 5);
  const bg1 = shot.bgColor1 || '#09090b';
  const bg2 = shot.bgColor2 || '#1e1b4b';
  const accent = shot.accentColor || '#fbbf24';

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><style>
@font-face{font-family:'Poppins';font-weight:700;src:url(fonts/poppins-latin-700-normal.woff2) format('woff2')}
@font-face{font-family:'Poppins';font-weight:400;src:url(fonts/poppins-latin-400-normal.woff2) format('woff2')}
*{margin:0;padding:0;box-sizing:border-box}
html,body,#root{width:${dims.w}px;height:${dims.h}px;overflow:hidden;background:${bg1};font-family:'Poppins',sans-serif}
#c{position:absolute;inset:0;width:${dims.w}px;height:${dims.h}px;display:block}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="__DURATION__" data-fps="30" data-width="${dims.w}" data-height="${dims.h}">
  <canvas id="c" width="${dims.w}" height="${dims.h}"></canvas>
</div>
<script src="vendor/gsap.min.js"></script>
<script>
(function(){
  const gsap = window.gsap;
  const DUR = Number(document.getElementById('root').dataset.duration) || ${dur};
  const ctx = document.getElementById('c').getContext('2d');
  const W = ${dims.w}, H = ${dims.h}, MIN = Math.min(W, H), TAU = Math.PI * 2;
  function draw(t) {
    const p = Math.min(1, Math.max(0, t / DUR));
    ctx.save();
    ctx.translate(W/2, H/2);
    ctx.scale(1 + p * 0.08, 1 + p * 0.08);
    ctx.translate(-W/2, -H/2);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '${bg1}'); g.addColorStop(1, '${bg2}');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const orb = ctx.createRadialGradient(W*0.5, H*0.52, 20, W*0.5, H*0.52, MIN*0.55);
    orb.addColorStop(0, '${accent}55'); orb.addColorStop(1, 'transparent');
    ctx.fillStyle = orb; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 24; i++) {
      const px = (Math.sin(i * 19.3) * 0.5 + 0.5) * W;
      const py = (i * 97 + t * 55) % H;
      ctx.globalAlpha = 0.3 + 0.5 * Math.sin(t * 3 + i);
      ctx.fillStyle = '${accent}';
      ctx.beginPath(); ctx.arc(px, py, 2 + (i % 4) * 1.5, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '${accent}'; ctx.lineWidth = 4;
    for (let r = 0; r < 3; r++) {
      ctx.globalAlpha = 0.35 + r * 0.2;
      ctx.beginPath();
      ctx.ellipse(W/2, H*0.54, MIN*0.2*(0.6+r*0.25), MIN*0.1*(0.6+r*0.25), r + t*0.35, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '${accent}';
    ctx.font = '700 ' + Math.round(MIN*0.028) + 'px Poppins, sans-serif';
    ctx.fillText('SHOT ${idx + 1} · ${String(spec.taskType || 'CLIP').toUpperCase()}', Math.round(W*0.08), Math.round(H*0.16));
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 ' + Math.round(MIN*0.048) + 'px Poppins, sans-serif';
    ctx.fillText(${JSON.stringify(String(shot.title || `Shot ${idx + 1}`))}, Math.round(W*0.08), Math.round(H*0.24), W*0.84);
    ctx.globalAlpha = 0.82;
    ctx.font = '400 ' + Math.round(MIN*0.028) + 'px Poppins, sans-serif';
    ctx.fillText(${JSON.stringify(String(shot.visualPrompt || '').slice(0, 72))}, Math.round(W*0.08), Math.round(H*0.30), W*0.84);
    ctx.restore();
  }
  const tl = gsap.timeline({ paused: true });
  const st = { t: 0 };
  draw(0);
  tl.to(st, { t: DUR, duration: DUR, ease: 'none', onUpdate: () => draw(st.t) }, 0);
  tl.set({}, {}, DUR);
  window.__timelines = { main: tl };
})();
</script></body></html>`;

  fs.writeFileSync(shotTemplate, html, 'utf-8');
  checkSetup(false);
  prepare(shotTemplate, { title: shot.title, width: dims.w, height: dims.h }, dur, shotDir, false);
  renderVideo(shotDir, shotMp4);
  return shotMp4;
}

async function main() {
  const shotFiles = [];
  for (let i = 0; i < shots.length; i++) {
    const shot = shots[i];
    if (agnesKey && spec.engine !== 'procedural') {
      const mp4 = await submitAndPollAgnesShot(shot, i);
      shotFiles.push(mp4);
    } else {
      console.log(`[Clips] Rendering shot ${i + 1}/${shots.length} locally (no Agnes key set — procedural clip mode)...`);
      shotFiles.push(renderLocalFallbackShot(shot, i));
    }
  }

  const stitchedSilent = path.join(workRoot, 'stitched_silent.mp4');
  if (shotFiles.length === 1) {
    fs.copyFileSync(shotFiles[0], stitchedSilent);
  } else {
    console.log(`[Clips] Stitching ${shotFiles.length} shots with ffmpeg...`);
    const inputs = shotFiles.flatMap((f) => ['-i', f]);
    const filterParts = shotFiles
      .map(
        (_, i) =>
          `[${i}:v]scale=${dims.w}:${dims.h}:force_original_aspect_ratio=decrease,pad=${dims.w}:${dims.h}:(ow-iw)/2:(oh-ih)/2,fps=30,setsar=1,format=yuv420p[v${i}]`
      )
      .join(';');
    const concatInputs = shotFiles.map((_, i) => `[v${i}]`).join('');
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      ...inputs,
      '-filter_complex',
      `${filterParts};${concatInputs}concat=n=${shotFiles.length}:v=1:a=0[vout]`,
      '-map',
      '[vout]',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      stitchedSilent,
    ]);
  }

  // Probe total stitched video duration
  let totalDur = Number(spec.totalDuration) || shots.reduce((s, sh) => s + (Number(sh.duration) || 5), 0);
  try {
    const dStr = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', stitchedSilent],
      { encoding: 'utf-8' }
    ).trim();
    const dNum = parseFloat(dStr);
    if (Number.isFinite(dNum) && dNum > 0) totalDur = dNum;
  } catch {
    // keep fallback totalDur
  }

  const audioPath = path.join(workRoot, 'audio.wav');
  const voice = spec.voiceoverEnabled === false ? 'none' : String(spec.voice || 'en-US-GuyNeural');
  const preset = spec.backgroundMusicEnabled === false ? 'none' : 'auto';
  const audioRes = generateTrackWithVoiceover(audioPath, {
    duration: totalDur,
    preset,
    skillId: 'custom',
    theme: 'cyberpunk',
    voice,
    voiceText: String(spec.voiceText || ''),
  });

  // Burn synced subtitles if captionsEnabled and TTS captions exist
  let videoForMux = stitchedSilent;
  if (spec.captionsEnabled !== false && Array.isArray(audioRes?.captions) && audioRes.captions.length > 0) {
    const srtPath = path.join(workRoot, 'subs.srt');
    const fmtSrt = (sec) => {
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = Math.floor(sec % 60);
      const ms = Math.round((sec - Math.floor(sec)) * 1000);
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
    };
    const srtBody = audioRes.captions
      .map(([s, e, txt], idx) => `${idx + 1}\n${fmtSrt(s)} --> ${fmtSrt(e)}\n${txt}\n`)
      .join('\n');
    fs.writeFileSync(srtPath, srtBody, 'utf-8');
    const subMp4 = path.join(workRoot, 'stitched_subbed.mp4');
    try {
      const escapedSrt = srtPath.replace(/\\/g, '/').replace(/:/g, '\\:');
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-y',
        '-i',
        stitchedSilent,
        '-vf',
        `subtitles='${escapedSrt}':force_style='FontName=Arial,FontSize=18,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BackColour=&H80000000,BorderStyle=3,Outline=2,MarginV=36'`,
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        subMp4,
      ]);
      if (fs.existsSync(subMp4)) videoForMux = subMp4;
    } catch (e) {
      console.warn('[Clips] Subtitle burn skipped:', e.message);
    }
  }

  if (audioRes?.hasAudio && fs.existsSync(audioPath)) {
    console.log('[Clips] Muxing voiceover & audio track...');
    muxAudio(videoForMux, audioPath, outMp4);
  } else {
    fs.copyFileSync(videoForMux, outMp4);
  }

  createSheet(outMp4, outSheet, Math.min(6, Math.max(3, shots.length)));
  console.log('CLIPS_DONE:', outMp4);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
