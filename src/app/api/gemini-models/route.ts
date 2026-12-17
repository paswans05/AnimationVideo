import { NextRequest, NextResponse } from 'next/server';

export interface GeminiModelOption {
  id: string;
  displayName: string;
  isFlash: boolean;
}

const PREFERRED_ORDER = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-flash',
  'gemini-2.5-pro',
];

export async function GET(req: NextRequest) {
  const cookieKey = req.cookies.get('animationvideo_gemini_key')?.value || '';
  const apiKey = (cookieKey || process.env.GEMINI_API_KEY || '').trim();

  if (!apiKey) {
    return NextResponse.json({ models: [], recommendedModel: null });
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { cache: 'no-store' }
    );
    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { models: [], recommendedModel: null, error: `Failed to fetch models (${res.status}): ${errText.slice(0, 160)}` },
        { status: res.status }
      );
    }

    const data = await res.json();
    const rawModels = Array.isArray(data?.models) ? data.models : [];

    const filtered: GeminiModelOption[] = rawModels
      .filter((m: { name?: string; supportedGenerationMethods?: string[] }) => {
        const id = (m.name || '').replace(/^models\//, '');
        const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
        return (
          methods.includes('generateContent') &&
          id.startsWith('gemini-') &&
          !/embedding|imagen|veo|tts|aqa|robotics/i.test(id)
        );
      })
      .map((m: { name?: string; displayName?: string }) => {
        const id = (m.name || '').replace(/^models\//, '');
        return {
          id,
          displayName: m.displayName || id,
          isFlash: /flash|lite/i.test(id),
        };
      });

    filtered.sort((a, b) => {
      const ia = PREFERRED_ORDER.indexOf(a.id);
      const ib = PREFERRED_ORDER.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      if (a.isFlash !== b.isFlash) return a.isFlash ? -1 : 1;
      return a.id.localeCompare(b.id);
    });

    const recommendedModel = filtered[0]?.id || null;
    return NextResponse.json({ models: filtered, recommendedModel });
  } catch (err) {
    return NextResponse.json(
      { models: [], recommendedModel: null, error: err instanceof Error ? err.message : 'Model lookup failed' },
      { status: 500 }
    );
  }
}
