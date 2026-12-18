import path from 'path';
import fs from 'fs';
import {
  SKILL_META,
  SKILLS_DIR,
  checkSetup,
  computeDuration,
  createSheet,
  loadSpec,
  muxAudio,
  prepare,
  renderVideo,
} from './anim.mjs';
import { generateTrackWithVoiceover } from './voiceover.mjs';

const args = process.argv.slice(2);
if (args.length < 2) {
  console.error('usage: node build_scene.mjs <skill_id> <spec.json>');
  process.exit(1);
}

const [skillId, specArg] = args;
const specPath = path.resolve(specArg);
const specDir = path.dirname(specPath);

const spec = loadSpec(skillId, specPath);
const three = skillId === 'custom' ? false : Boolean(SKILL_META[skillId]?.three);
const dur = computeDuration(skillId, spec);

let templatePath;
if (skillId === 'custom' || spec.template) {
  templatePath = path.resolve(specDir, String(spec.template || 'template.html'));
} else {
  templatePath = path.join(SKILLS_DIR, skillId, 'template.html');
}

if (!fs.existsSync(templatePath)) {
  console.error(`template not found: ${templatePath}`);
  process.exit(1);
}

const outMp4 = spec.out
  ? path.isAbsolute(String(spec.out))
    ? String(spec.out)
    : path.join(specDir, String(spec.out))
  : specPath.replace(/\.json$/i, '.mp4');

const workDir = path.join(specDir, '.work', path.basename(outMp4, path.extname(outMp4)));

checkSetup(three);

const audioPreset = String(spec.audio || 'auto');
const stageAudioPath = path.join(specDir, '_audio.wav');
const audioPath = path.join(workDir, 'audio.wav');
const audioRes = generateTrackWithVoiceover(stageAudioPath, {
  duration: dur,
  preset: audioPreset,
  skillId,
  theme: String(spec.theme || 'abstract'),
  voice: String(spec.voice || 'none'),
  voiceText: String(spec.voiceText || ''),
});
const hasAudio = Boolean(audioRes?.hasAudio) && fs.existsSync(stageAudioPath);
if (Array.isArray(audioRes?.captions) && audioRes.captions.length > 0) {
  spec.captions = audioRes.captions;
  spec.ttsSynced = true;
}

prepare(templatePath, spec, dur, workDir, three);
if (hasAudio) {
  fs.renameSync(stageAudioPath, audioPath);
}

if (hasAudio) {
  const rawMp4 = path.join(workDir, 'raw_silent.mp4');
  renderVideo(workDir, rawMp4);
  console.log('muxing audio track ...');
  muxAudio(rawMp4, audioPath, outMp4);
} else {
  renderVideo(workDir, outMp4);
}

const outSheet = outMp4.replace(/\.mp4$/i, '.sheet.jpg');
createSheet(outMp4, outSheet);

console.log(`done: ${outMp4}`);
console.log(`sheet: ${outSheet}`);
