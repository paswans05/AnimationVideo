import fs from 'fs';

const SAMPLE_RATE = 44100;

function pickPresetForSkill(skillId, theme) {
  if (['ps2', 'roblox', 'low-poly', 'minecraft', 'sims'].includes(skillId)) return 'retro';
  if (['cyberpunk', 'tech', 'finance'].includes(theme) || ['graph', 'breakdown', 'map-route'].includes(skillId)) {
    return 'electronic';
  }
  if (['space', 'nature', 'ocean'].includes(theme) || ['anthropic', 'kurzgesagt', 'vox'].includes(skillId)) {
    return 'cinematic';
  }
  return 'ambient';
}

const SCALES = {
  ambient: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0],       // A minor pentatonic
  cinematic: [196.0, 233.08, 261.63, 293.66, 349.23, 392.0],    // G minor
  electronic: [174.61, 207.65, 233.08, 261.63, 311.13, 349.23], // F minor
  retro: [261.63, 329.63, 392.0, 493.88, 523.25, 659.25],       // C maj7
};

function softClip(x) {
  return Math.tanh(x);
}

export function generateAudioWav(outPath, { duration = 4.5, preset = 'auto', skillId = 'custom', theme = 'abstract' } = {}) {
  const resolved = preset === 'auto' ? pickPresetForSkill(skillId, theme) : preset;
  if (resolved === 'none') return false;

  const scale = SCALES[resolved] || SCALES.ambient;
  const totalSamples = Math.max(1, Math.floor(duration * SAMPLE_RATE));
  const dataSize = totalSamples * 4; // 16-bit stereo = 4 bytes/sample
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF WAV header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM
  buffer.writeUInt16LE(1, 20);  // Linear PCM
  buffer.writeUInt16LE(2, 22);  // Stereo
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  const root = scale[0] * 0.5;
  const fifth = scale[4] * 0.5;
  const arpStep = resolved === 'retro' ? 0.16 : resolved === 'electronic' ? 0.2 : 0.45;
  const fadeIn = 0.25;
  const fadeOut = 0.65;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const envIn = Math.min(1, t / fadeIn);
    const envOut = Math.min(1, Math.max(0, (duration - t) / fadeOut));
    const masterEnv = envIn * envOut;

    // Warm bass + fifth pad
    const bass = Math.sin(2 * Math.PI * root * t) * 0.32 + Math.sin(2 * Math.PI * fifth * t) * 0.16;

    // Chord shimmer
    const pad1 = Math.sin(2 * Math.PI * scale[1] * t) * 0.14;
    const pad2 = Math.sin(2 * Math.PI * scale[3] * t) * 0.12;

    // Arpeggio / rhythmic pluck
    const stepIdx = Math.floor(t / arpStep);
    const stepPos = (t % arpStep) / arpStep;
    const noteFreq = scale[stepIdx % scale.length] * (resolved === 'retro' ? 1 : 2);
    const pluckEnv = Math.exp(-stepPos * (resolved === 'ambient' ? 3.0 : 6.0));

    let lead = 0;
    if (resolved === 'retro') {
      // Softened square wave for retro feel
      lead = Math.sign(Math.sin(2 * Math.PI * noteFreq * t)) * 0.12 * pluckEnv;
    } else {
      lead = Math.sin(2 * Math.PI * noteFreq * t) * 0.22 * pluckEnv;
    }

    // Subtle rhythmic pulse for electronic/cinematic
    const beatPos = (t * 2) % 1;
    const pulse =
      resolved === 'electronic' || resolved === 'cinematic'
        ? Math.sin(2 * Math.PI * (root * 0.5) * t) * Math.exp(-beatPos * 9.0) * 0.28
        : 0;

    // Slight stereo width via phase offset
    const stereoMod = Math.sin(2 * Math.PI * 0.35 * t) * 0.08;
    const left = softClip((bass + pad1 + pad2 + lead + pulse) * (1 - stereoMod)) * masterEnv * 0.65;
    const right = softClip((bass + pad1 * 0.95 + pad2 * 1.05 + lead + pulse) * (1 + stereoMod)) * masterEnv * 0.65;

    const lInt = Math.max(-32767, Math.min(32767, Math.round(left * 32767)));
    const rInt = Math.max(-32767, Math.min(32767, Math.round(right * 32767)));

    const offset = 44 + i * 4;
    buffer.writeInt16LE(lInt, offset);
    buffer.writeInt16LE(rInt, offset + 2);
  }

  fs.writeFileSync(outPath, buffer);
  return true;
}
