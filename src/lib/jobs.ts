import fs from 'fs';
import path from 'path';
import { JOBS_DIR } from './paths';

export type JobStatus = 'queued' | 'running' | 'done' | 'error';

export interface RenderJob {
  id: string;
  skillId: string;
  prompt: string;
  status: JobStatus;
  createdAt: string;
  finishedAt?: string;
  logs: string;
  error?: string;
  videoUrl?: string;
  sheetUrl?: string;
  spec: Record<string, unknown>;
}

export function ensureJobsDir() {
  fs.mkdirSync(JOBS_DIR, { recursive: true });
}

export function getJobDir(jobId: string): string {
  const safeId = jobId.replace(/[^a-zA-Z0-9_-]/g, '');
  return path.join(JOBS_DIR, safeId);
}

export function saveJob(job: RenderJob) {
  ensureJobsDir();
  const dir = getJobDir(job.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'job.json'), JSON.stringify(job, null, 2), 'utf-8');
}

export function loadJob(jobId: string): RenderJob | null {
  const file = path.join(getJobDir(jobId), 'job.json');
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf-8')) as RenderJob;
  } catch {
    return null;
  }
}

export function listJobs(limit = 20): RenderJob[] {
  ensureJobsDir();
  const entries = fs.readdirSync(JOBS_DIR, { withFileTypes: true });
  const jobs: RenderJob[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('preview_')) continue;
    const job = loadJob(entry.name);
    if (job) jobs.push(job);
  }
  jobs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return jobs.slice(0, limit);
}
