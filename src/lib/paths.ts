import os from 'os';
import path from 'path';

export const REPO_ROOT = process.cwd();
export const SKILLS_DIR = path.join(REPO_ROOT, 'skills');
export const KIT_DIR = path.join(REPO_ROOT, 'kit');
export const JOBS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'animationvideo-jobs')
  : path.join(REPO_ROOT, '.jobs');
