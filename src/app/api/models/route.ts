import { NextRequest, NextResponse } from 'next/server';

export interface ModelOption {
  id: string;
  provider: 'gemini' | 'nvidia';
  displayName: string;
  badge: string;
}

const GEMINI_PREFERRED = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-flash',
];

const NVIDIA_CURATED: ModelOption[] = [
  { id: 'qwen/qwen4-35b-a3b', provider: 'nvidia', displayName: 'Qwen 4 35B', badge: 'NVIDIA Free' },
  { id: 'nvidia/nemotron-3.5-lightning-30b-a3b', provider: 'nvidia', displayName: 'Nemotron 3.5 Lightning', badge: 'NVIDIA Free' },
  { id: 'google/gemma-3-12b-it', provider: 'nvidia', displayName: 'Gemma 3 12B', badge: 'NVIDIA Free' },
  { id: 'minimaxai/minimax-m3.1-flash', provider: 'nvidia', displayName: 'MiniMax M3.1 Flash', badge: 'NVIDIA Free' },
  { id: 'z-ai/glm-5.3-flash', provider: 'nvidia', displayName: 'GLM 5.3 Flash', badge: 'NVIDIA Free' },
];

export async function GET(req: NextRequest) {
  const geminiKey = (
    req.cookies.get('animationvideo_gemini_key')?.value ||
    process.env.GEMINI_API_KEY ||
    ''
  ).trim();
  const nvidiaKey = (
    req.cookies.get('animationvideo_nvidia_key')?.value ||
    process.env.NVIDIA_API_KEY ||
    ''
  ).trim();

  const models: ModelOption[] = [];

  if (geminiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(geminiKey)}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const data = await res.json();
        const raw = Array.isArray(data?.models) ? data.models : [];
        const gemList: ModelOption[] = raw
          .filter((m: { name?: string; supportedGenerationMethods?: string[] }) => {
            const id = (m.name || '').replace(/^models\//, '');
            const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
            return (
              methods.includes('generateContent') &&
              id.startsWith('gemini-') &&
              /flash|lite/i.test(id) &&
              !/embedding|imagen|veo|tts|aqa|robotics/i.test(id)
            );
          })
          .map((m: { name?: string; displayName?: string }) => {
            const id = (m.name || '').replace(/^models\//, '');
            return {
              id,
              provider: 'gemini' as const,
              displayName: m.displayName || id,
              badge: 'Gemini Free',
            };
          });

        gemList.sort((a, b) => {
          const ia = GEMINI_PREFERRED.indexOf(a.id);
          const ib = GEMINI_PREFERRED.indexOf(b.id);
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
          return a.id.localeCompare(b.id);
        });
        models.push(...gemList);
      }
    } catch {
      // ignore Gemini model list failure
    }
  }

  if (nvidiaKey) {
    try {
      const res = await fetch('https://integrate.api.nvidia.com/v1/models', {
        headers: { Authorization: `Bearer ${nvidiaKey}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        const raw = Array.isArray(data?.data) ? data.data : [];
        const preferredIds = new Set(NVIDIA_CURATED.map((m) => m.id));
        const liveSet = new Set(raw.map((m: { id?: string }) => m.id).filter(Boolean) as string[]);
        const liveMatched = NVIDIA_CURATED.filter((c) => liveSet.has(c.id));

        const extraLive = raw
          .filter(
            (m: { id?: string }) =>
              m.id &&
              !preferredIds.has(m.id) &&
              /(flash|it|instruct|coder|pro|ultra|qwen|llama|gemma|deepseek|kimi|glm|nemotron)/i.test(m.id) &&
              !/embed|guard|safety|rerank|ocr|parse|retriever|translate|whisper|parakeet|riva|deplot|kosmos|neva|vila|paligemma|vision|detector|pii|calibration|decider/i.test(
                m.id
              )
          )
          .slice(0, 8)
          .map((m: { id: string }) => ({
            id: m.id,
            provider: 'nvidia' as const,
            displayName: m.id.split('/').pop() || m.id,
            badge: 'NVIDIA Free',
          }));

        models.push(...(liveMatched.length > 0 ? liveMatched : NVIDIA_CURATED), ...extraLive);
      } else {
        models.push(...NVIDIA_CURATED);
      }
    } catch {
      models.push(...NVIDIA_CURATED);
    }
  }

  return NextResponse.json({
    models,
    recommendedModel: models[0]?.id || null,
  });
}
