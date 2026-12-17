import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getSkill } from '@/lib/skills';
import { getJobDir, loadJob, saveJob, type RenderJob } from '@/lib/jobs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const skillId = String(body.skillId || '');
    const prompt = String(body.prompt || '');
    const spec = body.spec as Record<string, unknown>;
    const customHtml = typeof body.customHtml === 'string' ? body.customHtml : null;

    const skill = skillId === 'custom' ? null : getSkill(skillId);
    if (skillId !== 'custom' && !skill) {
      return NextResponse.json({ error: `Unknown skill: ${skillId}` }, { status: 400 });
    }
    if (!spec || typeof spec !== 'object') {
      return NextResponse.json({ error: 'Invalid spec object' }, { status: 400 });
    }

    const jobId = `job_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const jobDir = getJobDir(jobId);
    fs.mkdirSync(jobDir, { recursive: true });

    if (skillId === 'custom') {
      if (!customHtml) {
        return NextResponse.json({ error: 'customHtml is required for custom scenes' }, { status: 400 });
      }
      fs.writeFileSync(path.join(jobDir, 'template.html'), customHtml, 'utf-8');
    }

    const specPath = path.join(jobDir, 'spec.json');
    fs.writeFileSync(specPath, JSON.stringify(spec, null, 2), 'utf-8');

    const job: RenderJob = {
      id: jobId,
      skillId,
      prompt,
      status: 'running',
      createdAt: new Date().toISOString(),
      logs: `Starting ${skill ? skill.name : 'AI Custom Scene'} render...\n`,
      spec,
    };
    saveJob(job);

    const buildScript = path.join(process.cwd(), 'scripts', 'build_scene.mjs');

    const child = spawn(process.execPath, [buildScript, skillId, specPath], {
      cwd: jobDir,
      env: process.env,
    });

    const appendLog = (chunk: Buffer) => {
      const text = chunk.toString('utf-8');
      const current = loadJob(jobId);
      if (!current) return;
      current.logs = (current.logs + text).slice(-12000);
      saveJob(current);
    };

    child.stdout.on('data', appendLog);
    child.stderr.on('data', appendLog);

    child.on('close', (code) => {
      const current = loadJob(jobId);
      if (!current) return;
      current.finishedAt = new Date().toISOString();

      const mp4Exists = fs.existsSync(path.join(jobDir, 'spec.mp4'));
      const sheetExists = fs.existsSync(path.join(jobDir, 'spec.sheet.jpg'));

      if (code === 0 && mp4Exists) {
        current.status = 'done';
        current.videoUrl = `/api/media/${jobId}/spec.mp4`;
        if (sheetExists) {
          current.sheetUrl = `/api/media/${jobId}/spec.sheet.jpg`;
        }
      } else {
        current.status = 'error';
        current.error = `Render process exited with code ${code}`;
      }
      saveJob(current);
    });

    child.on('error', (err) => {
      const current = loadJob(jobId);
      if (!current) return;
      current.status = 'error';
      current.error = err.message;
      current.finishedAt = new Date().toISOString();
      saveJob(current);
    });

    return NextResponse.json({ job });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to start render' },
      { status: 500 }
    );
  }
}
