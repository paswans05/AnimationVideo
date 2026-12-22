import { NextRequest, NextResponse } from 'next/server';

const GEMINI_COOKIE = 'animationvideo_gemini_key';
const NVIDIA_COOKIE = 'animationvideo_nvidia_key';
const AGNES_COOKIE = 'animationvideo_agnes_key';
const AGNES_DOMAIN_COOKIE = 'animationvideo_agnes_domain';

function maskKey(val: string): string {
  if (!val) return '';
  if (val.length <= 10) return '••••••';
  return `${val.slice(0, 6)}••••••${val.slice(-4)}`;
}

export async function GET(req: NextRequest) {
  const geminiVal = req.cookies.get(GEMINI_COOKIE)?.value?.trim() || '';
  const nvidiaVal = req.cookies.get(NVIDIA_COOKIE)?.value?.trim() || '';
  const agnesVal = req.cookies.get(AGNES_COOKIE)?.value?.trim() || '';
  const agnesDomain = req.cookies.get(AGNES_DOMAIN_COOKIE)?.value?.trim() || 'com';
  return NextResponse.json({
    hasKey: Boolean(geminiVal),
    maskedKey: maskKey(geminiVal),
    hasGeminiKey: Boolean(geminiVal),
    maskedGeminiKey: maskKey(geminiVal),
    hasNvidiaKey: Boolean(nvidiaVal),
    maskedNvidiaKey: maskKey(nvidiaVal),
    hasAgnesKey: Boolean(agnesVal),
    maskedAgnesKey: maskKey(agnesVal),
    agnesDomain,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      provider?: 'gemini' | 'nvidia' | 'agnes';
      apiKey?: string;
      domain?: 'com' | 'cn' | 'cn_bak';
    };
    const provider =
      body.provider === 'nvidia' ? 'nvidia' : body.provider === 'agnes' ? 'agnes' : 'gemini';
    const cookieName =
      provider === 'nvidia' ? NVIDIA_COOKIE : provider === 'agnes' ? AGNES_COOKIE : GEMINI_COOKIE;
    const key = (body.apiKey || '').trim();

    const res = NextResponse.json({
      ok: true,
      provider,
      hasKey: Boolean(key),
      maskedKey: maskKey(key),
      domain: body.domain || 'com',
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
    if (provider === 'agnes' && body.domain) {
      res.cookies.set(AGNES_DOMAIN_COOKIE, body.domain, {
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
