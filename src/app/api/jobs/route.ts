import { NextResponse, connection } from 'next/server';
import fs from 'fs';
import path from 'path';
import { listJobs, loadJob } from '@/lib/jobs';
import { JOBS_DIR } from '@/lib/paths';

export async function GET() {
  await connection();
  return NextResponse.json({ jobs: listJobs(20) });
}

export async function DELETE() {
  if (fs.existsSync(JOBS_DIR)) {
    for (const entry of fs.readdirSync(JOBS_DIR, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      if (entry.name.startsWith('preview_')) {
        fs.rmSync(path.join(JOBS_DIR, entry.name), { recursive: true, force: true });
        continue;
      }
      const job = loadJob(entry.name);
      if (!job || job.status !== 'running') {
        fs.rmSync(path.join(JOBS_DIR, entry.name), { recursive: true, force: true });
      }
    }
  }
  return NextResponse.json({ ok: true, jobs: listJobs(20) });
}
