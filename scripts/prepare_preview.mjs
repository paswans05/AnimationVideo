import path from 'path';
import fs from 'fs';
import { SKILL_META, SKILLS_DIR, checkSetup, computeDuration, loadSpec, prepare } from './anim.mjs';
import { generateTrackWithVoiceover } from './voiceover.mjs';

const args = process.argv.slice(2);
if (args.length !== 3) {
  console.error('usage: node prepare_preview.mjs <skill_id> <spec.json> <out_work_dir>');
  process.exit(1);
}

const [skillId, specArg, outArg] = args;
const specPath = path.resolve(specArg);
const outDir = path.resolve(outArg);

const spec = loadSpec(skillId, specPath);
const three = skillId === 'custom' ? false : Boolean(SKILL_META[skillId]?.three);
const dur = computeDuration(skillId, spec);

let templatePath;
if (skillId === 'custom' || spec.template) {
  templatePath = path.resolve(path.dirname(specPath), String(spec.template || 'template.html'));
} else {
  templatePath = path.join(SKILLS_DIR, skillId, 'template.html');
}

if (!fs.existsSync(templatePath)) {
  console.error(`template not found: ${templatePath}`);
  process.exit(1);
}

checkSetup(three);
const audioPreset = String(spec.audio || 'auto');
const stageAudioPath = path.join(path.dirname(outDir), '_audio.wav');
const finalAudioPath = path.join(outDir, 'audio.wav');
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
prepare(templatePath, spec, dur, outDir, three);
if (hasAudio) {
  fs.renameSync(stageAudioPath, finalAudioPath);
}
console.log(JSON.stringify({ ok: true, duration: dur, three, hasAudio }));
