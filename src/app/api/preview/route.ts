import { NextRequest, NextResponse } from 'next/server';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { JOBS_DIR } from '@/lib/paths';
import { getSkill } from '@/lib/skills';

const execFileAsync = promisify(execFile);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const skillId = String(body.skillId || '');
    const spec = body.spec as Record<string, unknown>;
    const customHtml = typeof body.customHtml === 'string' ? body.customHtml : null;

    if (skillId !== 'custom') {
      const skill = getSkill(skillId);
      if (!skill) {
        return NextResponse.json({ error: `Unknown skill: ${skillId}` }, { status: 400 });
      }
    }
    if (!spec || typeof spec !== 'object') {
      return NextResponse.json({ error: 'Invalid spec object' }, { status: 400 });
    }

    const previewId = `preview_${crypto.randomBytes(6).toString('hex')}`;
    const previewRoot = path.join(JOBS_DIR, previewId);
    const workDir = path.join(previewRoot, 'work');
    fs.mkdirSync(previewRoot, { recursive: true });

    if (skillId === 'custom') {
      if (!customHtml) {
        return NextResponse.json({ error: 'customHtml is required for custom scenes' }, { status: 400 });
      }
      fs.writeFileSync(path.join(previewRoot, 'template.html'), customHtml, 'utf-8');
    }

    const specPath = path.join(previewRoot, 'spec.json');
    fs.writeFileSync(specPath, JSON.stringify(spec, null, 2), 'utf-8');

    const scriptPath = path.join(process.cwd(), 'scripts', 'prepare_preview.mjs');

    try {
      const { stdout } = await execFileAsync(process.execPath, [scriptPath, skillId, specPath, workDir], {
        timeout: 15000,
      });
      let meta: Record<string, unknown> = {};
      try {
        const lines = stdout.trim().split('\n');
        meta = JSON.parse(lines[lines.length - 1]);
      } catch {
        // ignore non-json note lines
      }
      let previewHtml = fs.readFileSync(path.join(workDir, 'index.html'), 'utf-8');
      const gsapPath = path.join(workDir, 'vendor', 'gsap.min.js');
      if (fs.existsSync(gsapPath)) {
        const gsapCode = fs.readFileSync(gsapPath, 'utf-8').replace(/<\/script>/gi, '<\\/script>');
        previewHtml = previewHtml.replace(
          /<script\s+src=["']vendor\/gsap\.min\.js["']\s*><\/script>/i,
          `<script>${gsapCode}</script>`
        );
      }

      let audioDataUrl: string | null = null;
      const audioPath = path.join(workDir, 'audio.wav');
      if (meta.hasAudio && fs.existsSync(audioPath)) {
        const wavBuf = fs.readFileSync(audioPath);
        audioDataUrl = `data:audio/wav;base64,${wavBuf.toString('base64')}`;
      }

      fs.rmSync(previewRoot, { recursive: true, force: true });

      return NextResponse.json({
        previewId,
        previewHtml,
        audioUrl: audioDataUrl,
        ...meta,
      });
    } catch (err: unknown) {
      const e = err as { stderr?: string; stdout?: string; message?: string };
      return NextResponse.json(
        { error: (e.stderr || e.stdout || e.message || 'Preview preparation failed').trim() },
        { status: 400 }
      );
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Preview request failed' },
      { status: 500 }
    );
  }
}
