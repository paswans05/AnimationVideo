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
  { id: 'meta/llama-3.3-70b-instruct', provider: 'nvidia', displayName: 'Llama 3.3 70B', badge: 'NVIDIA Free' },
  { id: 'meta/llama-3.1-8b-instruct', provider: 'nvidia', displayName: 'Llama 3.1 8B', badge: 'NVIDIA Free' },
  { id: 'qwen/qwen2.5-coder-32b-instruct', provider: 'nvidia', displayName: 'Qwen 2.5 Coder 32B', badge: 'NVIDIA Free' },
  { id: 'deepseek-ai/deepseek-r1', provider: 'nvidia', displayName: 'DeepSeek R1', badge: 'NVIDIA Free' },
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
        const liveMatched = raw
          .filter((m: { id?: string }) => m.id && preferredIds.has(m.id))
          .map((m: { id: string }) => NVIDIA_CURATED.find((c) => c.id === m.id)!);

        models.push(...(liveMatched.length > 0 ? liveMatched : NVIDIA_CURATED));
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
