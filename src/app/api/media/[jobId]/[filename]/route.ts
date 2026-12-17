import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getJobDir } from '@/lib/jobs';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ jobId: string; filename: string }> }
) {
  const { jobId, filename } = await context.params;
  if (!['spec.mp4', 'spec.sheet.jpg'].includes(filename)) {
    return NextResponse.json({ error: 'Invalid file' }, { status: 400 });
  }

  const filePath = path.join(getJobDir(jobId), filename);
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const stat = fs.statSync(filePath);
  const contentType = filename.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg';

  const range = req.headers.get('range');
  if (range && filename.endsWith('.mp4')) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = Math.max(0, parseInt(parts[0], 10) || 0);
    const end = Math.min(stat.size - 1, parts[1] ? parseInt(parts[1], 10) : stat.size - 1);
    const chunkSize = Math.max(0, end - start + 1);
    const stream = fs.createReadStream(filePath, { start, end });
    let closed = false;
    const webStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => {
          if (closed) return;
          try {
            controller.enqueue(chunk);
          } catch {
            closed = true;
            stream.destroy();
          }
        });
        stream.on('end', () => {
          if (closed) return;
          closed = true;
          try {
            controller.close();
          } catch {
            // already closed
          }
        });
        stream.on('error', (err) => {
          if (closed) return;
          closed = true;
          try {
            controller.error(err);
          } catch {
            // already closed
          }
        });
      },
      cancel() {
        closed = true;
        stream.destroy();
      },
    });
    return new NextResponse(webStream, {
      status: 206,
      headers: {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(chunkSize),
        'Content-Type': contentType,
      },
    });
  }

  const data = fs.readFileSync(filePath);
  return new NextResponse(data, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(stat.size),
      'Accept-Ranges': 'bytes',
    },
  });
}
