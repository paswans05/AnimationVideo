import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getJobDir, loadJob, saveJob, type RenderJob } from '@/lib/jobs';

export type ClipTaskType = 'simple' | 'creative' | 'manuscript' | 'poetry' | 'anchor';

interface ClipShot {
  id: string;
  title: string;
  visualPrompt: string;
  narration: string;
  duration: number;
  bgColor1: string;
  bgColor2: string;
  accentColor: string;
}

interface ClipsBody {
  taskType?: ClipTaskType;
  prompt?: string;
  aspectRatio?: '16:9' | '9:16' | '1:1';
  shotDuration?: number;
  shotCount?: number;
  model?: string;
  voice?: string;
  voiceoverEnabled?: boolean;
  backgroundMusicEnabled?: boolean;
  captionsEnabled?: boolean;
  referenceImage?: string;
}

function buildShots(
  taskType: ClipTaskType,
  prompt: string,
  shotCount: number,
  shotDuration: number
): { shots: ClipShot[]; voiceText: string; title: string } {
  const clean = prompt.trim();
  const palettes = [
    ['#09090b', '#1e1b4b', '#fbbf24'],
    ['#031926', '#0b4f6c', '#38bdf8'],
    ['#0f172a', '#3b0764', '#f472b6'],
    ['#06120e', '#0d281f', '#34d399'],
  ];

  if (taskType === 'simple') {
    const pal = palettes[0];
    return {
      title: clean.split(/[,.!?]/)[0].slice(0, 38) || 'Single Clip',
      voiceText: clean,
      shots: [
        {
          id: 'shot_1',
          title: 'Single-Shot Clip',
          visualPrompt: clean,
          narration: clean,
          duration: shotDuration,
          bgColor1: pal[0],
          bgColor2: pal[1],
          accentColor: pal[2],
        },
      ],
    };
  }

  const lines = clean
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const count = taskType === 'anchor' ? Math.min(3, Math.max(1, shotCount)) : Math.min(6, Math.max(2, shotCount));
  const shots: ClipShot[] = [];

  for (let i = 0; i < count; i++) {
    const pal = palettes[i % palettes.length];
    const seg =
      lines[i] ||
      (i === 0
        ? `Opening establishing scene: ${clean}`
        : i === count - 1
          ? `Dramatic finale: ${clean}`
          : `Continuing story beat ${i + 1}: ${clean}`);
    const prefix =
      taskType === 'poetry'
        ? 'Cinematic poetic atmosphere, '
        : taskType === 'anchor'
          ? 'Studio news presenter speaking clearly, '
          : taskType === 'manuscript'
            ? 'Illustrative storytelling visual for: '
            : 'Cinematic multi-shot film frame: ';
    shots.push({
      id: `shot_${i + 1}`,
      title:
        taskType === 'poetry'
          ? `Verse ${i + 1}`
          : taskType === 'anchor'
            ? `Segment ${i + 1}`
            : `Shot ${i + 1}`,
      visualPrompt: `${prefix}${seg}`,
      narration: seg,
      duration: shotDuration,
      bgColor1: pal[0],
      bgColor2: pal[1],
      accentColor: pal[2],
    });
  }

  const voiceText =
    lines.length >= 2
      ? lines.slice(0, count).join(' ')
      : shots.map((s) => s.narration).join(' ');

  return {
    title: clean.split(/[,.!?\n]/)[0].slice(0, 38) || 'Agnes Story',
    voiceText,
    shots,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ClipsBody;
    const prompt = (body.prompt || '').trim();
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt or script is required' }, { status: 400 });
    }

    const taskType: ClipTaskType = body.taskType || 'simple';
    const aspectRatio = body.aspectRatio || '16:9';
    const shotDuration = Math.min(12, Math.max(4, Number(body.shotDuration) || 5));
    const shotCount = Math.min(6, Math.max(1, Number(body.shotCount) || (taskType === 'simple' ? 1 : 3)));

    const agnesKey = (
      req.cookies.get('animationvideo_agnes_key')?.value ||
      process.env.AGNES_API_KEY ||
      process.env.AGNES_KEY ||
      ''
    ).trim();
    const agnesDomain = req.cookies.get('animationvideo_agnes_domain')?.value || 'com';

    const { shots, voiceText, title } = buildShots(taskType, prompt, shotCount, shotDuration);
    const totalDuration = shots.reduce((acc, s) => acc + s.duration, 0);

    const jobId = `job_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const jobDir = getJobDir(jobId);
    fs.mkdirSync(jobDir, { recursive: true });

    const spec: Record<string, unknown> = {
      title,
      taskType,
      aspectRatio,
      duration: totalDuration,
      shotDuration,
      model: body.model || 'agnes-video-2.5-flash',
      agnesDomain,
      engine: agnesKey ? 'agnes' : 'procedural',
      voice: body.voice || 'en-US-GuyNeural',
      voiceoverEnabled: body.voiceoverEnabled ?? true,
      backgroundMusicEnabled: body.backgroundMusicEnabled ?? true,
      captionsEnabled: body.captionsEnabled ?? true,
      voiceText,
      referenceImage: body.referenceImage || undefined,
      shots,
    };

    const specPath = path.join(jobDir, 'spec.json');
    fs.writeFileSync(specPath, JSON.stringify(spec, null, 2), 'utf-8');

    const job: RenderJob = {
      id: jobId,
      skillId: `clips-${taskType}`,
      prompt,
      status: 'running',
      createdAt: new Date().toISOString(),
      logs: `Starting ${agnesKey ? 'Agnes AI (agnes-video-2.5-flash)' : 'Local Procedural'} ${taskType} render (${shots.length} shot${shots.length > 1 ? 's' : ''}, ${aspectRatio})...\n`,
      spec,
    };
    saveJob(job);

    const scriptPath = path.join(process.cwd(), 'scripts', 'render_clips.mjs');
    const child = spawn(process.execPath, [scriptPath, specPath], {
      cwd: jobDir,
      env: { ...process.env, AGNES_API_KEY_RUNTIME: agnesKey },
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
        if (sheetExists) current.sheetUrl = `/api/media/${jobId}/spec.sheet.jpg`;
      } else {
        current.status = 'error';
        current.error = `Clips render exited with code ${code}`;
      }
      saveJob(current);
    });

    return NextResponse.json({ job, shots, engine: agnesKey ? 'agnes' : 'procedural' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to start clips render' },
      { status: 500 }
    );
  }
}
