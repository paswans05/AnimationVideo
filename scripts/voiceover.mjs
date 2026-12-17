import fs from 'fs';
import path from 'path';
import { execFileSync, spawnSync } from 'child_process';
import { generateAudioWav } from './audio.mjs';

const ALLOWED_VOICES = new Set([
  'en-US-GuyNeural',
  'en-US-JennyNeural',
  'en-IN-PrabhatNeural',
  'en-IN-NeerjaNeural',
]);

export function generateTrackWithVoiceover(
  outWavPath,
  { duration = 5.0, preset = 'auto', skillId = 'custom', theme = 'abstract', voice = 'none', voiceText = '' } = {}
) {
  const workDir = path.dirname(outWavPath);
  const bgPath = path.join(workDir, '_bg.wav');
  const hasBg = generateAudioWav(bgPath, { duration, preset, skillId, theme });

  const cleanText = String(voiceText || '').trim();
  const validVoice = ALLOWED_VOICES.has(voice) ? voice : null;

  if (validVoice && cleanText) {
    const voMp3 = path.join(workDir, '_vo.mp3');
    const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
    try {
      const ttsRes = spawnSync(
        pythonCmd,
        ['-m', 'edge_tts', '--voice', validVoice, '--rate=+4%', '--text', cleanText, '--write-media', voMp3],
        { encoding: 'utf-8', timeout: 15000 }
      );

      if (ttsRes.status === 0 && fs.existsSync(voMp3) && fs.statSync(voMp3).size > 500) {
        if (hasBg && fs.existsSync(bgPath)) {
          execFileSync('ffmpeg', [
            '-v',
            'error',
            '-y',
            '-i',
            bgPath,
            '-i',
            voMp3,
            '-filter_complex',
            '[0:a]volume=0.14[bg];[1:a]adelay=200|200,highpass=f=85,acompressor=threshold=-16dB:ratio=3:attack=10:release=120,volume=1.55[vo];[bg][vo]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[aout]',
            '-map',
            '[aout]',
            '-ar',
            '44100',
            '-ac',
            '2',
            outWavPath,
          ]);
        } else {
          execFileSync('ffmpeg', [
            '-v',
            'error',
            '-y',
            '-i',
            voMp3,
            '-af',
            'adelay=200|200,highpass=f=85,acompressor=threshold=-16dB:ratio=3:attack=10:release=120,volume=1.4',
            '-t',
            String(duration),
            '-ar',
            '44100',
            '-ac',
            '2',
            outWavPath,
          ]);
        }
        return true;
      }
    } catch {
      // Fallback gracefully to background music if edge-tts or ffmpeg is unavailable (e.g. Vercel)
    }
  }

  if (hasBg && fs.existsSync(bgPath)) {
    fs.renameSync(bgPath, outWavPath);
    return true;
  }
  return false;
}
