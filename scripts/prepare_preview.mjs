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
prepare(templatePath, spec, dur, outDir, three);
const audioPreset = String(spec.audio || 'auto');
const hasAudio = generateTrackWithVoiceover(path.join(outDir, 'audio.wav'), {
  duration: dur,
  preset: audioPreset,
  skillId,
  theme: String(spec.theme || 'abstract'),
  voice: String(spec.voice || 'none'),
  voiceText: String(spec.voiceText || ''),
});
console.log(JSON.stringify({ ok: true, duration: dur, three, hasAudio }));
