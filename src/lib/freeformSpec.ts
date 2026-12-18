import {
  buildCaptionsForPrompt,
  buildNarrationForPrompt,
  detectTheme,
  type TimelineBeat,
} from './customScene';

export type GenerationMode = 'freeform' | 'style';
export type AspectRatio = '9:16' | '16:9' | '1:1';
export type ResolutionPreset = '1080p' | '720p';
export type VisualElementType =
  | 'shape'
  | 'text'
  | 'chart'
  | 'svg'
  | 'particles'
  | 'illustration';
export type CameraMotion = 'none' | 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right';
export type TransitionType = 'fade' | 'wipe' | 'zoom' | 'slide';

export interface VisualElement {
  id: string;
  type: VisualElementType;
  label: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  size: number; // normalized 0.05..0.8
  color: string;
  animation: 'float' | 'pulse' | 'orbit' | 'rise' | 'typewriter' | 'spin';
  data?: number[]; // optional for chart elements
}

export interface StoryboardScene {
  id: string;
  order: number;
  title: string;
  description: string;
  duration: number;
  bgColor1: string;
  bgColor2: string;
  accentColor: string;
  textColor: string;
  fontWeight: '600' | '700' | '800';
  camera: CameraMotion;
  transition: TransitionType;
  voiceoverSegment: string;
  elements: VisualElement[];
}

export interface FreeformVideoSpec {
  version: '1.0';
  mode: 'freeform';
  title: string;
  subtitle: string;
  prompt: string;
  duration: number;
  aspectRatio: AspectRatio;
  resolution: ResolutionPreset;
  width: number;
  height: number;
  fps: 30;
  voiceoverEnabled: boolean;
  backgroundMusicEnabled: boolean;
  voice: string;
  audioPreset: string;
  voiceText: string;
  showCaptions: boolean;
  scenes: StoryboardScene[];
  timeline: TimelineBeat[];
  captions: Array<[number, number, string]>;
  template: 'template.html';
}

export function getDimensionsForAspect(
  aspectRatio: AspectRatio,
  resolution: ResolutionPreset
): { width: number; height: number } {
  const isHd = resolution === '1080p';
  if (aspectRatio === '16:9') {
    return isHd ? { width: 1920, height: 1080 } : { width: 1280, height: 720 };
  }
  if (aspectRatio === '1:1') {
    return isHd ? { width: 1080, height: 1080 } : { width: 720, height: 720 };
  }
  return isHd ? { width: 1080, height: 1920 } : { width: 720, height: 1280 };
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function safeColor(v: unknown, fallback: string): string {
  const s = String(v || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
}

function inferElementsForDescription(
  desc: string,
  accent: string,
  accent2: string,
  idx: number
): VisualElement[] {
  const d = desc.toLowerCase();
  const list: VisualElement[] = [
    {
      id: `el_${idx}_bg_particles`,
      type: 'particles',
      label: 'Ambient Particles',
      x: 0.5,
      y: 0.5,
      size: 0.6,
      color: accent,
      animation: 'float',
    },
  ];

  if (/(chart|graph|growth|data|percent|metric|revenue|bar|trend)/.test(d)) {
    list.push({
      id: `el_${idx}_chart`,
      type: 'chart',
      label: 'Animated Metrics',
      x: 0.5,
      y: 0.58,
      size: 0.45,
      color: accent,
      animation: 'rise',
      data: [28, 46, 62, 79, 94],
    });
  } else if (/(rocket|space|mars|planet|orbit|star|galaxy|moon)/.test(d)) {
    list.push(
      {
        id: `el_${idx}_planet`,
        type: 'illustration',
        label: 'Orbital Planet',
        x: 0.5,
        y: 0.62,
        size: 0.36,
        color: accent2,
        animation: 'orbit',
      },
      {
        id: `el_${idx}_rocket`,
        type: 'svg',
        label: 'Rocket Motion Path',
        x: 0.5,
        y: 0.48,
        size: 0.24,
        color: accent,
        animation: 'rise',
      }
    );
  } else if (/(village|sunrise|sun|nature|tree|bird|character|magic|forest)/.test(d)) {
    list.push(
      {
        id: `el_${idx}_sun`,
        type: 'illustration',
        label: 'Radiant Horizon',
        x: 0.5,
        y: 0.46,
        size: 0.34,
        color: accent2,
        animation: 'pulse',
      },
      {
        id: `el_${idx}_svg`,
        type: 'svg',
        label: 'Organic Motion',
        x: 0.5,
        y: 0.62,
        size: 0.32,
        color: accent,
        animation: 'float',
      }
    );
  } else {
    list.push(
      {
        id: `el_${idx}_shape`,
        type: 'shape',
        label: 'Kinetic Core',
        x: 0.5,
        y: 0.52,
        size: 0.28,
        color: accent,
        animation: idx % 2 === 0 ? 'orbit' : 'pulse',
      },
      {
        id: `el_${idx}_svg`,
        type: 'svg',
        label: 'Vector Accent',
        x: 0.5,
        y: 0.52,
        size: 0.36,
        color: accent2,
        animation: 'spin',
      }
    );
  }

  return list;
}

export function buildTimelineFromScenes(
  scenes: StoryboardScene[],
  voiceText: string,
  totalDuration: number
): TimelineBeat[] {
  const dur = Math.max(1, Math.round(totalDuration));
  const caps = buildCaptionsForPrompt(voiceText, dur);
  const beats: TimelineBeat[] = [];
  let cursor = 0;

  const sceneRanges = scenes.map((sc) => {
    const start = cursor;
    const end = cursor + Math.max(1, sc.duration);
    cursor = end;
    return { sc, start, end };
  });

  for (let s = 0; s < dur; s++) {
    const mid = s + 0.5;
    const mappedTime = (mid / dur) * Math.max(1, cursor);
    const activeScene =
      sceneRanges.find((r) => mappedTime >= r.start && mappedTime <= r.end)?.sc ||
      scenes[scenes.length - 1];
    const cap =
      caps.find(([cs, ce]) => mid >= cs && mid <= ce)?.[2] ||
      caps[Math.min(caps.length - 1, Math.floor((s / dur) * caps.length))]?.[2] ||
      activeScene?.title ||
      '';
    beats.push({
      range: `${s}s – ${Math.min(dur, s + 1)}s`,
      scene: activeScene ? `${activeScene.title}: ${activeScene.description}` : 'Motion sequence',
      audio: `"${cap}"`,
      caption: cap,
    });
  }

  return beats;
}

export function buildFallbackFreeformSpec(
  prompt: string,
  options: {
    duration?: number;
    aspectRatio?: AspectRatio;
    resolution?: ResolutionPreset;
    voiceoverEnabled?: boolean;
    backgroundMusicEnabled?: boolean;
    voice?: string;
    audioPreset?: string;
  } = {}
): FreeformVideoSpec {
  const cleanPrompt = prompt.trim() || 'Modern kinetic motion graphics showcase';
  const duration = clampNum(options.duration, 3, 60, 5);
  const aspectRatio: AspectRatio = options.aspectRatio || '9:16';
  const resolution: ResolutionPreset = options.resolution || '1080p';
  const { width, height } = getDimensionsForAspect(aspectRatio, resolution);
  const { theme, bg1, bg2, accent, accent2 } = detectTheme(cleanPrompt);
  const voiceoverEnabled = options.voiceoverEnabled ?? true;
  const backgroundMusicEnabled = options.backgroundMusicEnabled ?? true;
  const voice = voiceoverEnabled ? options.voice || 'en-US-GuyNeural' : 'none';
  const audioPreset = backgroundMusicEnabled ? options.audioPreset || 'auto' : 'none';

  const explicitScenes = [...cleanPrompt.matchAll(/Scene\s*\d+\s*:\s*([^\n]+)/gi)].map((m) =>
    m[1].trim()
  );

  const rawSegments =
    explicitScenes.length >= 2
      ? explicitScenes
      : [
          `Opening visual hook introducing ${cleanPrompt.slice(0, 60)}`,
          `Core kinetic motion & focal graphics for ${cleanPrompt.slice(0, 60)}`,
          `Climax & memorable closing composition`,
        ];

  const perDur = Number((duration / rawSegments.length).toFixed(2));
  const cameras: CameraMotion[] = ['zoom-in', 'pan-right', 'zoom-out', 'pan-left'];
  const transitions: TransitionType[] = ['fade', 'wipe', 'zoom', 'slide'];

  const scenes: StoryboardScene[] = rawSegments.map((seg, idx) => ({
    id: `scene_${idx + 1}`,
    order: idx + 1,
    title: idx === 0 ? 'Opening Hook' : idx === rawSegments.length - 1 ? 'Closing Impact' : `Scene ${idx + 1}`,
    description: seg,
    duration: idx === rawSegments.length - 1 ? Number((duration - perDur * idx).toFixed(2)) : perDur,
    bgColor1: bg1,
    bgColor2: bg2,
    accentColor: idx % 2 === 0 ? accent : accent2,
    textColor: '#ffffff',
    fontWeight: '700',
    camera: cameras[idx % cameras.length],
    transition: transitions[idx % transitions.length],
    voiceoverSegment: seg,
    elements: inferElementsForDescription(seg, accent, accent2, idx),
  }));

  const voiceText = buildNarrationForPrompt(cleanPrompt, theme);
  const captions = buildCaptionsForPrompt(voiceText, duration);
  const timeline = buildTimelineFromScenes(scenes, voiceText, duration);

  return {
    version: '1.0',
    mode: 'freeform',
    title: cleanPrompt.split(/[,.!?]/)[0].slice(0, 36).trim() || 'Freeform Video',
    subtitle: `${aspectRatio} · ${resolution} · AI Motion Graphics`,
    prompt: cleanPrompt,
    duration,
    aspectRatio,
    resolution,
    width,
    height,
    fps: 30,
    voiceoverEnabled,
    backgroundMusicEnabled,
    voice,
    audioPreset,
    voiceText,
    showCaptions: true,
    scenes,
    timeline,
    captions,
    template: 'template.html',
  };
}

export function validateFreeformSpec(
  raw: unknown,
  fallbackPrompt: string,
  options: {
    duration?: number;
    aspectRatio?: AspectRatio;
    resolution?: ResolutionPreset;
    voiceoverEnabled?: boolean;
    backgroundMusicEnabled?: boolean;
    voice?: string;
    audioPreset?: string;
  } = {}
): FreeformVideoSpec {
  const base = buildFallbackFreeformSpec(fallbackPrompt, options);
  if (!raw || typeof raw !== 'object') return base;

  const obj = raw as Record<string, unknown>;
  const aspectRatio: AspectRatio =
    obj.aspectRatio === '16:9' || obj.aspectRatio === '1:1' || obj.aspectRatio === '9:16'
      ? obj.aspectRatio
      : base.aspectRatio;
  const resolution: ResolutionPreset =
    obj.resolution === '720p' || obj.resolution === '1080p' ? obj.resolution : base.resolution;
  const { width, height } = getDimensionsForAspect(aspectRatio, resolution);
  const duration = clampNum(obj.duration, 3, 60, base.duration);

  const rawScenes = Array.isArray(obj.scenes) ? obj.scenes : [];
  const validCameras = new Set<CameraMotion>(['none', 'zoom-in', 'zoom-out', 'pan-left', 'pan-right']);
  const validTrans = new Set<TransitionType>(['fade', 'wipe', 'zoom', 'slide']);
  const validElemTypes = new Set<VisualElementType>([
    'shape',
    'text',
    'chart',
    'svg',
    'particles',
    'illustration',
  ]);
  const validAnims = new Set(['float', 'pulse', 'orbit', 'rise', 'typewriter', 'spin']);

  const seenSceneIds = new Set<string>();
  const scenes: StoryboardScene[] =
    rawScenes.length > 0
      ? rawScenes.slice(0, 12).map((s, idx) => {
          const sc = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
          const fb = base.scenes[idx % base.scenes.length];
          let sceneId = String(sc.id || `scene_${idx + 1}`);
          if (seenSceneIds.has(sceneId)) {
            sceneId = `scene_${idx + 1}_${sceneId}`;
          }
          seenSceneIds.add(sceneId);
          const elemsRaw = Array.isArray(sc.elements) ? sc.elements : [];
          const elements: VisualElement[] =
            elemsRaw.length > 0
              ? elemsRaw.slice(0, 8).map((e, eIdx) => {
                  const el = (e && typeof e === 'object' ? e : {}) as Record<string, unknown>;
                  const type = validElemTypes.has(el.type as VisualElementType)
                    ? (el.type as VisualElementType)
                    : 'shape';
                  const anim = validAnims.has(String(el.animation))
                    ? (String(el.animation) as VisualElement['animation'])
                    : 'float';
                  return {
                    id: String(el.id || `el_${idx}_${eIdx}`),
                    type,
                    label: String(el.label || 'Visual Element').slice(0, 48),
                    x: clampNum(el.x, 0.1, 0.9, 0.5),
                    y: clampNum(el.y, 0.15, 0.85, 0.52),
                    size: clampNum(el.size, 0.08, 0.75, 0.28),
                    color: safeColor(el.color, fb.accentColor),
                    animation: anim,
                    data: Array.isArray(el.data)
                      ? el.data.slice(0, 8).map((n) => clampNum(n, 0, 1000, 50))
                      : undefined,
                  };
                })
              : inferElementsForDescription(
                  String(sc.description || fb.description),
                  safeColor(sc.accentColor, fb.accentColor),
                  '#ffffff',
                  idx
                );

          return {
            id: sceneId,
            order: idx + 1,
            title: String(sc.title || `Scene ${idx + 1}`).slice(0, 48),
            description: String(sc.description || fb.description).slice(0, 240),
            duration: clampNum(sc.duration, 1, 30, Math.max(1, duration / rawScenes.length)),
            bgColor1: safeColor(sc.bgColor1, fb.bgColor1),
            bgColor2: safeColor(sc.bgColor2, fb.bgColor2),
            accentColor: safeColor(sc.accentColor, fb.accentColor),
            textColor: safeColor(sc.textColor, '#ffffff'),
            fontWeight:
              sc.fontWeight === '600' || sc.fontWeight === '800' ? sc.fontWeight : '700',
            camera: validCameras.has(sc.camera as CameraMotion)
              ? (sc.camera as CameraMotion)
              : fb.camera,
            transition: validTrans.has(sc.transition as TransitionType)
              ? (sc.transition as TransitionType)
              : fb.transition,
            voiceoverSegment: String(sc.voiceoverSegment || sc.description || '').slice(0, 240),
            elements,
          };
        })
      : base.scenes;

  // Normalize scene durations to sum exactly to `duration`
  const sumDur = scenes.reduce((acc, s) => acc + s.duration, 0) || 1;
  const normalizedScenes = scenes.map((s) => ({
    ...s,
    duration: Number(((s.duration / sumDur) * duration).toFixed(2)),
  }));

  const voiceText =
    typeof obj.voiceText === 'string' && obj.voiceText.trim()
      ? obj.voiceText.replace(/\bScene\s*\d+\s*:\s*/gi, ' ').replace(/\s+/g, ' ').trim()
      : base.voiceText;

  const captions = buildCaptionsForPrompt(voiceText, duration);
  const timeline = buildTimelineFromScenes(normalizedScenes, voiceText, duration);

  return {
    ...base,
    title: String(obj.title || base.title).slice(0, 60),
    subtitle: String(obj.subtitle || base.subtitle).slice(0, 90),
    duration,
    aspectRatio,
    resolution,
    width,
    height,
    voiceText,
    scenes: normalizedScenes,
    timeline,
    captions,
  };
}

export function compileFreeformHtml(spec: FreeformVideoSpec): string {
  const { width: W, height: H } = spec;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
@font-face{font-family:'Poppins';font-weight:400;src:url(fonts/poppins-latin-400-normal.woff2) format('woff2')}
@font-face{font-family:'Poppins';font-weight:700;src:url(fonts/poppins-latin-700-normal.woff2) format('woff2')}
*{margin:0;padding:0;box-sizing:border-box}
html,body,#root{width:${W}px;height:${H}px;overflow:hidden;background:#09090b;font-family:'Poppins',sans-serif}
#c{position:absolute;inset:0;width:${W}px;height:${H}px;display:block}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="__DURATION__" data-fps="30" data-width="${W}" data-height="${H}">
  <canvas id="c" width="${W}" height="${H}"></canvas>
</div>
<script src="vendor/gsap.min.js"></script>
<script>
(function(){
  const gsap = window.gsap;
  const SPEC = __SPEC__;
  const DUR = Number(document.getElementById('root').dataset.duration) || ${spec.duration};
  const ctx = document.getElementById('c').getContext('2d');
  const W = ${W}, H = ${H}, TAU = Math.PI * 2;
  const MIN_DIM = Math.min(W, H);

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);

  function renderElement(el, t, lt, scDur, accent) {
    const cx = el.x * W;
    const cy = el.y * H;
    const sz = el.size * MIN_DIM;
    const p = clamp(lt / Math.max(0.5, scDur));
    let dx = 0, dy = 0, rot = 0, sc = 1;

    if (el.animation === 'float') dy = Math.sin(t * 2.4 + cx) * (sz * 0.08);
    else if (el.animation === 'pulse') sc = 1 + Math.sin(t * 3.5) * 0.09;
    else if (el.animation === 'orbit') { dx = Math.cos(t * 1.6) * (sz * 0.14); dy = Math.sin(t * 1.6) * (sz * 0.09); }
    else if (el.animation === 'rise') dy = (1 - easeOut(p * 1.4)) * (sz * 0.45);
    else if (el.animation === 'spin') rot = t * 0.9;

    ctx.save();
    ctx.translate(cx + dx, cy + dy);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    ctx.fillStyle = el.color || accent;
    ctx.strokeStyle = el.color || accent;

    if (el.type === 'particles') {
      for (let i = 0; i < 28; i++) {
        const px = ((Math.sin(i * 19.3) * 0.5 + 0.5) * W) - cx;
        const py = (((i * 97 + t * 48) % H)) - cy;
        ctx.globalAlpha = 0.25 + 0.45 * Math.sin(t * 3 + i);
        ctx.beginPath(); ctx.arc(px, py, 2 + (i % 4) * 1.4, 0, TAU); ctx.fill();
      }
    } else if (el.type === 'chart') {
      const vals = Array.isArray(el.data) && el.data.length ? el.data : [30, 52, 68, 84, 96];
      const maxV = Math.max(...vals, 1);
      const bw = (sz * 1.35) / vals.length;
      const startX = -(sz * 0.67);
      vals.forEach((v, idx) => {
        const barP = easeOut((lt - idx * 0.12) / 0.55);
        const bh = (v / maxV) * (sz * 0.72) * barP;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.roundRect(startX + idx * bw + bw * 0.14, sz * 0.35 - bh, bw * 0.72, Math.max(4, bh), 8);
        ctx.fill();
      });
    } else if (el.type === 'svg') {
      ctx.lineWidth = Math.max(4, MIN_DIM * 0.005);
      for (let r = 0; r < 3; r++) {
        ctx.globalAlpha = 0.35 + r * 0.22;
        ctx.beginPath();
        const rad = Math.max(8, (sz * 0.38) * (0.45 + r * 0.28));
        ctx.ellipse(0, 0, rad, rad * 0.48, (r * Math.PI) / 3 + t * 0.3, 0, TAU);
        ctx.stroke();
      }
    } else if (el.type === 'illustration') {
      const glow = ctx.createRadialGradient(0, 0, sz * 0.08, 0, 0, sz * 0.65);
      glow.addColorStop(0, el.color || accent);
      glow.addColorStop(0.55, (el.color || accent) + '55');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, sz * 0.65, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(0, 0, sz * 0.2, 0, TAU); ctx.fill();
    } else if (el.type === 'text') {
      ctx.font = '700 ' + Math.round(MIN_DIM * 0.036) + 'px Poppins, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(el.label || ''), 0, 0, W * 0.8);
    } else {
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.roundRect(-sz * 0.3, -sz * 0.3, sz * 0.6, sz * 0.6, sz * 0.14);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSceneObj(sc, t, lt) {
    const p = clamp(lt / Math.max(0.4, sc.duration || 1));
    ctx.save();

    // Camera motion
    let camScale = 1, camX = 0;
    if (sc.camera === 'zoom-in') camScale = 1 + p * 0.08;
    else if (sc.camera === 'zoom-out') camScale = 1.08 - p * 0.08;
    else if (sc.camera === 'pan-left') camX = -p * W * 0.04;
    else if (sc.camera === 'pan-right') camX = p * W * 0.04;

    ctx.translate(W / 2 + camX, H / 2);
    ctx.scale(camScale, camScale);
    ctx.translate(-W / 2, -H / 2);

    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sc.bgColor1 || '#09090b');
    g.addColorStop(1, sc.bgColor2 || '#1e1b4b');
    ctx.fillStyle = g;
    ctx.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);

    const orb = ctx.createRadialGradient(W * 0.5, H * 0.52, 20, W * 0.5, H * 0.52, MIN_DIM * 0.58);
    orb.addColorStop(0, (sc.accentColor || '#fbbf24') + '44');
    orb.addColorStop(1, 'transparent');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, W, H);

    (sc.elements || []).forEach((el) => renderElement(el, t, lt, sc.duration || 1, sc.accentColor));

    // Typography overlay
    const titleP = easeOut(lt / 0.5);
    const padX = Math.round(W * 0.08);
    const topY = H > W ? Math.round(H * 0.14) : Math.round(H * 0.12);

    ctx.globalAlpha = titleP;
    ctx.font = '700 ' + Math.round(MIN_DIM * 0.022) + 'px Poppins, sans-serif';
    const badge = String(sc.title || 'SCENE').toUpperCase();
    const bw = ctx.measureText(badge).width + 36;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.strokeStyle = sc.accentColor || '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(padX, topY, bw, 42, 21); ctx.fill(); ctx.stroke();
    ctx.fillStyle = sc.accentColor || '#fbbf24';
    ctx.fillText(badge, padX + 18, topY + 28);

    ctx.font = (sc.fontWeight || '700') + ' ' + Math.round(MIN_DIM * 0.056) + 'px Poppins, sans-serif';
    ctx.fillStyle = sc.textColor || '#ffffff';
    ctx.fillText(String(SPEC.title || ''), padX, topY + Math.round(MIN_DIM * 0.09) + (1 - titleP) * 24, W - padX * 2);

    ctx.globalAlpha = titleP * 0.85;
    ctx.font = '400 ' + Math.round(MIN_DIM * 0.028) + 'px Poppins, sans-serif';
    ctx.fillText(String(sc.description || ''), padX, topY + Math.round(MIN_DIM * 0.14) + (1 - titleP) * 18, W - padX * 2);

    ctx.restore();
  }

  function drawCaptions(t) {
    if (SPEC.showCaptions === false) return;
    const caps = Array.isArray(SPEC.captions) ? SPEC.captions : [];
    const tlList = Array.isArray(SPEC.timeline) ? SPEC.timeline : [];
    let text = '';
    if (SPEC.ttsSynced && caps.length > 0) {
      const a = caps.find((c) => t >= c[0] && t <= c[1]);
      if (a) text = String(a[2] || '');
    } else if (tlList.length > 0) {
      const idx = Math.min(tlList.length - 1, Math.max(0, Math.floor(t)));
      text = String((tlList[idx] && tlList[idx].caption) || '');
    } else if (caps.length > 0) {
      const a = caps.find((c) => t >= c[0] && t <= c[1]);
      if (a) text = String(a[2] || '');
    }
    if (!text || text === '—') return;

    ctx.save();
    const fontSize = Math.round(MIN_DIM * 0.032);
    ctx.font = '700 ' + fontSize + 'px Poppins, sans-serif';
    const tw = Math.min(W * 0.86, ctx.measureText(text).width + 58);
    const th = Math.round(fontSize * 2.1);
    const cx = W / 2;
    const cy = H > W ? Math.round(H * 0.72) : Math.round(H * 0.82);

    ctx.fillStyle = 'rgba(9, 9, 11, 0.92)';
    ctx.strokeStyle = (SPEC.scenes && SPEC.scenes[0] && SPEC.scenes[0].accentColor) || '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy, tw, th, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, cy + Math.round(th * 0.65), W * 0.8);
    ctx.restore();
  }

  function draw(t) {
    const scenes = Array.isArray(SPEC.scenes) && SPEC.scenes.length ? SPEC.scenes : [];
    if (!scenes.length) return;
    let cursor = 0, active = scenes[0], activeStart = 0;
    for (const sc of scenes) {
      const end = cursor + (sc.duration || 1);
      if (t >= cursor && t <= end) { active = sc; activeStart = cursor; break; }
      cursor = end;
      active = sc;
      activeStart = cursor - (sc.duration || 1);
    }
    drawSceneObj(active, t, Math.max(0, t - activeStart));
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
}
