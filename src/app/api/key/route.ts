import { NextRequest, NextResponse } from 'next/server';

const GEMINI_COOKIE = 'animationvideo_gemini_key';
const NVIDIA_COOKIE = 'animationvideo_nvidia_key';

function maskKey(val: string): string {
  if (!val) return '';
  if (val.length <= 10) return '••••••';
  return `${val.slice(0, 6)}••••••${val.slice(-4)}`;
}

export async function GET(req: NextRequest) {
  const geminiVal = req.cookies.get(GEMINI_COOKIE)?.value?.trim() || '';
  const nvidiaVal = req.cookies.get(NVIDIA_COOKIE)?.value?.trim() || '';
  return NextResponse.json({
    hasKey: Boolean(geminiVal),
    maskedKey: maskKey(geminiVal),
    hasGeminiKey: Boolean(geminiVal),
    maskedGeminiKey: maskKey(geminiVal),
    hasNvidiaKey: Boolean(nvidiaVal),
    maskedNvidiaKey: maskKey(nvidiaVal),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { provider?: 'gemini' | 'nvidia'; apiKey?: string };
    const provider = body.provider === 'nvidia' ? 'nvidia' : 'gemini';
    const cookieName = provider === 'nvidia' ? NVIDIA_COOKIE : GEMINI_COOKIE;
    const key = (body.apiKey || '').trim();

    const res = NextResponse.json({
      ok: true,
      provider,
      hasKey: Boolean(key),
      maskedKey: maskKey(key),
    });

    if (!key) {
      res.cookies.delete(cookieName);
    } else {
      res.cookies.set(cookieName, key, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
