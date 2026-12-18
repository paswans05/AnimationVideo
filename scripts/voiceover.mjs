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

function parseVttTime(ts) {
  const parts = String(ts || '').trim().replace(',', '.').split(':');
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  return 0;
}

function parseVttCaptions(vttPath, delaySec = 0.2) {
  if (!fs.existsSync(vttPath)) return [];
  const raw = fs.readFileSync(vttPath, 'utf-8').replace(/\r\n/g, '\n');
  const blocks = raw.split(/\n\n+/);
  const wordCues = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx === -1) continue;
    const [startStr, endStr] = lines[timeIdx].split('-->').map((s) => s.trim().split(/\s+/)[0]);
    const text = lines.slice(timeIdx + 1).join(' ').replace(/<[^>]+>/g, '').trim();
    if (!text) continue;
    const start = Math.max(0, parseVttTime(startStr) + delaySec);
    const end = Math.max(start + 0.15, parseVttTime(endStr) + delaySec);
    wordCues.push({ start, end, text });
  }

  if (wordCues.length === 0) return [];

  // Group single-word VTT cues into readable 3-4 word synced caption chunks
  const grouped = [];
  let buf = [];
  for (const cue of wordCues) {
    const wordsInCue = cue.text.split(/\s+/).filter(Boolean);
    if (wordsInCue.length >= 3 && buf.length === 0) {
      // Split long sentence cues proportionally across exact TTS start..end window
      const chunkSize = 4;
      const chunks = [];
      for (let i = 0; i < wordsInCue.length; i += chunkSize) {
        chunks.push(wordsInCue.slice(i, i + chunkSize).join(' '));
      }
      const span = Math.max(0.2, cue.end - cue.start);
      let cursor = cue.start;
      for (const ch of chunks) {
        const chWords = ch.split(/\s+/).filter(Boolean).length;
        const chDur = (chWords / wordsInCue.length) * span;
        grouped.push([Number(cursor.toFixed(2)), Number((cursor + chDur).toFixed(2)), ch]);
        cursor += chDur;
      }
      continue;
    }
    buf.push(cue);
    const joined = buf.map((c) => c.text).join(' ');
    const wordCount = joined.split(/\s+/).filter(Boolean).length;
    const endsSentence = /[.!?]$/.test(cue.text);
    if (wordCount >= 4 || endsSentence) {
      grouped.push([
        Number(buf[0].start.toFixed(2)),
        Number(buf[buf.length - 1].end.toFixed(2)),
        joined,
      ]);
      buf = [];
    }
  }
  if (buf.length > 0) {
    grouped.push([
      Number(buf[0].start.toFixed(2)),
      Number(buf[buf.length - 1].end.toFixed(2)),
      buf.map((c) => c.text).join(' '),
    ]);
  }
  return grouped;
}

export function generateTrackWithVoiceover(
  outWavPath,
  { duration = 5.0, preset = 'auto', skillId = 'custom', theme = 'abstract', voice = 'none', voiceText = '' } = {}
) {
  const workDir = path.dirname(outWavPath);
  fs.mkdirSync(workDir, { recursive: true });
  const bgPath = path.join(workDir, '_bg.wav');
  const hasBg = generateAudioWav(bgPath, { duration, preset, skillId, theme });

  const cleanText = String(voiceText || '').trim();
  const validVoice = ALLOWED_VOICES.has(voice) ? voice : null;

  if (validVoice && cleanText) {
    const voMp3 = path.join(workDir, '_vo.mp3');
    const voVtt = path.join(workDir, '_vo.vtt');
    const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
    try {
      const ttsRes = spawnSync(
        pythonCmd,
        [
          '-m',
          'edge_tts',
          '--voice',
          validVoice,
          '--rate=+4%',
          '--text',
          cleanText,
          '--write-media',
          voMp3,
          '--write-subtitles',
          voVtt,
        ],
        { encoding: 'utf-8', timeout: 15000 }
      );

      if (ttsRes.status === 0 && fs.existsSync(voMp3) && fs.statSync(voMp3).size > 500) {
        let tempo = 1.0;
        try {
          const voDurStr = execFileSync(
            'ffprobe',
            ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', voMp3],
            { encoding: 'utf-8' }
          ).trim();
          const voDur = parseFloat(voDurStr);
          const maxVoDur = Math.max(1.0, duration - 0.3);
          if (voDur > maxVoDur) {
            tempo = Math.min(1.35, voDur / maxVoDur);
          }
        } catch {
          // ignore ffprobe errors
        }

        const rawCaptions = parseVttCaptions(voVtt, 0);
        const syncedCaptions = rawCaptions.map(([s, e, txt]) => [
          Number((0.2 + s / tempo).toFixed(2)),
          Number((0.2 + e / tempo).toFixed(2)),
          txt,
        ]);
        const tempoFilter = tempo > 1.01 ? `atempo=${tempo.toFixed(3)},` : '';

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
            `[0:a]volume=0.14[bg];[1:a]${tempoFilter}adelay=200|200,highpass=f=85,acompressor=threshold=-16dB:ratio=3:attack=10:release=120,volume=1.55[vo];[bg][vo]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[aout]`,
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
            `${tempoFilter}adelay=200|200,highpass=f=85,acompressor=threshold=-16dB:ratio=3:attack=10:release=120,volume=1.4`,
            '-t',
            String(duration),
            '-ar',
            '44100',
            '-ac',
            '2',
            outWavPath,
          ]);
        }
        return { hasAudio: true, captions: syncedCaptions };
      }
    } catch {
      // Fallback gracefully to background music if edge-tts or ffmpeg is unavailable (e.g. Vercel)
    }
  }

  if (hasBg && fs.existsSync(bgPath)) {
    fs.renameSync(bgPath, outWavPath);
    return { hasAudio: true, captions: [] };
  }
  return { hasAudio: false, captions: [] };
}
