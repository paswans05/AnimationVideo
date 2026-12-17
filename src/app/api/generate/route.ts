import { NextRequest, NextResponse } from 'next/server';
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
  generateProceduralScene,
  type TimelineBeat,
} from '@/lib/customScene';

interface GenerateBody {
  prompt?: string;
  skillId?: string;
  apiKey?: string;
  model?: string;
  duration?: number;
}

function sanitizeModelId(model?: string): string {
  const m = (model || '').trim().replace(/^models\//, '');
  return /^gemini-[a-zA-Z0-9._-]+$/.test(m) ? m : 'gemini-2.5-flash';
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
  if (!res.ok) throw new Error(`Gemini API error (${res.status})`);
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

async function callGeminiCustomScene(
  apiKey: string,
  prompt: string,
  modelId: string,
  targetDuration: number
): Promise<{ spec: Record<string, unknown>; html: string; timeline: TimelineBeat[] } | null> {
  const systemInstruction = `You are an expert motion graphics engineer creating a 1080x1920 vertical HTML5 Canvas + GSAP animation for the user's prompt.
Create a UNIQUE, visually rich animated scene specifically depicting what the user asked for (characters, objects, environment, motion, lighting, and kinetic typography). Do NOT make a generic template.

Strict technical requirements for the HTML:
1. Must include <div id="root" data-composition-id="main" data-start="0" data-duration="__DURATION__" data-fps="30" data-width="1080" data-height="1920">
2. Must load <script src="vendor/gsap.min.js"></script>
3. Available local fonts in fonts/: poppins-latin-400-normal.woff2, poppins-latin-700-normal.woff2
4. Read const SPEC = __SPEC__; and const DUR = Number(document.getElementById('root').dataset.duration) || 5.0;
5. Create const tl = gsap.timeline({ paused: true });
   Drive all canvas drawing deterministically from tl: tl.to(state, { t: DUR, duration: DUR, ease: 'none', onUpdate: () => draw(state.t) }, 0);
   Also set tl.set({}, {}, DUR);
6. Register window.__timelines = window.__timelines || {}; window.__timelines['main'] = tl;
7. Do NOT auto-play on load. In browser preview (!navigator.webdriver), pause at a preview frame (tl.pause(Math.min(0.9, DUR * 0.2))) and listen for window.addEventListener('message', (e) => { if (e.data === 'play') tl.restart(); else if (e.data === 'pause') tl.pause(); });
8. Keep text inside the safe area (top >= 220px, bottom <= 1500px, left/right >= 80px).

Return ONLY valid JSON:
{
  "title": "short 2-4 word headline",
  "subtitle": "short supporting line",
  "duration": ${targetDuration},
  "accent": "#rrggbb",
  "voiceText": "natural engaging spoken narration for ${targetDuration} seconds (~${Math.round(targetDuration * 2.2)} words)",
  "timeline": [
    { "range": "0s – 1s", "scene": "exact visual action in this second", "audio": "spoken phrase in this second", "caption": "2-4 word caption" }
  ],
  "html": "<!doctype html>..."
}`;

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
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 240)}`);
  }
  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;
  const parsed = JSON.parse(rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim());
  if (!parsed?.html || typeof parsed.html !== 'string' || !parsed.html.includes('__timelines')) {
    return null;
  }

  const dur = targetDuration;
  const detectedTheme = detectTheme(prompt).theme;
  const voiceText =
    typeof parsed.voiceText === 'string' && parsed.voiceText.trim()
      ? parsed.voiceText.trim()
      : buildNarrationForPrompt(prompt, detectedTheme);
  const captions = buildCaptionsForPrompt(voiceText, dur);
  const timeline =
    Array.isArray(parsed.timeline) && parsed.timeline.length > 0
      ? parsed.timeline.map((b: TimelineBeat, idx: number) => {
          const cap = captions[Math.min(captions.length - 1, idx)]?.[2] || b.caption || '';
          return {
            range: b.range || `${idx}s – ${Math.min(dur, idx + 1)}s`,
            scene: b.scene || '',
            audio: `"${cap}"`,
            caption: cap,
          };
        })
      : buildTimeline(detectedTheme, captions, voiceText, dur);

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

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateBody;
    const prompt = (body.prompt || '').trim();
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const cookieKey = req.cookies.get('animationvideo_gemini_key')?.value || '';
    const apiKey = (body.apiKey || cookieKey || process.env.GEMINI_API_KEY || '').trim();
    const modelId = sanitizeModelId(body.model);
    const targetDuration = Math.min(60, Math.max(3, Number(body.duration) || 5));
    const isCustomMode = !body.skillId || body.skillId === 'auto' || body.skillId === 'custom';

    if (isCustomMode) {
      if (apiKey) {
        try {
          const aiScene = await callGeminiCustomScene(apiKey, prompt, modelId, targetDuration);
          if (aiScene) {
            return NextResponse.json({
              skillId: 'custom',
              spec: aiScene.spec,
              customHtml: aiScene.html,
              timeline: aiScene.timeline,
              mode: 'gemini',
            });
          }
        } catch (err) {
          const proc = generateProceduralScene(prompt, targetDuration);
          return NextResponse.json({
            skillId: 'custom',
            spec: proc.spec,
            customHtml: proc.html,
            timeline: proc.timeline,
            mode: 'fallback',
            warning: err instanceof Error ? err.message : 'Gemini failed, used procedural scene',
          });
        }
      }

      const proc = generateProceduralScene(prompt, targetDuration);
      return NextResponse.json({
        skillId: 'custom',
        spec: proc.spec,
        customHtml: proc.html,
        timeline: proc.timeline,
        mode: 'fallback',
      });
    }

    const requestedSkill = getSkill(body.skillId!);
    if (!requestedSkill) {
      return NextResponse.json({ error: `Unknown skill: ${body.skillId}` }, { status: 400 });
    }

    if (apiKey) {
      try {
        const res = await callGeminiPreset(apiKey, prompt, requestedSkill, modelId);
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
