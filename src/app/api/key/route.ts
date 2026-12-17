import { NextRequest, NextResponse } from 'next/server';

const COOKIE_NAME = 'animationvideo_gemini_key';

function maskKey(val: string): string {
  if (!val) return '';
  if (val.length <= 10) return '••••••';
  return `${val.slice(0, 6)}••••••${val.slice(-4)}`;
}

export async function GET(req: NextRequest) {
  const val = req.cookies.get(COOKIE_NAME)?.value?.trim() || '';
  return NextResponse.json({ hasKey: Boolean(val), maskedKey: maskKey(val) });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { apiKey?: string };
    const key = (body.apiKey || '').trim();
    const res = NextResponse.json({ ok: true, hasKey: Boolean(key), maskedKey: maskKey(key) });

    if (!key) {
      res.cookies.delete(COOKIE_NAME);
    } else {
      res.cookies.set(COOKIE_NAME, key, {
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
