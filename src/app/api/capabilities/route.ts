import { NextResponse, connection } from 'next/server';

export async function GET() {
  await connection();
  const isVercel = Boolean(process.env.VERCEL);
  return NextResponse.json({
    serverRender: !isVercel,
    isVercel,
  });
}
