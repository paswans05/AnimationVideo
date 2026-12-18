import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import {
  fallbackGenerateSpec,
  getSkill,
  type SkillMeta,
} from '@/lib/skills';
import {
  buildCaptionsForPrompt,
  buildNarrationForPrompt,
  buildTimeline,
  detectTheme,
  type TimelineBeat,
} from '@/lib/customScene';

import {
  buildFallbackFreeformSpec,
  compileFreeformHtml,
  validateFreeformSpec,
  type AspectRatio,
  type FreeformVideoSpec,
  type GenerationMode,
  type ResolutionPreset,
} from '@/lib/freeformSpec';

interface GenerateBody {
  prompt?: string;
  skillId?: string;
  generationMode?: GenerationMode;
  apiKey?: string;
  provider?: 'gemini' | 'nvidia';
  model?: string;
  duration?: number;
  aspectRatio?: AspectRatio;
  resolution?: ResolutionPreset;
  voiceoverEnabled?: boolean;
  backgroundMusicEnabled?: boolean;
  voice?: string;
  action?: 'storyboard' | 'regenerate-scene';
  sceneIndex?: number;
  existingSpec?: FreeformVideoSpec;
}

function formatShortError(provider: string, status: number, errText: string): string {
  if (status === 429) return `${provider} quota exceeded (429). Try another model.`;
  if (status === 503) return `${provider} model busy (503). Retry or switch model.`;
  if (status === 404) return `${provider} model unavailable (404). Pick another model.`;
  if (status === 401 || status === 403) return `Invalid ${provider} API key.`;
  try {
    const parsedErr = JSON.parse(errText);
    const msg = String(parsedErr?.error?.message || parsedErr?.detail || '').split('.')[0].trim();
    if (msg) return `${provider} (${status}): ${msg.slice(0, 90)}`;
  } catch {
    const cleanText = errText.replace(/^\d{3}\s+/, '').split('.')[0].trim();
    if (cleanText) return `${provider} (${status}): ${cleanText.slice(0, 90)}`;
  }
  return `${provider} error (${status}).`;
}

function sanitizeGeminiModel(model?: string): string {
  const m = (model || '').trim().replace(/^models\//, '');
  return /^gemini-[a-zA-Z0-9._-]+$/.test(m) ? m : 'gemini-3-flash-preview';
}

function sanitizeNvidiaModel(model?: string): string {
  const m = (model || '').trim();
  return /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(m) ? m : 'qwen/qwen4-35b-a3b';
}

function buildFreeformStoryboardInstruction(
  targetDuration: number,
  aspectRatio: AspectRatio,
  resolution: ResolutionPreset
): string {
  const sceneCount = targetDuration >= 20 ? 5 : targetDuration >= 10 ? 4 : 3;
  return `You are an expert AI motion-graphics director for AnimationVideo Studio.
Independently design a custom ${targetDuration}s animated video (${aspectRatio}, ${resolution}) from the user's prompt WITHOUT forcing any predefined template.

Break the concept into ${sceneCount} logical storyboard scenes whose durations sum to ${targetDuration} seconds.
For each scene, choose cohesive colors, typography weight, camera movement ("none"|"zoom-in"|"zoom-out"|"pan-left"|"pan-right"), transition ("fade"|"wipe"|"zoom"|"slide"), and 2-4 visual elements ("shape"|"text"|"chart"|"svg"|"particles"|"illustration") with animations ("float"|"pulse"|"orbit"|"rise"|"typewriter"|"spin").

Write a natural, warm spoken narration ("voiceText", ~${Math.round(targetDuration * 1.9)} words total) that flows across all scenes without saying "Scene 1".

Return ONLY valid JSON:
{
  "title": "short 2-5 word headline",
  "subtitle": "concise supporting tagline",
  "duration": ${targetDuration},
  "aspectRatio": "${aspectRatio}",
  "resolution": "${resolution}",
  "voiceText": "full spoken narration",
  "scenes": [
    {
      "id": "scene_1",
      "title": "Opening Hook",
      "description": "concrete visual action in this scene",
      "duration": ${Number((targetDuration / sceneCount).toFixed(2))},
      "bgColor1": "#09090b",
      "bgColor2": "#1e1b4b",
      "accentColor": "#fbbf24",
      "textColor": "#ffffff",
      "fontWeight": "700",
      "camera": "zoom-in",
      "transition": "fade",
      "voiceoverSegment": "narration part for this scene",
      "elements": [
        { "id": "el_1", "type": "particles", "label": "Ambient Glow", "x": 0.5, "y": 0.5, "size": 0.6, "color": "#fbbf24", "animation": "float" },
        { "id": "el_2", "type": "svg", "label": "Orbital Rings", "x": 0.5, "y": 0.52, "size": 0.36, "color": "#38bdf8", "animation": "orbit" }
      ]
    }
  ]
}`;
}

function buildCustomSceneInstruction(targetDuration: number): string {
  const totalSecs = Math.max(1, Math.round(targetDuration));
  return `You are an expert motion graphics director & HTML5 Canvas/GSAP engineer creating a 1080x1920 vertical video for the user's prompt.
You MUST follow these pre-defined quality standards for SCENE, VOICE, and CAPTION:

=== 1. PRE-DEFINED SCENE QUALITY RULES ===
- Drive draw(t) directly from SPEC.timeline[idx] (idx = Math.min(SPEC.timeline.length - 1, Math.floor(t))) so EVERY second's beat in the Generated Breakdown renders its own distinct visual scene matching SPEC.timeline[idx].scene (not a single static scene).
- If the prompt has multiple scenes (e.g. "Scene 1: ... Scene 2: ... Scene 3: ... Scene 4: ..."), split the ${targetDuration}s duration cleanly across EVERY scene using dedicated drawScene1/drawScene2/... functions with smooth crossfade/wipe transitions.
- Every scene MUST have multi-layered depth: rich gradient sky/backdrop, parallax midground (hills, village, skyline, trees, nebulae), expressive animated foreground characters/subjects (eyes, limbs, motion), ambient particles (birds, fireflies, dust, stars, sparkles), and radial lighting/glow.
- Never render static frames or plain solid backgrounds — keep subtle camera/wind/particle motion alive in every second.

=== 2. PRE-DEFINED VOICEOVER ("voiceText") RULES ===
- Write a warm, natural, story-driven spoken narration (~${Math.round(targetDuration * 1.9)} words total for ${targetDuration}s) that flows smoothly across all scenes without rushing.
- NEVER say "Scene 1" or "Scene 2" out loud. Use natural commas and periods so TTS pacing sounds human.

=== 3. PRE-DEFINED CAPTION & TIMELINE RULES ===
- "timeline" MUST contain exactly ${totalSecs} entries, one per second ("0s – 1s", "1s – 2s", ..., "${totalSecs - 1}s – ${totalSecs}s").
- Every second's "caption" MUST be a short 2–5 word phrase taken directly in order from "voiceText", and "audio" MUST match that exact spoken phrase so voice and on-screen caption stay 100% synced.
- Every second's "scene" MUST describe the concrete visual action happening at that exact second.

=== 4. STRICT HTML5 + GSAP CONTRACT ===
1. Include <div id="root" data-composition-id="main" data-start="0" data-duration="__DURATION__" data-fps="30" data-width="1080" data-height="1920">
2. Load <script src="vendor/gsap.min.js"></script>
3. Available local fonts in fonts/: poppins-latin-400-normal.woff2, poppins-latin-700-normal.woff2
4. Read const SPEC = __SPEC__; and const DUR = Number(document.getElementById('root').dataset.duration) || ${targetDuration};
5. Draw everything onto <canvas id="c" width="1080" height="1920"></canvas> (including visuals, characters, and captions).
6. Do NOT draw captions inside your canvas code — leave y=1320..1460 clear so AnimationVideo's synced TTS caption overlay renders cleanly without overlapping.
7. NEVER hardcode SPEC — you MUST write: const SPEC = __SPEC__;
7. Create const tl = gsap.timeline({ paused: true });
   Drive all canvas drawing deterministically from tl: tl.to(state, { t: DUR, duration: DUR, ease: 'none', onUpdate: () => draw(state.t) }, 0);
   Also set tl.set({}, {}, DUR);
8. Register window.__timelines = window.__timelines || {}; window.__timelines['main'] = tl;
9. Do NOT auto-play on load. In browser preview (!navigator.webdriver), pause at a preview frame (tl.pause(Math.min(0.9, DUR * 0.2))) and listen for window.addEventListener('message', (e) => { if (e.data === 'play') tl.restart(); else if (e.data === 'pause') tl.pause(); });
10. Keep all text inside the Instagram safe area (top >= 220px, bottom <= 1500px, left/right >= 80px).

Return ONLY valid JSON:
{
  "title": "short 2-4 word headline",
  "subtitle": "short supporting line",
  "duration": ${targetDuration},
  "accent": "#rrggbb",
  "voiceText": "natural engaging spoken narration covering all scenes for ${targetDuration} seconds (~${Math.round(targetDuration * 1.9)} words)",
  "timeline": [
    { "range": "0s – 1s", "scene": "exact visual action in this second", "audio": "exact spoken phrase in this second", "caption": "2-5 word caption from voiceText" }
  ],
  "html": "<!doctype html>..."
}`;
}

function escapeControlCharsInJsonStrings(input: string): string {
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (inString && ch === '\\') {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString) {
      const code = ch.charCodeAt(0);
      if (ch === '\n') {
        out += '\\n';
        continue;
      }
      if (ch === '\r') {
        out += '\\r';
        continue;
      }
      if (ch === '\t') {
        out += '\\t';
        continue;
      }
      if (code < 0x20) {
        continue;
      }
    }
    out += ch;
  }
  return out;
}

function safeParseJsonObject(rawText: string): Record<string, unknown> | null {
  let cleaned = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    return JSON.parse(escapeControlCharsInJsonStrings(cleaned)) as Record<string, unknown>;
  }
}

function parseCustomSceneResponse(
  rawText: string,
  prompt: string,
  targetDuration: number
): { spec: Record<string, unknown>; html: string; timeline: TimelineBeat[] } | null {
  const parsed = safeParseJsonObject(rawText);
  if (!parsed?.html || typeof parsed.html !== 'string' || !parsed.html.includes('__timelines')) {
    return null;
  }

  const dur = targetDuration;
  const detectedTheme = detectTheme(prompt).theme;
  const rawVoice =
    typeof parsed.voiceText === 'string' && parsed.voiceText.trim()
      ? parsed.voiceText.trim()
      : buildNarrationForPrompt(prompt, detectedTheme);
  const voiceText = rawVoice.replace(/\bScene\s*\d+\s*:\s*/gi, ' ').replace(/\s+/g, ' ').trim();
  const fallbackCaps = buildCaptionsForPrompt(voiceText, dur);
  const timeline: TimelineBeat[] =
    Array.isArray(parsed.timeline) && parsed.timeline.length > 0
      ? parsed.timeline.map((b: TimelineBeat, idx: number) => {
          const cleanCap = String(b.caption || '')
            .replace(/\bScene\s*\d+\s*:\s*/gi, '')
            .trim();
          const cap = cleanCap || fallbackCaps[Math.min(fallbackCaps.length - 1, idx)]?.[2] || '';
          return {
            range: b.range || `${idx}s – ${Math.min(dur, idx + 1)}s`,
            scene: b.scene || '',
            audio: `"${cap}"`,
            caption: cap,
          };
        })
      : buildTimeline(detectedTheme, fallbackCaps, voiceText, dur, prompt);
  const captions = timeline.map((b, idx) => [idx, Math.min(dur, idx + 1), b.caption] as [number, number, string]);

  return {
    spec: {
      title: String(parsed.title || prompt.slice(0, 32)),
      subtitle: String(parsed.subtitle || ''),
      duration: dur,
      accent: String(parsed.accent || '#8b5cf6'),
      theme: detectedTheme,
      voiceText,
      captions,
      timeline,
      showCaptions: true,
      template: 'template.html',
    },
    html: parsed.html,
    timeline,
  };
}

async function callGeminiPreset(
  apiKey: string,
  prompt: string,
  selectedSkill: SkillMeta,
  modelId: string
): Promise<{ skillId: string; spec: Record<string, unknown> } | null> {
  const systemInstruction = `You are the AI director for AnimationVideo Studio.
Generate a valid spec JSON object for the "${selectedSkill.id}" (${selectedSkill.name}) skill: ${selectedSkill.tagline}
Constraints: ${selectedSkill.promptGuidance}
Defaults: ${JSON.stringify(selectedSkill.defaults)}

Return ONLY valid JSON: { "spec": { ... } }`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelId
    )}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${systemInstruction}\n\nUser prompt: ${prompt}` }] }],
        generationConfig: { temperature: 0.7, responseMimeType: 'application/json' },
      }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(formatShortError('Gemini', res.status, errText));
  }
  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;
  const parsed = JSON.parse(rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim());
  if (!parsed?.spec) return null;
  return {
    skillId: selectedSkill.id,
    spec: { ...structuredClone(selectedSkill.defaults), ...parsed.spec },
  };
}

async function callGeminiFreeformStoryboard(
  apiKey: string,
  prompt: string,
  modelId: string,
  options: {
    duration: number;
    aspectRatio: AspectRatio;
    resolution: ResolutionPreset;
    voiceoverEnabled: boolean;
    backgroundMusicEnabled: boolean;
    voice: string;
  }
): Promise<{ spec: FreeformVideoSpec; html: string; timeline: TimelineBeat[] } | null> {
  const sys = buildFreeformStoryboardInstruction(
    options.duration,
    options.aspectRatio,
    options.resolution
  );
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelId
    )}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${sys}\n\nUser prompt: ${prompt}` }] }],
        generationConfig: { temperature: 0.75, responseMimeType: 'application/json' },
      }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(formatShortError('Gemini', res.status, errText));
  }
  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;
  const parsed = safeParseJsonObject(rawText);
  const validated = validateFreeformSpec(parsed, prompt, options);
  return {
    spec: validated,
    html: compileFreeformHtml(validated),
    timeline: validated.timeline,
  };
}

async function callNvidiaFreeformStoryboard(
  apiKey: string,
  prompt: string,
  modelId: string,
  options: {
    duration: number;
    aspectRatio: AspectRatio;
    resolution: ResolutionPreset;
    voiceoverEnabled: boolean;
    backgroundMusicEnabled: boolean;
    voice: string;
  }
): Promise<{ spec: FreeformVideoSpec; html: string; timeline: TimelineBeat[] } | null> {
  const sys = buildFreeformStoryboardInstruction(
    options.duration,
    options.aspectRatio,
    options.resolution
  );
  const openai = new OpenAI({ apiKey, baseURL: 'https://integrate.api.nvidia.com/v1' });
  const baseMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: sys },
    { role: 'user', content: `User prompt: ${prompt}` },
  ];

  try {
    let completion;
    try {
      completion = await openai.chat.completions.create({
        model: modelId,
        messages: baseMessages,
        temperature: 0.3,
        max_tokens: 4096,
        stream: false,
      });
    } catch (firstErr) {
      if (firstErr instanceof OpenAI.APIError && firstErr.status === 400) {
        completion = await openai.chat.completions.create({
          model: modelId,
          messages: baseMessages,
          max_tokens: 4096,
          stream: false,
        });
      } else {
        throw firstErr;
      }
    }
    const rawText = completion.choices[0]?.message?.content;
    if (!rawText) return null;
    const parsed = safeParseJsonObject(rawText);
    const validated = validateFreeformSpec(parsed, prompt, options);
    return {
      spec: validated,
      html: compileFreeformHtml(validated),
      timeline: validated.timeline,
    };
  } catch (err) {
    if (err instanceof OpenAI.APIError) {
      throw new Error(formatShortError(`NVIDIA [${modelId}]`, err.status ?? 500, err.message));
    }
    throw err;
  }
}

async function callGeminiCustomScene(
  apiKey: string,
  prompt: string,
  modelId: string,
  targetDuration: number
): Promise<{ spec: Record<string, unknown>; html: string; timeline: TimelineBeat[] } | null> {
  const systemInstruction = buildCustomSceneInstruction(targetDuration);
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelId
    )}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${systemInstruction}\n\nUser prompt: ${prompt}` }] }],
        generationConfig: { temperature: 0.85, responseMimeType: 'application/json' },
      }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(formatShortError('Gemini', res.status, errText));
  }
  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;
  return parseCustomSceneResponse(rawText, prompt, targetDuration);
}

async function callNvidiaCustomScene(
  apiKey: string,
  prompt: string,
  modelId: string,
  targetDuration: number
): Promise<{ spec: Record<string, unknown>; html: string; timeline: TimelineBeat[] } | null> {
  const systemInstruction = buildCustomSceneInstruction(targetDuration);
  const openai = new OpenAI({
    apiKey,
    baseURL: 'https://integrate.api.nvidia.com/v1',
  });

  const baseMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: systemInstruction },
    { role: 'user', content: `User prompt: ${prompt}` },
  ];

  try {
    let completion;
    try {
      completion = await openai.chat.completions.create({
        model: modelId,
        messages: baseMessages,
        temperature: 0.3,
        max_tokens: 4096,
        stream: false,
      });
    } catch (firstErr) {
      if (firstErr instanceof OpenAI.APIError && firstErr.status === 400) {
        // Retry with minimal params for models that lock temperature/top_p
        completion = await openai.chat.completions.create({
          model: modelId,
          messages: baseMessages,
          max_tokens: 4096,
          stream: false,
        });
      } else {
        throw firstErr;
      }
    }

    const rawText = completion.choices[0]?.message?.content;
    if (!rawText) return null;
    return parseCustomSceneResponse(rawText, prompt, targetDuration);
  } catch (err) {
    if (err instanceof OpenAI.APIError) {
      throw new Error(formatShortError(`NVIDIA [${modelId}]`, err.status ?? 500, err.message));
    }
    throw err;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateBody;
    const prompt = (body.prompt || '').trim();
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const geminiCookie = req.cookies.get('animationvideo_gemini_key')?.value || '';
    const nvidiaCookie = req.cookies.get('animationvideo_nvidia_key')?.value || '';
    const geminiKey = (body.apiKey || geminiCookie || process.env.GEMINI_API_KEY || '').trim();
    const nvidiaKey = (nvidiaCookie || process.env.NVIDIA_API_KEY || '').trim();

    const targetDuration = Math.min(60, Math.max(3, Number(body.duration) || 5));
    const aspectRatio: AspectRatio =
      body.aspectRatio === '16:9' || body.aspectRatio === '1:1' || body.aspectRatio === '9:16'
        ? body.aspectRatio
        : '9:16';
    const resolution: ResolutionPreset = body.resolution === '720p' ? '720p' : '1080p';
    const voiceoverEnabled = body.voiceoverEnabled ?? true;
    const backgroundMusicEnabled = body.backgroundMusicEnabled ?? true;
    const voice = body.voice || 'en-US-GuyNeural';
    const generationMode: GenerationMode =
      body.generationMode === 'style' || (body.skillId && body.skillId !== 'auto' && body.skillId !== 'custom')
        ? 'style'
        : 'freeform';
    const isCustomMode = generationMode === 'freeform';

    const rawModel = (body.model || '').trim();
    const useNvidia =
      body.provider === 'nvidia' ||
      (rawModel.includes('/') && Boolean(nvidiaKey)) ||
      (!geminiKey && Boolean(nvidiaKey));

    const freeformOpts = {
      duration: targetDuration,
      aspectRatio,
      resolution,
      voiceoverEnabled,
      backgroundMusicEnabled,
      voice,
    };

    if (isCustomMode) {
      if (useNvidia && nvidiaKey) {
        try {
          const aiFreeform = await callNvidiaFreeformStoryboard(
            nvidiaKey,
            prompt,
            sanitizeNvidiaModel(rawModel),
            freeformOpts
          );
          if (aiFreeform) {
            return NextResponse.json({
              skillId: 'custom',
              generationMode: 'freeform',
              spec: aiFreeform.spec,
              freeformSpec: aiFreeform.spec,
              customHtml: aiFreeform.html,
              timeline: aiFreeform.timeline,
              mode: 'nvidia',
            });
          }
        } catch (err) {
          const fbSpec = buildFallbackFreeformSpec(prompt, freeformOpts);
          return NextResponse.json({
            skillId: 'custom',
            generationMode: 'freeform',
            spec: fbSpec,
            freeformSpec: fbSpec,
            customHtml: compileFreeformHtml(fbSpec),
            timeline: fbSpec.timeline,
            mode: 'fallback',
            warning: err instanceof Error ? err.message : 'NVIDIA failed, used procedural storyboard',
          });
        }
      }

      if (geminiKey) {
        try {
          const aiFreeform = await callGeminiFreeformStoryboard(
            geminiKey,
            prompt,
            sanitizeGeminiModel(rawModel),
            freeformOpts
          );
          if (aiFreeform) {
            return NextResponse.json({
              skillId: 'custom',
              generationMode: 'freeform',
              spec: aiFreeform.spec,
              freeformSpec: aiFreeform.spec,
              customHtml: aiFreeform.html,
              timeline: aiFreeform.timeline,
              mode: 'gemini',
            });
          }
        } catch (err) {
          const fbSpec = buildFallbackFreeformSpec(prompt, freeformOpts);
          return NextResponse.json({
            skillId: 'custom',
            generationMode: 'freeform',
            spec: fbSpec,
            freeformSpec: fbSpec,
            customHtml: compileFreeformHtml(fbSpec),
            timeline: fbSpec.timeline,
            mode: 'fallback',
            warning: err instanceof Error ? err.message : 'Gemini failed, used procedural storyboard',
          });
        }
      }

      const fbSpec = buildFallbackFreeformSpec(prompt, freeformOpts);
      return NextResponse.json({
        skillId: 'custom',
        generationMode: 'freeform',
        spec: fbSpec,
        freeformSpec: fbSpec,
        customHtml: compileFreeformHtml(fbSpec),
        timeline: fbSpec.timeline,
        mode: 'fallback',
      });
    }

    const requestedSkill = getSkill(body.skillId!);
    if (!requestedSkill) {
      return NextResponse.json({ error: `Unknown skill: ${body.skillId}` }, { status: 400 });
    }

    if (geminiKey) {
      try {
        const res = await callGeminiPreset(geminiKey, prompt, requestedSkill, sanitizeGeminiModel(rawModel));
        if (res) {
          return NextResponse.json({ skillId: res.skillId, spec: res.spec, mode: 'gemini' });
        }
      } catch (err) {
        return NextResponse.json({
          skillId: requestedSkill.id,
          spec: fallbackGenerateSpec(prompt, requestedSkill),
          mode: 'fallback',
          warning: err instanceof Error ? err.message : 'Gemini failed, used offline fallback',
        });
      }
    }

    return NextResponse.json({
      skillId: requestedSkill.id,
      spec: fallbackGenerateSpec(prompt, requestedSkill),
      mode: 'fallback',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate scene' },
      { status: 500 }
    );
  }
}
